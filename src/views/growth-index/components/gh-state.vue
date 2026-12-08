<template>
  <!-- 区块三态占位：加载骨架 / 失败可重试 / 空态（可带操作）。
       三个分支都用 v-show：lucide 会把 <i> 换成 <svg>，v-if 换分支会造成图标残留 -->
  <div class="gh-state-host">
    <div v-show="state.loading" class="gh-skeleton" aria-busy="true" aria-label="加载中">
      <span></span><span></span><span></span>
    </div>
    <div v-show="!state.loading && state.error" class="gh-state" role="alert">
      <i data-lucide="cloud-off"></i>
      <span>{{ errorText }}</span>
      <button class="gh-btn-text" type="button" @click="$emit('retry')">重新加载</button>
    </div>
    <div v-show="!state.loading && !state.error" class="gh-state">
      <i :data-lucide="emptyIcon"></i>
      <span>{{ emptyText }}</span>
      <slot />
    </div>
  </div>
</template>

<script>
export default {
  name: 'GhState',
  props: {
    /* { loading, error } */
    state: { type: Object, required: true },
    emptyText: { type: String, default: '暂无数据' },
    emptyIcon: { type: String, default: 'inbox' },
    errorText: { type: String, default: '数据加载失败' }
  }
};
</script>

<style scoped>
.gh-state-host{flex:1;display:flex;flex-direction:column}
</style>
