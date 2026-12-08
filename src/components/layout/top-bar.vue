<template>
  <header class="topbar">
    <div class="topbar-left">
      <!-- 侧栏折叠开关：两枚图标用 v-show 切换（lucide 会把 <i> 替换成 <svg>，v-if 换分支会导致图标残留） -->
      <button
        v-if="showSidebarToggle"
        class="sidebar-toggle"
        type="button"
        :title="collapsed ? '展开侧栏' : '收起侧栏'"
        :aria-label="collapsed ? '展开侧栏' : '收起侧栏'"
        :aria-expanded="collapsed ? 'false' : 'true'"
        @click="toggleSidebar"
      >
        <span v-show="collapsed" class="st-ico"><i data-lucide="panel-left-open"></i></span>
        <span v-show="!collapsed" class="st-ico"><i data-lucide="panel-left-close"></i></span>
      </button>
      <div class="breadcrumb">教师发展 <span>›</span> <strong>{{ pageTitle }}</strong></div>
    </div>
    <div class="header-actions">
      <img class="avatar" :src="avatar" alt="" :onerror="loadAvatarError">
      <span>{{ displayName }}</span>
    </div>
  </header>
</template>

<script>
import { store as authStore, mixin } from 'auth-layout-zw';
export default {
  name: 'TopBar',
  props: { showSidebarToggle: { type: Boolean, default: true } },
  computed: {
    loadAvatarError() {
      return mixin.avatarLoadError
    },
    pageTitle() {
      return this.$route.meta && this.$route.meta.title ? this.$route.meta.title : '成长愿景';
    },
    displayName() {
      return authStore.getters.name
    },
    avatar() {
      return mixin.showImageComputed(authStore.getters.avatar)
    },
    collapsed() {
      return this.$store.getters.sidebarCollapsed;
    }
  },
  methods: {
    toggleSidebar() {
      this.$store.dispatch('app/toggleSidebar');
    }
  }
};
</script>
