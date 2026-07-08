import { parseSfc } from "./transform/sfc-parser";
import { generateScopedClass } from "./transform/hash";
import { transformStyle } from "./transform/style-transform";
import { transformTemplate } from "./transform/template-transform";

/**
 * 核心:转换 SFC 源码,把 scoped 样式机制改写为类名选择器机制
 *
 * 转换流程:
 *   1. 解析 SFC,提取 template / styles / script 块及其在源码中的位置
 *   2. 若无 scoped 样式,直接返回原源码(不影响非 scoped 文件)
 *   3. 生成短哈希类名(如 _tabc123)
 *   4. 转换 template:给所有元素注入哈希类名
 *   5. 转换 style:把选择器改写为带哈希类名的形式,并移除 scoped 属性
 *   6. 从后往前应用替换,避免位置偏移导致后续替换失效
 *
 * @param source  .vue 文件原始源码
 * @param scopeId Vue 生成的 scopeId,如 'data-v-abcdef12'
 * @returns       转换后的源码(scoped 已移除,选择器和模板已注入哈希类名)
 */
export async function transformSfc(source: string, scopeId: string): Promise<string> {
  const parsed = parseSfc(source);

  // 只处理带 scoped 属性的 style 块,非 scoped 原样保留
  const scopedStyles = parsed.styles.filter((s) => s.scoped);
  if (scopedStyles.length === 0) {
    return source;
  }

  // 生成 8 字符短哈希类名(如 _trgc18q),用于替换 data-v-xxx
  const scopedClass = generateScopedClass(scopeId);

  // 收集所有要做的替换(位置范围 + 新内容)
  const replacements: Array<{ start: number; end: number; content: string }> = [];

  // 处理 template:给所有元素追加哈希类名
  if (parsed.template) {
    const newContent = transformTemplate(parsed.template.content, scopedClass);
    // 只替换 <template> 标签内部的内容,保留 <template> 外壳
    // 使用 sfc-parser 已计算好的 contentStart/contentEnd,精确定位内容范围
    replacements.push({
      start: parsed.template.contentStart,
      end: parsed.template.contentEnd,
      content: "\n" + newContent + "\n",
    });
  }

  // 处理每个 scoped style 块:改写选择器 + 移除 scoped 属性
  for (const style of scopedStyles) {
    const newCss = await transformStyle(style.content, scopedClass);
    // 保留 lang 属性(如 scss/less),只移除 scoped
    const langAttr = style.lang !== "css" ? ` lang="${style.lang}"` : "";
    replacements.push({
      start: style.start,
      end: style.end,
      content: `<style${langAttr}>\n${newCss}\n</style>`,
    });
  }

  // 关键:从后往前应用替换,这样前面替换不会影响后面替换的字符位置
  replacements.sort((a, b) => b.start - a.start);
  let result = source;
  for (const rep of replacements) {
    result = result.slice(0, rep.start) + rep.content + result.slice(rep.end);
  }

  return result;
}

/**
 * Webpack Loader 接口
 *
 * 作为 vue-loader 的前置 loader 运行,处理 .vue 文件源码
 * 转换失败时保留原文件并输出警告,不阻断编译流程
 *
 * @param this  webpack loader 上下文,提供 resourcePath、async() 等
 * @param source 当前 .vue 文件的源码
 */
export default function loader(this: any, source: string): void {
  const callback = this.async();

  // 非 .vue 文件直接透传
  if (!this.resourcePath.endsWith(".vue")) {
    callback(null, source);
    return;
  }

  // 根据文件路径生成 scopeId(模拟 vue-loader 的 data-v-xxx 生成方式)
  const scopeId = generateScopeId(this.resourcePath);

  transformSfc(source, scopeId)
    .then((result) => {
      callback(null, result);
    })
    .catch((err) => {
      // 转换失败时保留原文件,避免阻断整个编译流程
      console.warn(`[taro-scoped-styles] Failed to transform ${this.resourcePath}:`, err);
      callback(null, source);
    });
}

/**
 * 根据文件路径生成 scopeId
 * 模拟 vue-loader 用文件路径 hash 生成 data-v-xxx 的行为
 *
 * @param filePath .vue 文件的绝对路径
 * @returns        scopeId,如 'data-v-a1b2c3d4'
 */
function generateScopeId(filePath: string): string {
  // djb2 哈希算法:简单高效的字符串哈希
  let hash = 5381;
  for (let i = 0; i < filePath.length; i++) {
    hash = (hash << 5) + hash + filePath.charCodeAt(i);
    hash = hash & 0xffffffff; // 限制为 32 位整数
  }
  // 转为 8 位十六进制,与 vue-loader 的 scopeId 格式一致
  const hex = (hash >>> 0).toString(16).padStart(8, "0").slice(-8);
  return `data-v-${hex}`;
}
