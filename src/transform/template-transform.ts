/**
 * 转换 SFC template:给所有元素追加 scoped 哈希类名
 *
 * 处理规则:
 *   1. 静态 class="xxx"      → class="xxx {hash}"
 *   2. 动态 :class="..."      → :class="[..., '{hash}']"
 *   3. 同时有 class 和 :class → 两者都处理
 *   4. 无 class 的元素        → 注入 class="{hash}"
 *   5. 自闭合元素(如 <image/>)→ 同样处理
 *   6. <template> 标签(v-if/v-for/v-else 片段)→ 跳过,不注入 class
 *      因为 <template> 不渲染真实 DOM,加 class 无意义(与 Vue 官方 scoped 行为一致)
 *
 * @param template     template 块的内部 HTML 内容(不含 <template> 外壳)
 * @param scopedClass  哈希类名,如 '_trgc18q'
 * @returns            转换后的 template 内容
 */
export function transformTemplate(template: string, scopedClass: string): string {
  let result = template;

  // 匹配所有开标签和自闭合标签(不含闭标签 </tag>)
  // 捕获组:1=标签名, 2=属性部分, 3=自闭合斜杠(可选)
  // 关键:属性部分用 (?:"[^"]*"|'[^']*'|[^>\/])* 匹配,
  //   - 引号字符串内的 / < > 不影响匹配(如 src="@/static/...")
  //   - 引号外的 / 不匹配(留给 selfClose 捕获组)
  //   之前 bug:[^<>\/] 排除了 /,导致含 / 的属性值让整个标签无法匹配
  const tagRegex = /<([a-zA-Z][a-zA-Z0-9-]*)((?:\s+(?:"[^"]*"|'[^']*'|[^>\/])*)?)\s*(\/?)>/g;

  result = result.replace(
    tagRegex,
    (fullMatch: string, tagName: string, attrs: string, selfClose: string) => {
      // <template> 标签(v-if/v-for/v-else 片段)不渲染真实 DOM,跳过
      // 与 Vue 官方 scoped 实现一致:不给 <template> 添加 data-v-xxx
      if (tagName === "template") {
        return fullMatch;
      }

      const { newAttrs, hasClass } = processAttributes(attrs, scopedClass);

      let finalAttrs = newAttrs;
      // 既没有静态 class 也没有动态 :class 的元素,注入一个静态 class
      if (!hasClass) {
        // 确保 class 前有空格分隔(无论原 attrs 是否为空、是否已有尾随空格)
        // 之前 bug:<image/> → <imageclass="..."/> 粘连,因为 attrs 为空时没加空格
        const trimmed = finalAttrs.trimEnd();
        finalAttrs = `${trimmed} class="${scopedClass}"`;
      }

      // class 必须在 selfClose 之前,避免 <img / class="..."> 这种错误顺序
      // 之前 bug:selfClose 是 " /",被放到 class 之后导致顺序错误
      return `<${tagName}${finalAttrs}${selfClose}>`;
    },
  );

  return result;
}

interface AttrProcessResult {
  newAttrs: string;
  hasClass: boolean;
}

/**
 * 处理单个标签的属性字符串
 * 分别处理静态 class 和动态 :class,给两者都注入哈希类名
 */
function processAttributes(attrs: string, scopedClass: string): AttrProcessResult {
  let hasClass = false;
  let result = attrs;

  // 处理静态 class="xxx" 或 class='xxx'
  const staticClassRegex = /\bclass\s*=\s*(["'])([\s\S]*?)\1/;
  const staticMatch = result.match(staticClassRegex);
  if (staticMatch) {
    hasClass = true;
    const quote = staticMatch[1];
    const existingClasses = staticMatch[2];
    // 在原有 class 后追加哈希类名
    const newClassValue = existingClasses.trim()
      ? `${existingClasses} ${scopedClass}`
      : scopedClass;
    result = result.replace(staticClassRegex, `class=${quote}${newClassValue}${quote}`);
  }

  // 处理动态 :class="xxx" 或 v-bind:class="xxx"
  const dynamicClassRegex = /(?::class|v-bind:class)\s*=\s*(["'])([\s\S]*?)\1/;
  const dynamicMatch = result.match(dynamicClassRegex);
  if (dynamicMatch) {
    hasClass = true;
    const quote = dynamicMatch[1];
    const expr = dynamicMatch[2].trim();
    // 把动态 class 表达式改写为数组形式,并加入哈希类名字符串
    const newExpr = transformDynamicClassExpr(expr, scopedClass);
    result = result.replace(dynamicClassRegex, `:class=${quote}${newExpr}${quote}`);
  }

  return { newAttrs: result, hasClass };
}

/**
 * 转换动态 class 表达式,把 scopedClass 注入进去
 *
 * 三种语法统一处理:
 *   - 数组语法: ['a', b]        → ['a', b, '_txxxxxx']
 *   - 对象语法: { active: x }   → [{ active: x }, '_txxxxxx']
 *   - 其他:     someVar         → [someVar, '_txxxxxx']
 *
 * 统一转为数组形式最简单可靠,Vue 运行时会正确合并
 */
function transformDynamicClassExpr(expr: string, scopedClass: string): string {
  const trimmed = expr.trim();

  // 数组语法:在末尾追加 hash 字符串
  if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
    const inner = trimmed.slice(1, -1).trim();
    if (inner === "") {
      return `['${scopedClass}']`;
    }
    return `[${inner}, '${scopedClass}']`;
  }

  // 对象语法:包装成数组,把对象作为第一个元素,hash 字符串作为第二个
  if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
    return `[${trimmed}, '${scopedClass}']`;
  }

  // 其他(字符串变量、三元表达式等):包装成数组
  return `[${trimmed}, '${scopedClass}']`;
}
