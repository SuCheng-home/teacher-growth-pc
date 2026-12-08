import Vue from 'vue';
import Router from 'vue-router';
import routes from './routes';
import store from '../store';
import { getToken, gotoLoginPage, store as platformStore } from 'auth-layout-zw';

import { getAuthEnvConfig } from '../config/auth-env';

Vue.use(Router);

const router = new Router({
  routes
});

router.beforeEach(async (to, from, next) => {
  if (!getToken()) {
    gotoLoginPage();
    return;
  }
  if (to.meta.schoolReview && !(platformStore.getters.permissions || []).includes(getAuthEnvConfig().APP_ORIGIN + '-team')) {
    next('/growth/index');
    return;
  }
  try {
    await store.dispatch('archives/initIndexList');
  } catch (err) {
    console.warn('[teacher-growth-pc] initIndexList failed:', err);
  }
  next();
});

router.afterEach(to => {
  const title = to.meta && to.meta.title;
  document.title = title ? `${title} · 南京市第十三中学` : '南京市第十三中学 · 成长愿景';
});

export default router;
