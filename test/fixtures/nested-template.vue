<template>
  <view class="container">
    <template v-if="show">
      <text class="title">Hello</text>
    </template>
    <template v-else>
      <text class="placeholder">Empty</text>
    </template>
  </view>
</template>

<script>
export default {
  name: 'NestedTemplate',
  data() {
    return { show: true }
  }
}
</script>

<style scoped>
.container {
  padding: 20px;
}
.title {
  color: red;
}
.placeholder {
  color: gray;
}
</style>
