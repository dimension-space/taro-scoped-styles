<template>
  <view class="static" :class="{ active: isActive }">
    <text :class="['text', dynamicClass]">Hello</text>
    <image src="x.png" />
    <view>no class</view>
  </view>
</template>

<script>
export default {
  data() {
    return { isActive: true, dynamicClass: 'dyn' }
  }
}
</script>

<style scoped>
.static { color: red; }
</style>
