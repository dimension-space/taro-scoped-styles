import { readFileSync } from "fs";
import { join } from "path";
import { transformSfc } from "../src/loader";

function readFixture(name: string): string {
  return readFileSync(join(__dirname, "fixtures", name), "utf-8");
}

describe("Integration: 完整 SFC 转换", () => {
  const scopeId = "data-v-abcdef12";

  it("basic.vue: 基本流程正确", async () => {
    const source = readFixture("basic.vue");
    const result = await transformSfc(source, scopeId);

    expect(result).not.toMatch(/<style[^>]*scoped/);
    expect(result).toMatch(/class="container _t[a-z0-9]{6}"/);
    expect(result).toMatch(/class="title _t[a-z0-9]{6}"/);
    expect(result).toMatch(/\.container\._t[a-z0-9]{6}\s*\{/);
    expect(result).toMatch(/\.title\._t[a-z0-9]{6}\s*\{/);
    expect(result).toContain("name: 'Basic'");
  });

  it("deep-selector.vue: 深度选择器正确", async () => {
    const source = readFixture("deep-selector.vue");
    const result = await transformSfc(source, scopeId);

    expect(result).not.toContain(":deep");
    expect(result).toMatch(/\.parent\._t[a-z0-9]{6}\s+\.child\s*\{/);
    expect(result).not.toMatch(/\.child\._t[a-z0-9]{6}/);
  });

  it("dynamic-class.vue: 动态 class 正确处理", async () => {
    const source = readFixture("dynamic-class.vue");
    const result = await transformSfc(source, scopeId);

    expect(result).toMatch(/class="static _t[a-z0-9]{6}"/);
    expect(result).toMatch(/'_t[a-z0-9]{6}'/);
    expect(result).toMatch(/class="_t[a-z0-9]{6}"/);
    expect(result).toMatch(/<image[^>]*class="_t[a-z0-9]{6}"/);
  });

  it("scss.vue: 预处理器保留", async () => {
    const source = readFixture("scss.vue");
    const result = await transformSfc(source, scopeId);

    expect(result).toContain('lang="scss"');
    expect(result).not.toMatch(/<style[^>]*scoped/);
    expect(result).toMatch(/\.box\._t[a-z0-9]{6}/);
  });

  it("no-scoped.vue: 不带 scoped 的文件原样返回", async () => {
    const source = readFixture("no-scoped.vue");
    const result = await transformSfc(source, scopeId);
    expect(result).toBe(source);
  });

  it("转换是幂等的", async () => {
    const source = readFixture("basic.vue");
    const firstPass = await transformSfc(source, scopeId);
    const secondPass = await transformSfc(firstPass, scopeId);
    expect(secondPass).toBe(firstPass);
  });
});
