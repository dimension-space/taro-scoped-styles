/**
 * 转换 SFC template:给原生元素追加 scoped 哈希类名
 *
 * 处理规则:
 *   1. 只处理原生组件(view/text/image 等),跳过自定义组件
 *   2. 静态 class="xxx"      → class="xxx {hash}"
 *   3. 动态 :class="..."      → :class="[..., '{hash}']"
 *   4. 同时有 class 和 :class → 两者都处理
 *   5. 无 class 的元素        → 注入 class="{hash}"
 *   6. 自闭合元素(如 <image/>)→ 同样处理
 *   7. <template> 标签(v-if/v-for/v-else 片段)→ 跳过,不注入 class
 *      因为 <template> 不渲染真实 DOM,加 class 无意义(与 Vue 官方 scoped 行为一致)
 *   8. 自定义组件跳过处理,避免 Vue 警告"Extraneous non-props attributes"
 *      自定义组件渲染 fragment 时,class 无法自动继承,需要组件内部处理
 *
 * @param template     template 块的内部 HTML 内容(不含 <template> 外壳)
 * @param scopedClass  哈希类名,如 '_trgc18q'
 * @returns            转换后的 template 内容
 */

/**
 * 小程序原生组件白名单
 * 来源:微信小程序官方文档 https://developers.weixin.qq.com/miniprogram/dev/component/
 * 注意:Taro 规范要求组件名全部小写,使用 kebab-case
 */
const NATIVE_COMPONENTS = new Set([
  // 视图容器
  "view", "scroll-view", "swiper", "swiper-item", "movable-area", "movable-view",
  "cover-view", "cover-image",

  // 基础内容
  "text", "image", "icon", "progress", "rich-text",

  // 表单组件
  "button", "checkbox", "checkbox-group", "editor", "form", "input", "label",
  "picker", "picker-view", "picker-view-column", "radio", "radio-group",
  "slider", "switch", "textarea",

  // 导航
  "navigator", "functional-page-navigator",

  // 媒体组件
  "audio", "camera", "image", "live-player", "live-pusher", "video", "voip-room",

  // 地图
  "map",

  // 画布
  "canvas",

  // 开放能力
  "ad", "official-account", "open-data", "web-view",

  // 原生组件增强
  "page-container", "root-portal",

  // Taro 扩展组件
  "grid-view", "list-view", "sticky-header", "sticky-section"
]);

/**
 * HTML 常用标签白名单
 * Taro 3.3+ 支持 H5 标签 https://docs.taro.zone/en/docs/use-h5
 */
const HTML_TAGS = new Set([
  // 常用容器
  "div", "span", "p", "h1", "h2", "h3", "h4", "h5", "h6",
  "header", "footer", "section", "article", "nav", "aside",
  "main", "figure", "figcaption",

  // 文本相关
  "blockquote", "pre", "code", "strong", "em", "b", "i", "u", "s", "sub", "sup",
  "br", "hr", "abbr", "cite", "dfn", "kbd", "mark", "q", "small", "time", "var",

  // 列表
  "ul", "ol", "li", "dl", "dt", "dd",

  // 表格
  "table", "caption", "thead", "tbody", "tfoot", "tr", "th", "td", "colgroup", "col",

  // 表单
  "form", "input", "textarea", "select", "option", "optgroup", "button",
  "label", "fieldset", "legend", "datalist", "output", "progress", "meter",

  // 嵌入内容
  "img", "audio", "video", "source", "track", "canvas", "iframe", "object",
  "embed", "param", "picture", "portal",

  // 其他
  "a", "address", "details", "summary", "dialog", "menu", "menuitem",
  "noscript", "template", "slot", "area", "map"
]);

/**
 * 判断是否是原生组件或 HTML 标签
 * @param tagName 标签名(已转换为小写)
 * @returns true 表示是原生组件,false 表示是自定义组件
 */
function isNativeComponent(tagName: string): boolean {
  const lowerTagName = tagName.toLowerCase();

  // template 标签特殊处理:不渲染真实 DOM,但也算原生标签
  if (lowerTagName === "template") {
    return true;
  }

  // 检查是否在白名单中
  return NATIVE_COMPONENTS.has(lowerTagName) || HTML_TAGS.has(lowerTagName);
}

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

      // 自定义组件跳过处理,避免 Vue 警告"Extraneous non-props attributes"
      // 自定义组件渲染 fragment 时,class 无法自动继承,需要组件内部处理
      if (!isNativeComponent(tagName)) {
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
  // 关键修复:使用 (?<![:-]) 接在 class 前,确保不匹配 :class 或 v-bind:class
  // 之前 bug:\bclass 会匹配到 :class 中的 class 部分,导致重复处理
  const staticClassRegex = /(?<![:-])class\s*=\s*(["'])([\s\S]*?)\1/;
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
