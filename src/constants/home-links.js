/**
 * 外部系统跳转地址统一配置（侧栏菜单、成长首页快捷入口 / 卡片共用，避免地址散落各组件）
 * 地址以平台根地址 curRootUrl 为前缀（由 auth-layout-zw 鉴权初始化后提供），运行时拼接。
 */
import { store } from 'auth-layout-zw';

/* 根地址：取不到时退回站点根，保证拼出来的仍是相对可用地址 */
function rootUrl() {
  return (store.getters && store.getters.curRootUrl) || '/';
}

/*
 * 积分明细 / 积分上报：本平台不再自建页面，跳转到积分系统。
 * TODO(上线前确认)：积分系统真实路径待提供，当前为约定占位路径；
 *      置空字符串即可让首页对应入口显示为「暂未开放」置灰态。
 */
export const POINTS_DETAIL_PATH = 'teacherPoints/myDetail';
export const POINTS_REPORT_PATH = 'teacherPoints/report';

export const HOME_LINKS = {
  /* 电子档案袋 · 我的填报任务 */
  archiveTaskList: () => `${rootUrl()}teacherArchivesSchNew/myTask/list`,
  /* 电子档案袋 · 指定批次填报 */
  archiveTaskFill: (taskCode) => `${rootUrl()}teacherArchivesSchNew/myTask/index?taskCode=${encodeURIComponent(taskCode || '')}`,
  /* 电子档案袋 · 我的修改记录 */
  archiveRecord: () => `${rootUrl()}teacherArchivesSchNew/myRecord`,
  /* 校级评选 · 指定活动申报列表 */
  evaluateReport: (activityId) => {
    const key = encodeURIComponent(JSON.stringify({ pageType: 1 }));
    return `${rootUrl()}evaluateSch/activityMain/${activityId}/activityIndex/reportList?key=${key}`;
  },
  /* 积分明细（外链） */
  pointsDetail: () => (POINTS_DETAIL_PATH ? `${rootUrl()}${POINTS_DETAIL_PATH}` : ''),
  /* 积分上报（外链） */
  pointsReport: () => (POINTS_REPORT_PATH ? `${rootUrl()}${POINTS_REPORT_PATH}` : '')
};

/* 新窗口打开外部地址；地址为空时不打开并返回 false，由调用方提示 */
export function openExternal(url) {
  if (!url) return false;
  window.open(url, '_blank', 'noopener');
  return true;
}
