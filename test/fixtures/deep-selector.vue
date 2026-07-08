<template>
  <view class="parent">
    <child-component class="child" />
  </view>
</template>

<script>
export default {
  name: 'DeepSelector'
}
</script>

<style scoped>
.parent :deep(.child) {
  color: blue;
}
.parent {
  padding: 10px;
}
</style>
