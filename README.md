<div align="center">
  <img alt="taro-vue-scoped logo" width="120" height="120" src="./logo.png">
  <h1>taro-scoped-styles</h1>
  <span>中文   |   <a href="./README.en.md">English</a></span>
</div>

# 简介

为了解决Taro也能够在小程序使用scoped。

Vue SFC 的 `<style scoped>` 通过 `data-v-xxx` 属性选择器实现样式隔离,但小程序平台对属性选择器支持不一致,且 Taro 编译过程中可能丢失这些属性,导致 scoped 样式失效。

本插件将 `data-v-xxx` 属性选择器转换为类名选择器,让 scoped 样式在所有小程序平台正常工作。

## 特性

- ✅ 纯编译时转换,零运行时开销
- ✅ 兼容所有 Taro 支持的小程序平台
- ✅ 支持 Vue 3 和 Vue 2
- ✅ 支持 CSS / SCSS / Less / Stylus
- ✅ 支持 `:deep()` / `::v-deep` / `>>>` 深度选择器
- ✅ 不影响非 scoped 样式
- ✅ 只会在小程序端使用，不会影响RN、H5等非小程序

## 快速开始

安装依赖

```sh
npm install taro-scoped-styles --save-dev
# 或
yarn add taro-scoped-styles -D
# 或
pnpm add taro-scoped-styles -D
```

Taro config文件配置（插件会在编译时自动处理,无需其他配置。）

```ts
const config = {
  plugins: ['taro-scoped-styles']
}
```

## 兼容性

- Taro 3.x 及以上(包括 4.x)
- Vue 3(推荐)/ Vue 2
- 所有 Taro 支持的小程序平台

## 许可证

[MIT](./LICENSE)
