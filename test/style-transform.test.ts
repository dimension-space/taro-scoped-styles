import { transformStyle } from "../src/transform/style-transform";

describe("transformStyle", () => {
  const hash = "_trgc18q";

  it("给简单类选择器追加哈希", async () => {
    const css = ".btn { color: red; }";
    const result = await transformStyle(css, hash);
    expect(result).toContain(".btn._trgc18q { color: red; }");
  });

  it("给后代选择器每个 compound 都追加哈希", async () => {
    const css = ".btn .inner { padding: 10px; }";
    const result = await transformStyle(css, hash);
    expect(result).toContain(".btn._trgc18q .inner._trgc18q");
  });

  it("处理 :deep() 语法(Vue 3 推荐)", async () => {
    const css = ".parent :deep(.child) { color: blue; }";
    const result = await transformStyle(css, hash);
    expect(result).toContain(".parent._trgc18q .child");
    expect(result).not.toContain(":deep");
  });

  it("处理 ::v-deep 语法", async () => {
    const css = "::v-deep .child { margin: 5px; }";
    const result = await transformStyle(css, hash);
    expect(result).toContain(".child { margin: 5px; }");
    expect(result).not.toContain("v-deep");
  });

  it("处理 >>> 语法", async () => {
    const css = ">>> .child { border: 1px; }";
    const result = await transformStyle(css, hash);
    expect(result).toContain(".child { border: 1px; }");
    expect(result).not.toContain(">>>");
  });

  it("处理复合选择器", async () => {
    const css = ".btn.primary { background: blue; }";
    const result = await transformStyle(css, hash);
    expect(result).toContain(".btn.primary._trgc18q");
  });

  it("处理元素选择器", async () => {
    const css = "view { display: block; }";
    const result = await transformStyle(css, hash);
    expect(result).toContain("view._trgc18q");
  });

  it("多个规则都正确转换", async () => {
    const css = ".a { color: red; } .b { color: blue; }";
    const result = await transformStyle(css, hash);
    expect(result).toContain(".a._trgc18q");
    expect(result).toContain(".b._trgc18q");
  });
});
