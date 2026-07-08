import { readFileSync } from "fs";
import { join } from "path";
import { parseSfc } from "../src/transform/sfc-parser";

function readFixture(name: string): string {
  return readFileSync(join(__dirname, "fixtures", name), "utf-8");
}

describe("parseSfc", () => {
  it("解析出 template、script、style 块", () => {
    const source = readFixture("basic.vue");
    const result = parseSfc(source);

    expect(result.template).toBeDefined();
    expect(result.template!.content).toContain('<view class="container">');
    expect(result.script).toBeDefined();
    expect(result.script!.content).toContain("name: 'Basic'");
    expect(result.styles).toHaveLength(1);
  });

  it("提取 style 块的 scoped 属性和 lang 属性", () => {
    const source = readFixture("basic.vue");
    const result = parseSfc(source);

    expect(result.styles[0].scoped).toBe(true);
    expect(result.styles[0].lang).toBe("css");
  });

  it("识别非 scoped 样式", () => {
    const source = readFixture("no-scoped.vue");
    const result = parseSfc(source);

    expect(result.styles[0].scoped).toBe(false);
  });

  it("识别 scss 预处理器", () => {
    const source = readFixture("scss.vue");
    const result = parseSfc(source);

    expect(result.styles[0].lang).toBe("scss");
    expect(result.styles[0].scoped).toBe(true);
  });

  it("保留各块在源码中的位置范围(start/end)", () => {
    const source = readFixture("basic.vue");
    const result = parseSfc(source);

    const styleBlock = result.styles[0];
    expect(styleBlock.start).toBeGreaterThan(0);
    expect(styleBlock.end).toBeGreaterThan(styleBlock.start);
    const slice = source.slice(styleBlock.start, styleBlock.end);
    expect(slice).toContain("<style");
    expect(slice).toContain("</style>");
  });

  it("template 块也有位置范围", () => {
    const source = readFixture("basic.vue");
    const result = parseSfc(source);

    // start 指向整个 <template> 块的开始(basic.vue 中 <template> 在文件开头,所以 start=0)
    expect(result.template).not.toBeNull();
    expect(result.template!.end).toBeGreaterThan(result.template!.start);
    const slice = source.slice(result.template!.start, result.template!.end);
    expect(slice).toContain("<template");
    expect(slice).toContain("</template>");
    expect(slice).toContain("<view");
    expect(slice).toContain("</view>");

    // contentStart/contentEnd 指向 <template> 标签内部的内容
    const contentSlice = source.slice(result.template!.contentStart, result.template!.contentEnd);
    expect(contentSlice).not.toContain("<template");
    expect(contentSlice).toContain("<view");
  });
});
