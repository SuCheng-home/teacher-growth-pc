/**
 * auth-layout-zw 本地替身（仅 mock 模式通过 vite alias 生效，生产构建不受影响）
 * - 跳过 initApp / 登录 / token 校验
 * - request / noTokenService / mingleAxios 统一走 mock/routes.js
 * - store.getters 提供当前教师、组织、权限等登录态
 */
import { ROUTES } from './routes';
import { TEACHER } from './data/teacher';

const APP_ORIGIN = 'thDevelopment';

const avatarSvg = (text, bg) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${bg[0]}"/><stop offset="1" stop-color="${bg[1]}"/></linearGradient></defs><circle cx="20" cy="20" r="20" fill="url(#g)"/><text x="20" y="26" font-size="${text.length > 1 ? 13 : 17}" font-family="PingFang SC,Microsoft YaHei,sans-serif" font-weight="700" text-anchor="middle" fill="#fff">${text}</text></svg>`
  )}`;
const AVATAR = avatarSvg(TEACHER.name.slice(0, 1), ['#3b8bff', '#1d6ae5']);
const LOGO = avatarSvg('十三', ['#1d6ae5', '#0f3f9e']);

const getters = {
  name: TEACHER.name,
  avatar: 'mock-avatar',
  token: 'mock-token',
  tenantId: 'mock-tenant',
  city: { code: '3201', name: '南京市' },
  area: { code: '320106', name: '鼓楼区' },
  unit: { code: 'njsz13', name: '南京市第十三中学' },
  // 外链菜单（电子档案袋 / 校级评选）在 mock 模式下指回本站
  curRootUrl: '#/mock-external/',
  permissions: ['vision', 'portrait', 'peer', 'data', 'team', 'ai'].flatMap((k) => [`${APP_ORIGIN}-${k}`, `-${k}`]),
  curAppJson: { name: '教师发展平台', sysAppNicename: '教师发展平台' },
  saasOrgCode: 'njsz13',
  saasOrgJson: { orgCode: 'njsz13', orgType: 3, name: '南京市第十三中学' },
  saasOrgParams: { workPageParams: JSON.stringify({ name: '南京市第十三中学', logoModel: 0, squareIcon: 'mock-logo' }) }
};

export const store = { getters, state: {}, dispatch: () => Promise.resolve(), commit() {} };

export const mixin = {
  showImageComputed: (key) => (key === 'mock-logo' ? LOGO : key === 'mock-avatar' ? AVATAR : key || AVATAR),
  avatarLoadError: '',
  getDownloadUrlByAttachmentKey: (key) => `data:text/plain;charset=utf-8,${encodeURIComponent(`【模拟附件】${key}`)}`
};

/* ------------------------------ 请求模拟 ------------------------------ */
function normalize(url = '') {
  return String(url).replace(/^https?:\/\/[^/]+/, '').replace(/^\/+/, '').split('?')[0];
}
function parseBody(data) {
  if (typeof data === 'string') {
    try { return JSON.parse(data); } catch (e) { return data; }
  }
  return data;
}
function parseQuery(url = '') {
  const q = String(url).split('?')[1];
  if (!q) return {};
  return Object.fromEntries(new URLSearchParams(q));
}

const LATENCY = [120, 380];

export function request(config = {}) {
  const path = normalize(config.url);
  const params = { ...parseQuery(config.url), ...(config.params || {}) };
  const body = parseBody(config.data);
  const handler = ROUTES[path];
  const delay = LATENCY[0] + Math.random() * (LATENCY[1] - LATENCY[0]);

  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (!handler) {
        console.warn(`[mock] 未登记接口：${(config.method || 'get').toUpperCase()} /${path}`, params, body);
        resolve({ code: 200, success: true, msg: 'mock: 未登记接口', data: null });
        return;
      }
      try {
        // 深拷贝，防止页面修改响应对象污染模拟库
        const raw = handler(params, body);
        const data = raw === undefined ? null : JSON.parse(JSON.stringify(raw));
        console.info(`[mock] ${(config.method || 'get').toUpperCase()} /${path}`, { params, body, data });
        resolve({ code: 200, success: true, msg: 'ok', data });
      } catch (err) {
        const res = { code: 500, success: false, msg: err.message || '模拟接口异常', data: null };
        console.warn(`[mock] ${path} → 失败：${res.msg}`);
        // 与真实拦截器一致：业务失败统一提示并 reject
        import('element-ui').then(({ Message }) => Message && Message.error(res.msg)).catch(() => {});
        reject(res);
      }
    }, delay);
  });
}
export const noTokenService = request;
export const mingleAxios = request;

/* ------------------------------ 鉴权相关空实现 ------------------------------ */
export const registryEnvVariables = () => {};
export const initApp = () => {
  console.info('%c[mock] 已启用模拟数据模式：跳过登录鉴权，接口由 mock/routes.js 提供', 'color:#1d6ae5;font-weight:bold');
  return Promise.resolve();
};
export const routerHandler = () => {};
export const getToken = () => 'mock-token';
export const gotoLoginPage = () => console.warn('[mock] gotoLoginPage 已忽略');

export default { store, mixin, request, noTokenService, mingleAxios, registryEnvVariables, initApp, routerHandler, getToken, gotoLoginPage };
