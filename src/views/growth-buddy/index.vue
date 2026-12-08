<template>
  <div class="buddy-page">
    <top-bar :show-sidebar-toggle="false" />
    <main class="buddy-main">
      <buddy-chat ref="chat" in-page>
        <nav slot="navigation" class="buddy-nav" aria-label="教师成长导航">
          <router-link to="/growth/index"><i class="el-icon-house" aria-hidden="true"></i>成长首页</router-link>
          <a :href="archiveUrl" target="_blank" rel="noopener" aria-label="电子档案袋（在新标签页打开）"><i class="el-icon-folder-opened" aria-hidden="true"></i>电子档案袋</a>
          <router-link to="/growth/vision"><i class="el-icon-s-flag" aria-hidden="true"></i>成长愿景</router-link>
          <router-link to="/growth/peer"><i class="el-icon-data-analysis" aria-hidden="true"></i>同辈对比</router-link>
        </nav>
      </buddy-chat>
    </main>
  </div>
</template>

<script>
import TopBar from '@/components/layout/top-bar.vue';
import BuddyChat from './buddy-chat.vue';
import { HOME_LINKS } from '@/constants/home-links';

export default {
  name: 'GrowthBuddy',
  components: { BuddyChat, TopBar },
  props: { question: { type: String, default: '' } },
  computed: {
    archiveUrl() { return HOME_LINKS.archiveTaskList(); }
  },
  mounted() {
    if (this.question) this.$refs.chat.openAsk(this.question);
  }
};
</script>

<style scoped>
.buddy-page { height: 100vh; height: 100dvh; display: flex; flex-direction: column; background: white; }
.buddy-page .topbar { flex: none; }
.buddy-main { display: flex; flex: 1; min-height: 0; max-width: none; padding: 0; }
.buddy-nav {
  grid-column: 1; grid-row: 2; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px; padding: 12px; border-top: 1px solid var(--line); border-right: 1px solid var(--line); background: #f5f7fc;
}
.buddy-nav a { display: flex; align-items: center; justify-content: center; gap: 5px; min-height: 40px; border-radius: 8px; color: #405572; font-size: 14px; }
.buddy-nav i { color: #5178af; font-size: 16px; }
.buddy-nav a:hover, .buddy-nav a:focus-visible { background: #e5edfa; color: var(--primary-deep); }
@media (max-width: 700px) {
  .buddy-nav { grid-row: 3; grid-template-columns: repeat(4, minmax(0, 1fr)); padding: 4px 6px max(4px, env(safe-area-inset-bottom)); gap: 2px; border-right: 0; }
  .buddy-nav a { flex-direction: column; gap: 2px; min-height: 44px; font-size: 12px; }
}
</style>
