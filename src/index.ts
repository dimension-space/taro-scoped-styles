import path from "path";

/**
 * 小程序平台列表
 * 只有这些平台会激活 scoped 样式转换
 * H5/RN/Harmony 等平台原生支持 scoped,不需要转换
 */
const MINI_PROGRAM_PLATFORMS = [
  "weapp", // 微信小程序
  "alipay", // 支付宝小程序
  "tt", // 字节跳动小程序
  "swan", // 百度小程序
  "qq", // QQ 小程序
  "jd", // 京东小程序
  "kwai", // 快手小程序(预留)
  "lark", // 飞书小程序(预留)
];

/**
 * Taro 插件入口
 *
 * 使用方式:在 Taro 项目的 config/index.js 中配置
 *   plugins: ['taro-scoped-styles']
 *
 * 工作原理:
 *   1. 读取当前编译目标平台(ctx.runOpts.platform)
 *   2. 只在小程序平台(weapp/alipay/tt 等)注册 loader
 *      H5/RN/Harmony 等平台原生支持 scoped,不需要转换,避免影响原有行为
 *   3. 通过 ctx.modifyWebpackChain 钩子修改 webpack 配置,
 *      注册一个独立的 enforce: 'pre' rule,在 vue-loader 之前处理 .vue 文件,
 *      把 scoped 样式机制改写为类名选择器机制
 *
 * 兼容性:
 *   - 支持 Taro 3.x: ctx.runOpts.platform 直接获取平台
 *   - 支持 Taro 4.x: ctx.runOpts.options.platform 获取平台
 *
 * @param ctx Taro 插件上下文,提供 runOpts、modifyWebpackChain 等
 * @param options 用户传入的插件配置(预留,目前未使用)
 */
export default (ctx: any, options: any = {}) => {
  // 兼容 Taro 3.x 和 Taro 4.x 的平台获取方式
  const platform = getPlatform(ctx);

  // 非小程序平台不注册 loader,保留原生 scoped 行为
  if (!MINI_PROGRAM_PLATFORMS.includes(platform)) {
    return;
  }

  ctx.modifyWebpackChain(({ chain }: { chain: any }) => {
    const loaderPath = path.resolve(__dirname, "loader.js");

    chain.module
      .rule("taro-scoped-styles")
      .test(/\.vue$/)
      .enforce("pre")
      .use("taro-scoped-styles")
      .loader(loaderPath)
      .options(options);
  });
};

/**
 * 从 ctx.runOpts 中获取平台信息
 * 兼容 Taro 3.x 和 Taro 4.x
 *
 * Taro 3.x 结构: { platform: 'weapp', ... }
 * Taro 4.x 结构: { _: ['build'], options: { platform: 'weapp', ... } }
 *
 * @param ctx Taro 插件上下文
 * @returns 平台名称,如 'weapp', 'alipay', 'h5' 等
 */
function getPlatform(ctx: any): string {
  const runOpts = ctx.runOpts || {};

  // Taro 4.x: options.platform
  if (runOpts.options?.platform) {
    return runOpts.options.platform;
  }

  // Taro 3.x: platform
  if (runOpts.platform) {
    return runOpts.platform;
  }

  // 兜底:尝试从环境变量获取
  return process.env.TARO_ENV || process.env.TARO_PLATFORM || "";
}
