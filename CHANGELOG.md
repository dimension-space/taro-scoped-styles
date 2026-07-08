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
