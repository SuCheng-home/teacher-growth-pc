/**
 * 布局壳状态：侧栏展开 / 折叠
 * 折叠态写入 localStorage 记忆；首次访问无记忆时，窄屏（< 1366）默认折叠，宽屏默认展开
 */
const STORAGE_KEY = 'tg-sidebar-collapsed';
const AUTO_COLLAPSE_WIDTH = 1366;

function readCollapsed() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === '1') return true;
    if (saved === '0') return false;
  } catch (err) {
    // 隐私模式等禁用存储的场景按视口宽度兜底
  }
  return typeof window !== 'undefined' && window.innerWidth < AUTO_COLLAPSE_WIDTH;
}

function saveCollapsed(collapsed) {
  try {
    window.localStorage.setItem(STORAGE_KEY, collapsed ? '1' : '0');
  } catch (err) {
    // 存储不可用时仅本次会话生效
  }
}

const app = {
  namespaced: true,
  state: {
    sidebarCollapsed: readCollapsed()
  },
  mutations: {
    SET_SIDEBAR_COLLAPSED: (state, collapsed) => {
      state.sidebarCollapsed = !!collapsed;
      saveCollapsed(state.sidebarCollapsed);
    }
  },
  actions: {
    toggleSidebar({ commit, state }) {
      commit('SET_SIDEBAR_COLLAPSED', !state.sidebarCollapsed);
    }
  }
};

export default app;
