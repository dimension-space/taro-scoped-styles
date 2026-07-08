/**
 * 从 SFC 块标签中提取属性键值对
 *
 * 例如从 '<style scoped lang="scss">' 提取
 *   { scoped: true, lang: 'scss' }
 *
 * 用于解析 <style> 标签的 scoped 和 lang 属性
 *
 * @param tagText 完整的标签文本,如 '<style scoped lang="scss">'
 * @returns       属性键值对,无值的属性(如 scoped)值为 true
 */
export function parseTagAttributes(tagText: string): Record<string, string | true> {
  const attrs: Record<string, string | true> = {};
  // 匹配 attr="value" 或 attr='value' 或单独的 attr(布尔属性)
  const attrRegex = /([a-zA-Z-]+)(?:\s*=\s*"([^"]*)"|\s*=\s*'([^']*)')?/g;

  // 跳过标签名,只处理属性部分
  const firstSpace = tagText.indexOf(" ");
  if (firstSpace === -1) return attrs;

  // 去掉结尾的 />(自闭合)或 >(普通闭合)
  const attrStr = tagText.slice(firstSpace + 1).replace(/\/?>$/, "");

  let match: RegExpExecArray | null;
  while ((match = attrRegex.exec(attrStr)) !== null) {
    const key = match[1];
    // match[2] 是双引号值,match[3] 是单引号值,都没有则为布尔属性
    const value = match[2] ?? match[3];
    attrs[key] = value === undefined ? true : value;
  }
  return attrs;
}
