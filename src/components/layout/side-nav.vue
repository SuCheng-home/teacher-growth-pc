<template>
  <!-- 侧栏：展开 224px / 折叠 64px（纯图标 + 悬停提示），折叠态由 store app.sidebarCollapsed 控制并记忆 -->
  <aside class="sidebar" :class="{ collapsed }">
    <div class="brand" :class="{ 'has-long-logo': showLongLogo }" :title="brandName">
      <img
        v-if="brandLogoUrl"
        :key="brandLogoUrl"
        class="app-logo"
        :class="{ 'long-logo': showLongLogo, 'crop-logo': cropLongLogo }"
        :src="brandLogoUrl"
        :alt="collapsed ? brandName : ''"
        @load="handleLogoLoad"
        @error="handleLogoError"
      />
      <span v-else class="brand-mark" :role="collapsed && brandName ? 'img' : null" :aria-label="collapsed ? brandName : null">
        <i data-lucide="graduation-cap" aria-hidden="true"></i>
      </span>
      <div v-show="!collapsed" class="brand-text">
        <strong v-if="brandName">{{ brandName }}</strong>
        <small v-if="appName && appName !== brandName">{{ appName }}</small>
      </div>
    </div>
    <div v-show="!collapsed" class="side-sep"></div>
    <nav>
      <template v-for="(item, gIndex) in filterPermissionNavItems">
        <div
          v-if="item.type === 'navGroup'"
          :key="'g-' + item.key"
          class="nav-group"
          :class="{ 'has-active': isGroupActive(item) }"
          :data-open="collapsed || openGroups[item.key] ? '1' : '0'"
        >
          <!-- 折叠态：分组标题隐去，组与组之间以细线分隔，子菜单全部平铺 -->
          <div v-show="collapsed && gIndex > 0" class="nav-divider"></div>
          <button v-show="!collapsed" class="nav-caption" type="button" @click="toggleGroup(item.key)">
            <i class="cap-ico" :data-lucide="item.icon"></i>
            <span>{{ item.label }}</span>
            <i class="cap-caret" data-lucide="chevron-down"></i>
          </button>
          <div class="nav-sub">
            <!-- 包裹层：grid 0fr→1fr 折叠过渡需要单一 overflow:hidden 子层 -->
            <div class="nav-sub-inner">
              <el-tooltip
                v-for="child in item.children"
                :key="'t-' + (child.path || child.label)"
                :content="child.label"
                :disabled="!collapsed"
                placement="right"
                :open-delay="120"
              >
                <!-- 带 open 标记的菜单为外部系统地址：新窗口打开，不进前端路由 -->
                <a
                  v-if="child.open"
                  class="nav-item sub"
                  :href="child.path"
                  target="_blank"
                  rel="noopener"
                  @click="child.windowOpen && openExternalLink(child.path, $event)"
                >
                  <i :data-lucide="child.icon"></i>
                  <span class="nav-label">{{ child.label }}</span>
                </a>
                <router-link
                  v-else-if="child.path"
                  :to="child.path"
                  class="nav-item sub"
                  active-class="active"
                >
                  <i :data-lucide="child.icon"></i>
                  <span class="nav-label">{{ child.label }}</span>
                </router-link>
                <a v-else class="nav-item sub disabled">
                  <i :data-lucide="child.icon"></i>
                  <span class="nav-label">{{ child.label }}</span>
                </a>
              </el-tooltip>
            </div>
          </div>
        </div>
        <el-tooltip
          v-else
          :key="'t-' + item.label"
          :content="item.label"
          :disabled="!collapsed"
          placement="right"
          :open-delay="120"
        >
          <router-link
            v-if="item.path"
            :to="item.path"
            class="nav-item"
            :class="{ flat: item.flat }"
            active-class="active"
          >
            <i :data-lucide="item.icon"></i>
            <span class="nav-label">{{ item.label }}</span>
          </router-link>
          <a v-else class="nav-item disabled" :class="{ flat: item.flat }">
            <i :data-lucide="item.icon"></i>
            <span class="nav-label">{{ item.label }}</span>
          </a>
        </el-tooltip>
      </template>
    </nav>
  </aside>
</template>

<script>
import { store, mixin } from 'auth-layout-zw'
import { getAuthEnvConfig } from '@/config/auth-env';
import { HOME_LINKS } from '@/constants/home-links';

// 展开栏可用宽度约 187px。超出此比例的长图按宽度缩放后高度不到 25px。
const MAX_WORDMARK_ASPECT_RATIO = 7.5;

function logoSource(value, resolveKey = source => mixin.showImageComputed(source)) {
  if (Array.isArray(value)) return value.map(entry => logoSource(entry, resolveKey)).find(Boolean) || '';
  if (value && typeof value === 'object') return logoSource(value.attachmentKey || value.url, resolveKey);
  if (typeof value !== 'string') return '';

  const source = value.trim();
  if (!source || /^(https?:|data:image\/|\/)/i.test(source)) return source;
  return resolveKey(source);
}

export default {
  name: 'SideNav',
  data() {
    const env = getAuthEnvConfig()
    return {
      navItems: [
        {
          type: 'navGroup',
          key: 'self',
          icon: 'user-round',
          label: '个人成长空间',
          defaultOpen: true,
          children: [
            { label: '成长首页', icon: 'layout-dashboard', path: '/growth/index' },
            { label: '我的画像', icon: 'contact-round', path: '/growth/portrait' },
            { label: '电子档案袋', icon: 'folder-open', open: true, path: HOME_LINKS.archiveTaskList() },
            { label: '成长愿景', icon: 'route', path: '/growth/vision' },
            { label: '同辈对标', icon: 'chart-no-axes-combined', path: '/growth/peer' },
            { label: '校级评选', icon: 'award', path: '/growth/evaluation', permission: `${env.APP_ORIGIN}-team` },
          ]
        },
        // 校管理员·队伍分析
        {
          type: 'navGroup',
          key: 'team',
          icon: 'users-round',
          label: '学校队伍分析',
          defaultOpen: false,
          permission: `${env.APP_ORIGIN}-team`,
          children: [
            { label: '同辈对标', icon: 'chart-no-axes-combined', path: '/admin/team/peer' },
            { label: '队伍全景', icon: 'layout-dashboard', path: '/admin/team/analysis' },
            {
              label: '档案查询',
              icon: 'folder-search',
              open: true,
              windowOpen: true,
              path: 'https://stds.nje.cn/teacherArchivesSchNew/statisSch/statisIndex'
            }
          ]
        },
        // 管理端设置统一收纳，子项沿用原模块权限
        {
          type: 'navGroup',
          key: 'system',
          icon: 'settings',
          label: '系统设置',
          defaultOpen: false,
          children: [
            // 成长愿景设置
            { label: '愿景分类管理', icon: 'tags', path: '/admin/vision/category', permission: `${env.APP_ORIGIN}-vision` },
            { label: '标准管理', icon: 'library', path: '/admin/vision/standard', permission: `${env.APP_ORIGIN}-vision` },
            // 教师画像设置
            { label: '画像维度配置', icon: 'layout-grid', path: '/admin/portrait/dimension', permission: `${env.APP_ORIGIN}-portrait` },
            { label: '我的画像设置', icon: 'user-round-cog', path: '/admin/portrait/config', permission: `${env.APP_ORIGIN}-portrait` },
            { label: '画像指标绑定', icon: 'link-2', path: '/admin/portrait/bind', permission: `${env.APP_ORIGIN}-portrait` },
            { label: '分数段类型设置', icon: 'medal', path: '/admin/portrait/score-type', permission: `${env.APP_ORIGIN}-portrait` },
            // 同辈对标设置
            { label: '同辈对标设置', icon: 'users', path: '/admin/peer/setting', permission: `${env.APP_ORIGIN}-peer` },
            { label: '维度分析设置', icon: 'layers', path: '/admin/peer/dim-analysis', permission: `${env.APP_ORIGIN}-peer` },
            // 数据与校验
            { label: '发展大事件管理', icon: 'calendar-days', path: '/admin/data/events', permission: `${env.APP_ORIGIN}-data` },
            // { label: '试算与校验', icon: 'flask-conical', path: '/admin/data/trial', permission: `${env.APP_ORIGIN}-data` },
            // { label: '数据质量看板', icon: 'shield-check', path: '/admin/data/quality', permission: `${env.APP_ORIGIN}-data` },
            // { label: '报告口径', icon: 'file-text', path: '/admin/data/report', permission: `${env.APP_ORIGIN}-data` }
          ]
        },
        // {
        //   type: 'navGroup',
        //   key: 'ai',
        //   label: 'AI 助手',
        //   defaultOpen: false,
        //   children: [
        //     { label: '知识库文件', icon: 'database', path: '/admin/ai/knowledge' },
        //     { label: '提示词配置', icon: 'braces', path: '/admin/ai/prompt' },
        //     { label: '参数配置', icon: 'sliders-horizontal', path: '/admin/ai/parameter' },
        //     { label: '对话审计与用量', icon: 'scroll-text', path: '/admin/ai/audit' }
        //   ]
        // }
      ],
      // 折叠状态（手风琴：同时只展开一组）：初始仅第一个 defaultOpen 组展开，见 created 钩子
      openGroups: {},
      failedLogoUrls: [],
      loadedLogo: null
    };
  },
  computed: {
    currentPath() {
      return this.$route && this.$route.path ? this.$route.path : '';
    },
    filterPermissionNavItems() {
      const permissions = store.getters.permissions || [];
      return this.navItems.reduce((items, item) => {
        if (item.permission && !permissions.includes(item.permission)) return items;
        if (item.type !== 'navGroup') {
          items.push(item);
          return items;
        }

        const children = (item.children || []).filter(child => (
          !child.permission || permissions.includes(child.permission)
        ));
        if (!item.permission && children.length === 0) return items;
        items.push({ ...item, children });
        return items;
      }, []);
    },
    curAppJson() {
      return store.getters.curAppJson;
    },
    /* 平台名（品牌区第二行）：取当前应用名，未配置时不展示该行 */
    appName() {
      const app = this.curAppJson || {};
      return app.sysAppNicename || app.name || '';
    },
    /* 侧栏折叠态（store app 模块，localStorage 记忆） */
    collapsed() {
      return this.$store.getters.sidebarCollapsed;
    },
    longLogoUrl() {
      return logoSource(this.workPageParams.longLogo);
    },
    showLongLogo() {
      return !this.collapsed && !!this.longLogoUrl && this.brandLogoUrl === this.longLogoUrl && !this.cropLongLogo;
    },
    cropLongLogo() {
      const url = this.brandLogoUrl;
      if (!url || url !== this.longLogoUrl) return false;
      if (this.collapsed) return true;
      // 把带大幅留白的长图作为校徽展示，旁边仍使用平台组织信息里的校名。
      const logo = this.loadedLogo;
      return !!(this.brandName && logo?.url === url && logo.aspectRatio > MAX_WORDMARK_ASPECT_RATIO);
    },
    brandLogoUrl() {
      const orgIcon = logoSource(this.workPageParams.squareIcon);
      const appIcon = logoSource(this.curAppJson?.sysAppSquareIcon, key => mixin.commonShowImgBaseUrl + key);
      const candidates = this.collapsed || Number(this.workPageParams.logoModel) !== 1
        ? [orgIcon, this.longLogoUrl, appIcon]
        : [this.longLogoUrl, orgIcon, appIcon];
      return candidates.find(url => url && !this.failedLogoUrls.includes(url)) || '';
    },
    brandName() {
      const unit = store.getters.unit || {};
      const org = store.getters.saasOrgJson || {};
      return [unit.name, org.orgName, this.workPageParams.name]
        .find(name => typeof name === 'string' && name.trim())?.trim() || '';
    },
    /* 平台展示配置来自 saas 组织参数。 */
    workPageParams() {
      let params = (store.getters.saasOrgParams || {}).workPageParams;
      try {
        if (typeof params === 'string') params = JSON.parse(params);
        return params && typeof params === 'object' ? params : {};
      } catch (e) {
        return {};
      }
    },
  },
  watch: {
    currentPath() {
      this.expandActiveGroup();
    }
  },
  created() {
    /* 手风琴初始态：只开第一个 defaultOpen 组，其余全部收起 */
    let opened = false;
    this.filterPermissionNavItems.forEach((item) => {
      if (item.type === 'navGroup') {
        const open = !opened && !!item.defaultOpen;
        if (open) opened = true;
        this.$set(this.openGroups, item.key, open);
      }
    });
  },
  mounted() {
    this.expandActiveGroup();
  },
  methods: {
    openExternalLink(url, event) {
      if (!url) return;
      if (event) event.preventDefault();
      window.open(url, '_blank', 'noopener,noreferrer');
    },
    handleLogoLoad(event) {
      const img = event.target;
      const url = img.getAttribute('src');
      if (url !== this.brandLogoUrl || !img.naturalHeight) return;
      this.loadedLogo = { url, aspectRatio: img.naturalWidth / img.naturalHeight };
    },
    handleLogoError(event) {
      const url = event.target.getAttribute('src');
      if (url && !this.failedLogoUrls.includes(url)) this.failedLogoUrls.push(url);
    },
    /* 手风琴开关：展开某组时收起其余组；点已展开组则收起（允许全关） */
    toggleGroup(key) {
      if (this.openGroups[key]) {
        this.$set(this.openGroups, key, false);
      } else {
        Object.keys(this.openGroups).forEach((k) => this.$set(this.openGroups, k, k === key));
      }
    },
    isGroupActive(group) {
      return (group.children || []).some((child) => child.path === this.currentPath);
    },
    expandActiveGroup() {
      /* 路由命中某组时按手风琴口径只展开该组；未命中（如首页外部路由）保持现状 */
      const active = this.filterPermissionNavItems.find((item) => item.type === 'navGroup' && this.isGroupActive(item));
      if (active) {
        Object.keys(this.openGroups).forEach((k) => this.$set(this.openGroups, k, k === active.key));
      }
    }
  }
};
</script>
