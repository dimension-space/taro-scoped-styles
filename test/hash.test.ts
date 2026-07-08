import { generateScopedClass } from "../src/transform/hash";

describe("generateScopedClass", () => {
  it("从 data-v-xxx 生成 _t 前缀的 8 字符类名", () => {
    const result = generateScopedClass("data-v-abc123de");
    expect(result).toMatch(/^_t[0-9a-z]{6}$/);
    expect(result).toHaveLength(8);
  });

  it("相同输入产生相同输出(确定性)", () => {
    const a = generateScopedClass("data-v-abc123de");
    const b = generateScopedClass("data-v-abc123de");
    expect(a).toBe(b);
  });

  it("不同输入产生不同输出", () => {
    const a = generateScopedClass("data-v-abc123de");
    const b = generateScopedClass("data-v-xyz98765");
    expect(a).not.toBe(b);
  });

  it("从纯 hash 值(无 data-v- 前缀)也能生成", () => {
    const result = generateScopedClass("abc123de");
    expect(result).toMatch(/^_t[0-9a-z]{6}$/);
  });

  it("处理空字符串(返回带默认哈希的类名,不抛错)", () => {
    const result = generateScopedClass("");
    expect(result).toMatch(/^_t[0-9a-z]{6}$/);
  });
});
