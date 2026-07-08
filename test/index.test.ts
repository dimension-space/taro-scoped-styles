import taroPlugin from "../src/index";

// 创建链式 mock 模拟 webpack-chain 的 API
function createMockChain() {
  const mockUse = {
    loader: jest.fn().mockReturnThis(),
    options: jest.fn().mockReturnThis()
  };
  const mockRule = {
    test: jest.fn().mockReturnThis(),
    enforce: jest.fn().mockReturnThis(),
    use: jest.fn().mockReturnValue(mockUse)
  };
  const mockChain: any = {
    module: {
      rule: jest.fn().mockReturnValue(mockRule)
    }
  };
  return { mockChain, mockRule, mockUse };
}

// 创建模拟的 Taro 插件上下文
function createMockCtx(platform: string, mockChain: any) {
  const mockCtx: any = {
    runOpts: { platform },
    modifyWebpackChain: jest.fn((cb: any) => {
      cb({ chain: mockChain });
    })
  };
  return mockCtx;
}

describe("Taro Plugin Entry", () => {
  it("默认导出是一个函数", () => {
    expect(typeof taroPlugin).toBe("function");
  });

  it("调用插件时注册 modifyWebpackChain 钩子", () => {
    const mockCtx: any = {
      runOpts: { platform: "weapp" },
      modifyWebpackChain: jest.fn()
    };
    taroPlugin(mockCtx, {});
    expect(mockCtx.modifyWebpackChain).toHaveBeenCalledTimes(1);
  });

  describe("小程序平台:应注册 loader", () => {
    const miniPlatforms = ["weapp", "alipay", "tt", "swan", "qq", "jd"];

    miniPlatforms.forEach(platform => {
      it(`平台 ${platform} 应该注册 pre rule`, () => {
        const { mockChain, mockRule, mockUse } = createMockChain();
        const mockCtx = createMockCtx(platform, mockChain);

        taroPlugin(mockCtx, {});

        expect(mockChain.module.rule).toHaveBeenCalledWith("taro-scoped-styles");
        expect(mockRule.test).toHaveBeenCalledWith(/\.vue$/);
        expect(mockRule.enforce).toHaveBeenCalledWith("pre");
        expect(mockRule.use).toHaveBeenCalledWith("taro-scoped-styles");
        expect(mockUse.loader).toHaveBeenCalled();
      });
    });
  });

  describe("非小程序平台:不应注册 loader", () => {
    const nonMiniPlatforms = ["h5", "rn", "harmony", "swiftui"];

    nonMiniPlatforms.forEach(platform => {
      it(`平台 ${platform} 不应该注册任何 rule`, () => {
        const { mockChain, mockRule } = createMockChain();
        const mockCtx = createMockCtx(platform, mockChain);

        taroPlugin(mockCtx, {});

        // 不应该调用 chain.module.rule,即完全不注册 loader
        expect(mockChain.module.rule).not.toHaveBeenCalled();
        expect(mockRule.test).not.toHaveBeenCalled();
        expect(mockRule.enforce).not.toHaveBeenCalled();
      });
    });
  });
});
