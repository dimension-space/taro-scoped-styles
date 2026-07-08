import { transformTemplate } from "../src/transform/template-transform";

describe("transformTemplate", () => {
  const hash = "_trgc18q";

  it("给静态 class 追加哈希类", () => {
    const template = '<view class="container">Hi</view>';
    const result = transformTemplate(template, hash);
    expect(result).toContain('class="container _trgc18q"');
  });

  it("给动态 :class 对象语法追加(以数组形式)", () => {
    const template = '<view :class="{ active: isActive }">Hi</view>';
    const result = transformTemplate(template, hash);
    expect(result).toContain(`'${hash}'`);
    expect(result).toContain(":class");
  });

  it("给动态 :class 数组语法追加", () => {
    const template = "<view :class=\"['a', b]\">Hi</view>";
    const result = transformTemplate(template, hash);
    expect(result).toContain(`'${hash}'`);
  });

  it("同时有静态 class 和动态 :class 时,两者都处理", () => {
    const template = '<view class="base" :class="{ active: isActive }">Hi</view>';
    const result = transformTemplate(template, hash);
    expect(result).toContain('class="base _trgc18q"');
    expect(result).toContain(`'${hash}'`);
  });

  it("无 class 的元素也要追加哈希(用静态 class 注入)", () => {
    const template = "<view>Hi</view>";
    const result = transformTemplate(template, hash);
    expect(result).toContain(`class="${hash}"`);
  });

  it("自闭合元素也处理", () => {
    const template = '<image src="x.png" />';
    const result = transformTemplate(template, hash);
    expect(result).toContain(`class="${hash}"`);
  });

  it("自闭合元素无空格 <image/> 也处理(不粘连)", () => {
    // 之前 bug:<image/> → <imageclass="_trgc18q"/>(标签名和 class 粘连)
    const template = "<image/>";
    const result = transformTemplate(template, hash);
    expect(result).toContain(`class="${hash}"`);
    // 标签名和 class 之间必须有分隔
    expect(result).not.toContain("imageclass");
    expect(result).toMatch(/<image\s+class="/);
  });

  it("自闭合元素无属性 <img /> 也处理", () => {
    const template = "<img />";
    const result = transformTemplate(template, hash);
    expect(result).toContain(`class="${hash}"`);
    expect(result).toMatch(/<img\s+class="/);
  });

  it("多行属性的自闭合元素也处理", () => {
    // 之前 bug:多行属性时正则无法匹配,hash 未注入
    const template = '<image\n  src="x.png"\n  mode="aspectFit"\n/>';
    const result = transformTemplate(template, hash);
    expect(result).toContain(`class="${hash}"`);
    expect(result).toContain('src="x.png"');
    expect(result).toContain('mode="aspectFit"');
  });

  it('属性紧贴斜杠 <image src="x.png"/> 也处理', () => {
    const template = '<image src="x.png"/>';
    const result = transformTemplate(template, hash);
    expect(result).toContain(`class="${hash}"`);
    expect(result).toContain('src="x.png"');
  });

  it("多个元素都处理", () => {
    const template = '<view class="a"><text class="b">Hi</text></view>';
    const result = transformTemplate(template, hash);
    expect(result).toContain('class="a _trgc18q"');
    expect(result).toContain('class="b _trgc18q"');
  });

  it("属性值包含斜杠(如 @/ 路径)也能处理", () => {
    // 之前 bug:正则 [^<>\/] 排除了 /,导致 src="@/static/..." 中的 / 让属性匹配提前终止
    // 整个标签无法被正则匹配,hash 不注入,scoped 样式失效
    const template =
      '<image src="@/static/images/rebotImg/common_no_permission.png" class="w-24 h-32 mb-4 test_text" mode="aspectFit" />';
    const result = transformTemplate(template, hash);
    // class 应该被追加 hash
    expect(result).toContain('class="w-24 h-32 mb-4 test_text _trgc18q"');
    // src 应该完整保留(不被截断)
    expect(result).toContain("@/static/images/rebotImg/common_no_permission.png");
    // mode 也应该保留
    expect(result).toContain('mode="aspectFit"');
  });

  it("属性值包含斜杠且无 class 时也注入 hash", () => {
    const template = '<image src="@/static/img/x.png" mode="aspectFit" />';
    const result = transformTemplate(template, hash);
    expect(result).toContain(`class="${hash}"`);
    expect(result).toContain("@/static/img/x.png");
  });
});
