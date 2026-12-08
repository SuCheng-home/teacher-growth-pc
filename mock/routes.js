/**
 * 模拟接口路由表：url（去掉域名/前导斜杠）→ handler(params, body)
 * handler 返回值作为响应 data；抛出 Error 视为 success=false（Promise reject，与真实拦截器一致）。
 * 未登记的接口返回空数据并在控制台告警，便于发现遗漏。
 */
import * as T from './data/teacher';
import * as C from './data/common';
import * as P from './data/portrait-peer';
import * as V from './data/vision';

const page = (list, params = {}, keys = ['rows']) => {
  const cur = Number(params.currentPage || params.pageNumber || params.pageNum || 1);
  const size = Number(params.pageSize || 10);
  const rows = list.slice((cur - 1) * size, cur * size);
  const out = { total: list.length, current: cur, size };
  keys.forEach((k) => { out[k] = rows; });
  return out;
};
const like = (v, kw) => !kw || String(v || '').includes(kw);
const conditionCount = (body = {}) => ((body.queryCondition || {}).conditions || []).length;

let EVENT_SEQ = 100;

export const ROUTES = {
  /* ---------- 档案 ---------- */
  'teacherDevelop/teacherIndex/list': (p) => T.INDEX_BY_LEVEL[Number(p.level) || 0] || [],
  'teacherDevelop/teacher/data/getTeacherDataByCardId': () => ({ teacher: T.ARCHIVE }),
  'teacherDevelop/teacherIndex/record/page': (p) => {
    const list = p.approvalStatus ? T.RECORDS.filter((r) => String(r.approvalStatus) === String(p.approvalStatus)) : T.RECORDS;
    return page(list, p, ['rows']);
  },
  'teacherDevelop/teacherIndex/record/myStatusNum': () => T.statusNum(),
  'teacherDevelop/teacherArchive/task/myTaskPage': (p) => page(T.TASKS, p, ['rows']),

  /* ---------- 大事件 ---------- */
  'teacherDevelop/aiAnalysis/event/pageList': (p) => {
    const list = C.EVENTS.map((e) => C.eventWithStatus(e))
      .filter((e) => (!p.termCode || e.termCode === p.termCode) && (!p.categoryCode || e.categoryCode === p.categoryCode) && like(e.title, p.title))
      .sort((a, b) => a.eventStartTime.localeCompare(b.eventStartTime));
    return page(list, p, ['records']);
  },
  'teacherDevelop/aiAnalysis/event/detail': (p) => {
    const e = C.EVENTS.find((x) => x.id === String(p.id));
    if (!e) throw new Error('大事件不存在');
    return C.eventWithStatus(e);
  },
  'teacherDevelop/aiAnalysis/event/save': (p, body = {}) => {
    const cat = C.DICTS[113701].find((c) => c.code === body.categoryCode) || {};
    if (body.id) {
      const e = C.EVENTS.find((x) => x.id === String(body.id));
      Object.assign(e, body, { categoryName: cat.name || e.categoryName });
      return C.eventWithStatus(e);
    }
    const e = { collectFlag: 2, ...body, id: `E${++EVENT_SEQ}`, categoryName: cat.name || '' };
    C.EVENTS.push(e);
    return C.eventWithStatus(e);
  },
  'teacherDevelop/aiAnalysis/event/delete': (p) => {
    const i = C.EVENTS.findIndex((x) => x.id === String(p.id));
    if (i > -1) C.EVENTS.splice(i, 1);
    return null;
  },

  /* ---------- 校级评选 ---------- */
  'assessment/project/reportList': (p) => page(C.EVALUATIONS.filter((e) => (p.status == null || p.status === '' || String(e.status) === String(p.status)) && like(e.title, p.title)), p, ['records']),

  /* ---------- 画像 ---------- */
  'teacherDevelop/aiAnalysis/personalProfile/getProfile': () => P.PROFILE,
  'teacherDevelop/aiAnalysis/personalProfile/getDimensionStat': () => P.DIMENSION_STAT,
  'teacherDevelop/aiAnalysis/profileShowSet/get': () => P.PROFILE_SHOW_SET,
  'teacherDevelop/aiAnalysis/profileShowSet/save': (p, body) => Object.assign(P.PROFILE_SHOW_SET, body),

  'teacherDevelop/aiAnalysis/profileIndexBind/list': (p) => P.PROFILE_INDEX_BINDS.filter((b) =>
    (!p.moduleCode || String(b.moduleCode) === String(p.moduleCode)) && (!p.bindType || String(b.bindType) === String(p.bindType)) && (!p.isEnable || String(b.isEnable) === String(p.isEnable))),
  'teacherDevelop/aiAnalysis/profileIndexBind/enabledList': () => P.PROFILE_INDEX_BINDS.filter((b) => b.isEnable === 1),
  'teacherDevelop/aiAnalysis/profileIndexBind/save': (p, body = {}) => {
    if (body.id) Object.assign(P.PROFILE_INDEX_BINDS.find((b) => b.id === String(body.id)) || {}, body);
    else P.PROFILE_INDEX_BINDS.push({ isEnable: 1, ...body, id: String(Date.now()) });
    return null;
  },
  'teacherDevelop/aiAnalysis/profileIndexBind/delete': (p) => { const i = P.PROFILE_INDEX_BINDS.findIndex((b) => b.id === String(p.id)); if (i > -1) P.PROFILE_INDEX_BINDS.splice(i, 1); return null; },
  'teacherDevelop/aiAnalysis/profileIndexBind/updateEnable': (p) => { const b = P.PROFILE_INDEX_BINDS.find((x) => x.id === String(p.id)); if (b) b.isEnable = Number(p.isEnable); return null; },

  'teacherDevelop/aiAnalysis/profileScoreTypeSet/list': () => P.SCORE_TYPES,
  'teacherDevelop/aiAnalysis/profileScoreTypeSet/enabledList': () => P.SCORE_TYPES.filter((t) => t.isEnable === 1),
  'teacherDevelop/aiAnalysis/profileScoreTypeSet/matchType': (p) => P.matchScoreType(p.score),
  'teacherDevelop/aiAnalysis/profileScoreTypeSet/save': (p, body = {}) => {
    if (body.id) Object.assign(P.SCORE_TYPES.find((t) => t.id === String(body.id)) || {}, body);
    else P.SCORE_TYPES.push({ isEnable: 1, ...body, id: String(Date.now()) });
    return null;
  },
  'teacherDevelop/aiAnalysis/profileScoreTypeSet/delete': (p) => { const i = P.SCORE_TYPES.findIndex((t) => t.id === String(p.id)); if (i > -1) P.SCORE_TYPES.splice(i, 1); return null; },
  'teacherDevelop/aiAnalysis/profileScoreTypeSet/updateEnable': (p) => { const t = P.SCORE_TYPES.find((x) => x.id === String(p.id)); if (t) t.isEnable = Number(p.isEnable); return null; },

  /* ---------- 同辈对标 ---------- */
  'teacherDevelop/aiAnalysis/peerBind/list': (p) => P.peerBindList(p),
  'teacherDevelop/aiAnalysis/peerBind/save': (p, body = []) => {
    (Array.isArray(body) ? body : [body]).forEach((b) => {
      if (b.id) Object.assign(P.PEER_BINDS.find((x) => x.id === String(b.id)) || {}, b);
      else P.PEER_BINDS.push({ isShow: 1, useScope: 0, sortNo: 99, ...b, id: String(Date.now() + Math.random()).slice(0, 13) });
    });
    return null;
  },
  'teacherDevelop/aiAnalysis/peerBind/delete': (p) => { const i = P.PEER_BINDS.findIndex((b) => b.id === String(p.id)); if (i > -1) P.PEER_BINDS.splice(i, 1); return null; },
  'teacherDevelop/aiAnalysis/peerCompare/getPeerCompareDataForTh': (p, body) => P.buildPeerStat(conditionCount(body)),
  'teacherDevelop/aiAnalysis/peerCompare/getSchoolCompareDataForAdmin': () => P.buildSchoolStat(),
  'teacherDevelop/aiAnalysis/peerCompareRecord/getLatest': () => P.peerLatestRecord(),
  'teacherDevelop/aiAnalysis/peerCompareRecord/getSchoolLatest': () => P.schoolLatestRecord(),
  'teacherDevelop/aiAnalysis/peerCompareRecord/detail': () => P.peerLatestRecord(),

  'teacherDevelop/aiAnalysis/peerCompareDimension/list': (p) => P.peerDimList(p),
  'teacherDevelop/aiAnalysis/peerCompareDimension/save': (p, body = {}) => {
    if (body.id) Object.assign(P.PEER_DIMS.find((d) => d.id === String(body.id)) || {}, body);
    else P.PEER_DIMS.push({ hasHighestJx: 1, isRank: 2, rankType: 2, sortNo: 99, ...body, id: String(Date.now()) });
    return null;
  },
  'teacherDevelop/aiAnalysis/peerCompareDimension/delete': (p) => { const i = P.PEER_DIMS.findIndex((d) => d.id === String(p.id)); if (i > -1) P.PEER_DIMS.splice(i, 1); return null; },
  'teacherDevelop/aiAnalysis/peerCompareDimensionOption/list': (p) => P.PEER_DIM_OPTIONS.filter((o) => !p.dimensionId || o.dimensionId === String(p.dimensionId)),
  'teacherDevelop/aiAnalysis/peerCompareDimensionOption/save': (p, body = {}) => {
    if (body.id) Object.assign(P.PEER_DIM_OPTIONS.find((o) => o.id === String(body.id)) || {}, body);
    else P.PEER_DIM_OPTIONS.push({ scoreList: [], ...body, id: String(Date.now()) });
    return null;
  },
  'teacherDevelop/aiAnalysis/peerCompareDimensionOption/delete': (p) => { const i = P.PEER_DIM_OPTIONS.findIndex((o) => o.id === String(p.id)); if (i > -1) P.PEER_DIM_OPTIONS.splice(i, 1); return null; },

  /* ---------- 成长愿景：后台 ---------- */
  'teacherDevelop/aiAnalysis/visionCategory/goalList': (p) => V.goalList(p),
  'teacherDevelop/aiAnalysis/visionCategory/saveGoal': (p, body) => V.saveGoal(body),
  'teacherDevelop/aiAnalysis/visionCategory/deleteGoal': (p) => V.deleteGoal(p.id),
  'teacherDevelop/aiAnalysis/visionStandard/list': (p) => V.standardList(p),
  'teacherDevelop/aiAnalysis/visionStandard/detail': (p) => V.standardDetail(p.id),
  'teacherDevelop/aiAnalysis/visionStandard/save': (p, body) => V.standardSave(body),
  'teacherDevelop/aiAnalysis/visionStandard/configPrompt': (p, body = {}) => {
    const s = V.STANDARDS.find((x) => x.id === String(body.id));
    if (s && s.compareFile && body.standardComparePrompt && body.itemComparePrompt && body.analysisReportPrompt) s.status = 3;
    return null;
  },
  'teacherDevelop/aiAnalysis/visionStandard/updateCompareContent': () => null,
  'teacherDevelop/aiAnalysis/visionStandard/delete': (p) => V.standardDelete(p.id),
  'teacherDevelop/aiAnalysis/visionStandard/goalOptions': (p) => V.standardGoalOptions(p),

  /* ---------- 成长愿景：教师 ---------- */
  'teacherDevelop/aiAnalysis/visionTeacherGoal/myList': () => V.vision.myList(),
  'teacherDevelop/aiAnalysis/visionTeacherGoal/goalOptions': () => V.vision.goalOptions(),
  'teacherDevelop/aiAnalysis/visionTeacherGoal/add': (p, body) => V.vision.add(body),
  'teacherDevelop/aiAnalysis/visionTeacherGoal/cancel': (p) => V.vision.cancel(p.id),
  'teacherDevelop/aiAnalysis/visionAnalysis/startAnalysis': (p) => V.vision.start(p.teacherGoalId),
  'teacherDevelop/aiAnalysis/visionAnalysis/getAnalysisResult': (p) => V.vision.result(String(p.analysisId)),
  'teacherDevelop/aiAnalysis/visionAnalysis/detail': (p) => V.vision.detail(String(p.analysisId)),
  'teacherDevelop/aiAnalysis/visionAnalysis/latest': (p) => V.vision.latest(String(p.teacherGoalId)),
  'teacherDevelop/aiAnalysis/visionAnalysis/gateList': (p) => V.vision.gateList(String(p.analysisId)),
  'teacherDevelop/aiAnalysis/visionAnalysis/itemList': (p) => V.vision.itemList(String(p.analysisId)),
  'teacherDevelop/aiAnalysis/visionAnalysis/analysisStructure': (p) => V.vision.structure(String(p.analysisId)),
  'teacherDevelop/aiAnalysis/visionAnalysis/confirmItem': () => null,
  'teacherDevelop/aiAnalysis/visionAnalysis/mockAnalysis': (p) => V.vision.mockStart(p),
  'teacherDevelop/aiAnalysis/visionAnalysis/getMockResult': (p) => V.vision.mockResult(String(p.mockId)),
  'teacherDevelop/aiAnalysis/visionReport/generate': (p) => V.vision.reportGenerate(p.teacherGoalId),
  'teacherDevelop/aiAnalysis/visionReport/latest': (p) => V.vision.reportLatest(String(p.teacherGoalId)),

  /* ---------- 提示词配置 ---------- */
  'teacherDevelop/aiAnalysis/promptConfig/list': (p) => C.PROMPT_CONFIGS.filter((c) => !p.promptType || String(c.promptType) === String(p.promptType)),
  'teacherDevelop/aiAnalysis/promptConfig/getByType': (p) => C.PROMPT_CONFIGS.find((c) => String(c.promptType) === String(p.promptType)) || null,
  'teacherDevelop/aiAnalysis/promptConfig/save': (p, body = {}) => {
    const c = C.PROMPT_CONFIGS.find((x) => String(x.promptType) === String(body.promptType));
    if (c) Object.assign(c, body); else C.PROMPT_CONFIGS.push({ ...body, id: String(Date.now()) });
    return null;
  },
  'teacherDevelop/aiAnalysis/promptConfig/delete': () => null,

  /* ---------- 公共 ---------- */
  'uc/sysUserTeacher/tenant/page': (p) => page(C.TEACHERS.filter((t) => like(t.name, p.name)), p, ['records', 'list']),
  'common/dict/tenant/city/listByConstantId': (p) => C.DICTS[p.constantId] || [],
  'common/dict/tenant/area/listByConstantId': (p) => C.DICTS[p.constantId] || [],
  'common/dict/tenant/unit/listByConstantId': (p) => C.DICTS[p.constantId] || [],
  'common/term/termYear/listByOrg': () => C.YEARS,

  // AI 生成（后台提示词工作台 / 提示词优化）：json 输出返回骨架，plain 输出返回文本
  'ai/generate': (p, body = {}) => ({
    text: '【优化后的提示词】\n你是南京市第十三中学教师发展平台的评审助手。请严格依据结构骨架逐条核对教师档案，只做事实比对，不出具评审结论……',
    output: V.vision.skeletonFor('2001')
  })
};
