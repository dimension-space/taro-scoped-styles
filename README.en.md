<div align="center">
  <img alt="taro-vue-scoped logo" width="120" height="120" src="./logo.png">
  <h1>taro-scoped-styles</h1>
  <span><a href="./README.md">中文</a>   |   English</span>
</div>

# Introduction

In order to solve Taro's problem, he can also use scoped in the mini program.

Vue SFC implements style isolation through the data-v-xxx property selector, but the mini program platform does not support consistent property selectors, and these properties may be lost during Taro compilation, resulting in the failure of the scoped style.

This plugin converts the 'data-v-xxx' attribute selector into a class name selector, allowing the scoped style to work properly on all mini program platforms.

## Characteristic

- ✅  Pure compile time conversion, zero runtime overhead
- ✅  Compatible with all Taro supported mini program platforms
- ✅  Supports Vue 3 and Vue 2
- ✅  Support CSS/SCSS/Less/Stylus
- ✅  Support `: deep() `/`: v-deep `/`>>` Depth selector
- ✅  Does not affect non scored styles
- ✅  It will only be used on the mini program side and will not affect non mini programs such as RN and H5

## Quick Start

Install dependencies

```sh
npm install taro-scoped-styles --save-dev
# 或
yarn add taro-scoped-styles -D
# 或
pnpm add taro-scoped-styles -D
```

Taro config file configuration (The plugin will automatically handle it during compilation, no additional configuration is required.)

```ts
const config = {
  plugins: ['taro-scoped-styles']
}
```

## Compatibility

- ✅ **Perfectly supports Taro 3.x and Taro 4.x**
- ✅ Vue 3 (recommended) / Vue 2
- ✅ All Taro-supported mini-program platforms

### Platform Detection

The plugin automatically detects the compilation platform and only activates on the following mini-program platforms:

- WeChat Mini Program (weapp)
- Alipay Mini Program (alipay)
- ByteDance Mini Program (tt)
- Baidu Mini Program (swan)
- QQ Mini Program (qq)
- JD Mini Program (jd)

H5 / React Native / Harmony and other platforms natively support scoped, so the plugin automatically skips processing.

### Taro Version Compatibility

The plugin implements intelligent platform detection:

```typescript
// Taro 3.x: ctx.runOpts.platform
// Taro 4.x: ctx.runOpts.options.platform
const platform = ctx.runOpts?.options?.platform || ctx.runOpts?.platform || process.env.TARO_ENV;
```

Whether you're using Taro 3.x or Taro 4.x, the plugin correctly identifies the compilation platform.

## License

[MIT](./LICENSE)
