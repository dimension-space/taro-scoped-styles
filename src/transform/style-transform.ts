import postcss from "postcss";
import selectorParser from "postcss-selector-parser";

/**
 * 转换 CSS:把 scoped 选择器改写为带哈希类名的选择器
 *
 * 转换规则:
 *   1. 普通选择器末尾追加 .{hash}
 *      .btn          → .btn._txxxxxx
 *      .btn .inner   → .btn._txxxxxx .inner._txxxxxx
 *   2. :deep(.child) → .child(去掉 :deep,内部选择器提到外层,不再追加 hash)
 *      .parent :deep(.child) → .parent._txxxxxx .child
 *   3. ::v-deep / :v-deep / >>> 统一先归一化为 :deep 再处理
 *
 * @param css          原始 CSS 文本
 * @param scopedClass  哈希类名,如 '_trgc18q'
 * @returns            转换后的 CSS 文本
 */
export async function transformStyle(css: string, scopedClass: string): Promise<string> {
  // 预处理:把所有深度选择器语法统一归一化为 :deep
  // 这样后续只需处理一种语法,简化逻辑
  let normalized = css
    .replace(/>>>/g, ":deep")
    .replace(/\/deep\//g, ":deep")
    .replace(/::v-deep/g, ":deep")
    .replace(/:v-deep/g, ":deep");

  return new Promise((resolve) => {
    postcss([
      {
        postcssPlugin: "taro-scoped-styles",
        Rule(rule: any) {
          // 用 postcss-selector-parser 安全地解析和改写选择器
          const transformed = selectorParser((selectors: any) => {
            selectors.each((selector: any) => {
              let afterDeep = false; // 标记是否已遇到 :deep,之后的节点不再追加 hash

              // 遍历 selector 的所有子节点(用拷贝避免遍历时修改导致的问题)
              for (const node of [...selector.nodes]) {
                // 情况 1:遇到 :deep(...) pseudo
                // 把 deep 内部的选择器节点提到外层,然后删除 :deep 节点本身
                if (node.type === "pseudo" && node.value === ":deep") {
                  if (node.nodes && node.nodes.length > 0) {
                    const inner = node.nodes[0];
                    const innerNodes = inner.nodes || [];
                    // 逆序插入,保持原顺序
                    for (let i = innerNodes.length - 1; i >= 0; i--) {
                      selector.insertAfter(node, innerNodes[i]);
                    }
                  }
                  node.remove();
                  afterDeep = true;
                  continue;
                }

                // :deep 之后的节点不再追加 hash(深度穿透语义)
                if (afterDeep) continue;
                // combinator(空格、>、+ 等)不处理
                if (node.type === "combinator") continue;

                // 判断当前节点是否是 compound 的末尾:
                // 下一个节点是 combinator 或不存在,则当前是 compound 的最后一个节点
                const nextNode = node.next();
                const isCompoundEnd = !nextNode || nextNode.type === "combinator";

                // 只在 compound 末尾追加 hash 类,且只对 class/tag/id/attribute 类型追加
                // (pseudo element 如 ::before 不追加)
                if (isCompoundEnd && ["class", "tag", "id", "attribute"].includes(node.type)) {
                  const hashNode = selectorParser.className({ value: scopedClass });
                  selector.insertAfter(node, hashNode);
                }
              }
            });
          }).processSync(rule.selector);
          rule.selector = transformed;
        },
      },
    ])
      .process(normalized, { from: undefined })
      .then((result) => {
        resolve(result.css);
      });
  });
}
