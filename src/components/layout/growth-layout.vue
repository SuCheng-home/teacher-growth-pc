<template>
  <!-- 布局壳：侧栏折叠态挂 .is-collapsed；路由 meta.wide 的页面（成长首页）放开内容区最大宽度 -->
  <div class="growth-layout" :class="{ 'is-collapsed': collapsed }">
    <side-nav />
    <div class="workspace">
      <top-bar />
      <main :class="{ wide: isWide }">
        <router-view />
      </main>
      <footer v-show="!isWide">
        <span>南京市第十三中学 · 教师发展平台</span>
        <span>本页分析结果仅供参考，最终解释权归组织和管理部门所有</span>
      </footer>
    </div>
  </div>
</template>

<script>
import SideNav from './side-nav.vue';
import TopBar from './top-bar.vue';

export default {
  name: 'GrowthLayout',
  components: { SideNav, TopBar },
  computed: {
    collapsed() {
      return this.$store.getters.sidebarCollapsed;
    },
    // 宽版页面自带页脚，布局壳页脚隐藏
    isWide() {
      return !!(this.$route.meta && this.$route.meta.wide);
    }
  }
};
</script>
