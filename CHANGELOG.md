# Changelog

## 0.1.0

### Added

- 初始版本
- 实现 Taro 插件入口,通过 webpackChain 注册 loader
- 实现 webpack loader,作为 vue-loader 前置处理 SFC
- 实现 SFC 解析、哈希生成、CSS 选择器转换、模板注入
- 支持 `:deep()` / `::v-deep` / `>>>` 深度选择器
- 支持 CSS / SCSS / Less / Stylus 预处理器
- 完整的单元测试和集成测试(40 个测试用例)

## 1.0.1

### Added

- 更改了keyword

## 1.1.0

### Added

- 新增智能平台识别逻辑，兼容 Taro 3.x 和 4.x 版本的平台获取方式
- 优化模板转换逻辑：
  - 新增原生组件和HTML标签白名单，跳过自定义组件处理避免Vue警告
  - 修复静态class匹配正则，避免误匹配`:class`等绑定语法
- 适配Windows和Unix换行符，修复测试用例匹配问题
- 更新README文档，补充兼容性说明和平台识别机制
