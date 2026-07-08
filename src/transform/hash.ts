/**
 * 生成 scoped 样式的短哈希类名
 *
 * 把 Vue 的 data-v-xxx 转换为更短的类名形式,用于注入到模板和 CSS 选择器中
 * 格式: _t + 6位 base36 字符 = 8 字符总长度(如 _trgc18q)
 *
 * 设计考虑:
 *   - 短哈希减少包大小(小程序主包大小有限)
 *   - _t 前缀避免与用户类名冲突
 *   - base36 编码用 0-9a-z,合法的 CSS 类名字符
 *   - 确定性:相同 scopeId 永远生成相同类名
 *
 * @param scopeId Vue 生成的 scopeId,如 'data-v-abc123de' 或纯 hash 'abc123de'
 * @returns 8 字符短哈希类名,如 '_trgc18q'
 */
export function generateScopedClass(scopeId: string): string {
  // 去掉 data-v- 前缀,空字符串用 'empty' 兜底避免哈希退化
  const raw = scopeId.replace(/^data-v-/, "") || "empty";

  // djb2 哈希算法:简单高效,碰撞率低
  let hash = 5381;
  for (let i = 0; i < raw.length; i++) {
    hash = (hash << 5) + hash + raw.charCodeAt(i);
    hash = hash & 0xffffffff; // 限制为 32 位整数,避免溢出
  }

  // 转为 base36(0-9a-z),取后 6 位;不足 6 位前面补 0
  const base36 = Math.abs(hash).toString(36);
  const sixChars = base36.length >= 6 ? base36.slice(-6) : base36.padStart(6, "0");

  return `_t${sixChars}`;
}
