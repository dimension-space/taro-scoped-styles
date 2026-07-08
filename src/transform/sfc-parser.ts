import { parse } from "@vue/compiler-sfc";
import { parseTagAttributes } from "../utils";

/**
 * SFC 样式块信息
 * 包含块内容、属性以及在整个源码中的字符位置范围
 */
export interface SfcStyleBlock {
  content: string; // 块内文本(不含外层标签)
  lang: string; // 预处理器:'css' | 'scss' | 'less' | 'stylus'
  scoped: boolean; // 是否带 scoped 属性
  start: number; // 整个 <style>...</style> 在源码中的起始位置
  end: number; // 整个 <style>...</style> 在源码中的结束位置
  contentStart: number; // 块内内容的起始位置(开标签之后)
  contentEnd: number; // 块内内容的结束位置(闭标签之前)
}

export interface SfcParseResult {
  template: (SfcStyleBlock & { content: string }) | null;
  script: (SfcStyleBlock & { content: string }) | null;
  styles: SfcStyleBlock[];
}

/**
 * 解析 .vue SFC 源码,提取各块及其在源码中的位置范围
 *
 * 为什么需要位置范围?
 *   后续 loader 要根据位置范围对源码做原地替换,
 *   精确的位置信息确保替换不会互相干扰
 *
 * @param source .vue 文件源码
 * @returns       解析结果,包含 template / script / styles
 */
export function parseSfc(source: string): SfcParseResult {
  // 使用 Vue 官方编译器解析 SFC,得到 descriptor
  const { descriptor } = parse(source, { filename: "anonymous.vue" });

  // 提取 template 块及其位置
  // 注意:descriptor.template.loc 指向的是内容(不含外层 <template> 标签),
  //       但它由编译器真实解析得到,能正确处理嵌套 <template v-if> 等情况。
  //       因此直接用 loc 作为 contentStart/contentEnd,
  //       再基于 contentStart/contentEnd 向外扩展找到完整标签的范围。
  //       不能用正则匹配 <template>...</template>,因为非贪婪正则会误匹配内层 </template>。
  let template: SfcParseResult["template"] = null;
  if (descriptor.template) {
    const loc = descriptor.template.loc;
    const contentStart = loc.start.offset;
    const contentEnd = loc.end.offset;
    // 向前找外层 <template ...> 的起点,向后找外层 </template> 的终点
    const start = source.lastIndexOf("<template", contentStart);
    const closeTagStart = source.indexOf("</template>", contentEnd);
    const end = closeTagStart + "</template>".length;
    template = {
      content: descriptor.template.content,
      lang: "",
      scoped: false,
      start,
      end,
      contentStart,
      contentEnd,
    };
  }

  // 提取 script 块及其位置
  let script: SfcParseResult["script"] = null;
  if (descriptor.script) {
    const loc = descriptor.script.loc;
    script = {
      content: descriptor.script.content,
      lang: "",
      scoped: false,
      start: loc.start.offset,
      end: loc.end.offset,
      contentStart: loc.start.offset,
      contentEnd: loc.end.offset,
    };
  }

  // 提取 style 块及其位置
  // 注意:@vue/compiler-sfc 的 descriptor.styles 不含完整标签位置,
  //       需要用正则二次定位 <style>...</style> 在源码中的完整范围
  const styles: SfcStyleBlock[] = [];
  for (const s of descriptor.styles) {
    // 把 attrs 对象还原为字符串形式,再用 parseTagAttributes 解析
    let attrStr = "";
    if (s.attrs) {
      attrStr = Object.entries(s.attrs)
        .map(([k, v]) => (v === true ? k : `${k}="${v}"`))
        .join(" ");
    }
    const attrs = parseTagAttributes(`<style ${attrStr}>`);
    const lang = (attrs.lang === true ? "css" : (attrs.lang as string)) || "css";
    const scoped = attrs.scoped === true;

    // 用正则在源码中查找所有 <style>...</style> 块
    // 通过内容匹配确定当前 style 块的完整位置范围
    const styleRegex = /<style\b[^>]*>[\s\S]*?<\/style>/g;
    let match: RegExpExecArray | null;
    while ((match = styleRegex.exec(source)) !== null) {
      const fullStart = match.index;
      const fullEnd = match.index + match[0].length;
      const contentStart = fullStart + match[0].indexOf(">") + 1;
      const contentEnd = fullEnd - "</style>".length;
      // 用内容匹配确认这就是当前 style 块
      if (source.slice(contentStart, contentEnd).trim() === s.content.trim()) {
        styles.push({
          content: s.content,
          lang,
          scoped,
          start: fullStart,
          end: fullEnd,
          contentStart,
          contentEnd,
        });
        break;
      }
    }
  }

  return { template, script, styles };
}
