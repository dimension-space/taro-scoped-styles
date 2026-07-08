import { readFileSync } from "fs";
import { join } from "path";
import { transformSfc } from "../src/loader";

function readFixture(name: string): string {
  return readFileSync(join(__dirname, "fixtures", name), "utf-8");
}

describe("transformSfc", () => {
  const scopeId = "data-v-abcdef12";

  it("处理带 scoped 的基本 SFC", async () => {
    const source = readFixture("basic.vue");
    const result = await transformSfc(source, scopeId);

    expect(result).not.toMatch(/<style[^>]*scoped/);
    expect(result).toMatch(/class="container _t[a-z0-9]{6}"/);
    expect(result).toMatch(/class="title _t[a-z0-9]{6}"/);
    expect(result).toMatch(/\.container\._t[a-z0-9]{6}/);
    expect(result).toMatch(/\.title\._t[a-z0-9]{6}/);
  });

  it("非 scoped 的 SFC 原样返回", async () => {
    const source = readFixture("no-scoped.vue");
    const result = await transformSfc(source, scopeId);

    expect(result).toBe(source);
  });

  it("处理深度选择器", async () => {
    const source = readFixture("deep-selector.vue");
    const result = await transformSfc(source, scopeId);

    expect(result).not.toContain(":deep");
    expect(result).toMatch(/\.parent\._t[a-z0-9]{6}\s+\.child/);
    expect(result).not.toMatch(/\.child\._t[a-z0-9]{6}/);
    expect(result).toMatch(/\.parent\._t[a-z0-9]{6}\s*\{/);
  });

  it("处理 SCSS 样式(保留 lang,移除 scoped)", async () => {
    const source = readFixture("scss.vue");
    const result = await transformSfc(source, scopeId);

    expect(result).toContain('lang="scss"');
    expect(result).not.toMatch(/<style[^>]*scoped/);
    expect(result).toMatch(/\.box\._t[a-z0-9]{6}/);
  });

  it("处理动态 class", async () => {
    const source = readFixture("dynamic-class.vue");
    const result = await transformSfc(source, scopeId);

    expect(result).toMatch(/class="static _t[a-z0-9]{6}"/);
    expect(result).toMatch(/'_t[a-z0-9]{6}'/);
    expect(result).toMatch(/class="_t[a-z0-9]{6}"/);
    expect(result).toMatch(/<image[^>]*class="_t[a-z0-9]{6}"/);
  });

  it("转换后 SFC 结构完整,标签不重复不丢失", async () => {
    // 回归测试:确保转换后的 SFC 结构完整,不破坏标签
    // 之前 bug:template loc 指向内容而非整个块,导致 templateOpenEnd 计算错误,
    // 使得 slice(0, templateOpenEnd) 包含了 template 内容的第一个元素,
    // 而 newContent 也包含该元素,造成标签重复,最终 "Element is missing end tag"
    const source = readFixture("basic.vue");
    const result = await transformSfc(source, scopeId);

    // 必须保留完整的 template / script / style 块
    expect(result).toMatch(/<template>[\s\S]*<\/template>/);
    expect(result).toMatch(/<script>[\s\S]*<\/script>/);
    expect(result).toMatch(/<style>[\s\S]*<\/style>/);

    // 不应有重复或丢失的标签(每个标签开闭数量必须一致)
    const viewOpenCount = (result.match(/<view\b/g) || []).length;
    const viewCloseCount = (result.match(/<\/view>/g) || []).length;
    expect(viewOpenCount).toBe(1);
    expect(viewCloseCount).toBe(1);

    const textOpenCount = (result.match(/<text\b/g) || []).length;
    const textCloseCount = (result.match(/<\/text>/g) || []).length;
    expect(textOpenCount).toBe(1);
    expect(textCloseCount).toBe(1);

    const templateCount = (result.match(/<template>/g) || []).length;
    const templateCloseCount = (result.match(/<\/template>/g) || []).length;
    expect(templateCount).toBe(1);
    expect(templateCloseCount).toBe(1);
  });

  it("处理嵌套 <template> 标签(v-if/v-else)", async () => {
    // 回归测试:Vue 文件中常有 <template v-if> 嵌套在外层 <template> 内
    // 之前 bug:用正则 /<template\b[^>]*>[\s\S]*?<\/template>/ 匹配,
    // 非贪婪模式会匹配到内层 </template>,导致外层 </template> 孤立,报 "Invalid end tag"
    const source = readFixture("nested-template.vue");
    const result = await transformSfc(source, scopeId);

    // 外层 <template> 只能出现 1 次(不含 v-if/v-else 的内层)
    const outerTemplateCount = (result.match(/<template>\n/g) || []).length;
    // 兼容 Windows(\r\n\r\n) 和 Unix(\n\n) 换行符
    const outerTemplateCloseCount = (result.match(/<\/template>\s+<script/g) || []).length;
    expect(outerTemplateCount).toBe(1);
    expect(outerTemplateCloseCount).toBe(1);

    // 内层 <template v-if> 和 <template v-else> 必须保留
    expect(result).toMatch(/<template v-if="show">/);
    expect(result).toMatch(/<template v-else>/);
    expect(result).toMatch(/<\/template>\s*<\/view>/);

    // 标签开闭数量必须一致
    const templateOpenCount = (result.match(/<template\b/g) || []).length;
    const templateCloseCount = (result.match(/<\/template>/g) || []).length;
    expect(templateOpenCount).toBe(templateCloseCount);

    const viewOpenCount = (result.match(/<view\b/g) || []).length;
    const viewCloseCount = (result.match(/<\/view>/g) || []).length;
    expect(viewOpenCount).toBe(viewCloseCount);

    const textOpenCount = (result.match(/<text\b/g) || []).length;
    const textCloseCount = (result.match(/<\/text>/g) || []).length;
    expect(textOpenCount).toBe(textCloseCount);

    // scoped 样式应该已转换
    expect(result).not.toMatch(/<style[^>]*scoped/);
    expect(result).toMatch(/\.container\._t[a-z0-9]{6}/);
  });
});
