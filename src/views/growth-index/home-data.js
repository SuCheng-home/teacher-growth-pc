/**
 * 成长首页 · 数据派生（纯函数）
 * 容器 index.vue 负责并行取数，这里只做「接口原始数据 → 区块展示数据」的换算，
 * 不发请求、不依赖组件实例，便于单测与复用。
 */
import { computedFieldValue } from '@/utils/archive';
import { peerPosition } from '@/utils/peer-benchmark';
import { parseFieldScopeOptions } from '@/constants/profile-index-bind';

/* ---------------- 时间 ---------------- */

/* 'yyyy-MM-dd HH:mm:ss' 在 Windows Safari 下解析为 NaN，统一换斜杠后解析 */
export function parseTime(s) {
  return s ? new Date(String(s).replace(/-/g, '/')).getTime() : NaN;
}

/* 'yyyy-MM-dd HH:mm:ss' → 'yyyy-MM-dd HH:mm' */
export function toMinute(s) {
  return s ? String(s).slice(0, 16) : '';
}

/* 'yyyy-MM-dd …' → 'MM-dd' */
export function toMonthDay(s) {
  const str = String(s || '');
  return str.length >= 10 ? str.slice(5, 10) : '—';
}

/* ---------------- 分数 ---------------- */

function numeric(value) {
  if (typeof value !== 'number' && (typeof value !== 'string' || !value.trim())) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/* ---------------- 档案 ---------------- */

/* 档案记录条数：原始档案对象中所有列表型指标（数组）的记录数之和 */
export function countArchiveRecords(teacher) {
  if (!teacher || typeof teacher !== 'object') return { total: 0, kinds: 0 };
  let total = 0;
  let kinds = 0;
  Object.keys(teacher).forEach((key) => {
    const v = teacher[key];
    if (Array.isArray(v) && v.length) {
      total += v.length;
      kinds += 1;
    }
  });
  return { total, kinds };
}

/* ---------------- 上报档案批次 ---------------- */

/* 进行中批次：当前时间处于填报区间内（含端点），多条命中取开始时间最新的一条 */
export function pickRunningBatch(rows, now = Date.now()) {
  const running = (rows || []).filter((t) => {
    const start = parseTime(t.teacherReportStartTime);
    const end = parseTime(t.teacherReportEndTime);
    return !isNaN(start) && !isNaN(end) && now >= start && now <= end;
  });
  running.sort((a, b) => parseTime(b.teacherReportStartTime) - parseTime(a.teacherReportStartTime));
  return running[0] || null;
}

/* ---------------- 修改记录 ---------------- */

/* 审批状态 → [文案, 样式类]：1 待审批 / 2 通过 / 3 退回 / 其余无需审批（与档案系统修改记录同口径） */
const APPROVAL_STATUS = { 1: ['待审批', 'run'], 2: ['通过', 'ok'], 3: ['退回', 'back'] };
const OP_TYPE_TEXT = { modify: '【修改】', add: '【新增】', delete: '【删除】' };

export function recordView(r) {
  const idx = r.index || {};
  const moduleName = idx.type === 'objectform'
    ? ((idx.field && idx.field.label) || idx.label || '—')
    : (idx.label || '—');
  let val = '';
  if (idx.type === 'arrayform') val = '一条记录';
  else if (idx.type === 'file') val = '附件';
  else if (idx.type === 'license') val = '图片';
  else if (r.afterValue && typeof r.afterValue === 'object') val = '一条记录';
  else if (r.afterValue != null) val = computedFieldValue(idx.field || {}, r.afterValue, '');
  const [statusText, statusCls] = APPROVAL_STATUS[Number(r.approvalStatus)] || ['无需审批', 'none'];
  return {
    key: r.code || r.id,
    moduleName,
    time: toMinute(r.createTime) || '—',
    value: ((OP_TYPE_TEXT[r.operationType] || '') + val) || '—',
    statusText,
    statusCls,
    reason: r.approvalDescribe || ''
  };
}

/* ---------------- 同辈对标 ---------------- */

function peerObject(value) {
  if (typeof value !== 'string') return value;
  try { return JSON.parse(value); } catch { return null; }
}

/* 最近一次对标的雷达与分组必须来自同一份记录。 */
export function parsePeerRecord(record) {
  if (!record) return null;
  const stat = peerObject(record.statData);
  if (!stat || !Array.isArray(stat.dimensions) || !stat.dimensions.length) return null;
  return {
    peerNum: Number(stat.peerNum || record.peerNum) || 0,
    totalRank: Number(stat.totalRank) || null,
    totalRatio: stat.totalRatio == null ? null : Number(stat.totalRatio),
    strong: stat.strongDimensions || [],
    weak: stat.weakDimensions || [],
    compareTime: toMinute(record.compareTime),
    query: peerObject(record.compareParam)?.queryCondition,
    dimensions: stat.dimensions.filter(Boolean).map(d => ({
      name: d.dimensionTitle || d.title, ratio: numeric(d.ratio)
    })).filter(d => d.name && d.ratio !== null && d.ratio >= 0 && d.ratio <= 100)
  };
}

/* 按本次对标记录中实际使用的条件还原可见的分组名称。 */
function peerScope(query, bindings) {
  if (!Array.isArray(query?.conditions) || !query.conditions.length || query.conditionType !== 'and') return '';
  const labels = [];
  for (const condition of query.conditions) {
    const bind = bindings.find(b => b?.indexFieldName && b.indexFieldName === condition?.fieldName);
    if (!bind) return '';
    if (Number(bind.isShow) === 2) continue;
    const label = bind.peerSearchLabel || bind.peerShowLabel;
    if (!label) return '';
    labels.push(label);
  }
  return [...new Set(labels)].join(' · ');
}

/* 雷达优先显示同辈组内分位，缺少对标数据时显示个人六维得分率。 */
export function radarSeries(peer, dimStat, bindings = []) {
  if (peer && peer.dimensions.length) {
    const groups = [
      { key: 'up', label: '高于同辈', names: [] },
      { key: 'flat', label: '基本持平', names: [] },
      { key: 'down', label: '低于同辈', names: [] }
    ];
    peer.dimensions.forEach(dim => {
      const position = peerPosition(dim.ratio);
      groups.find(group => group.key === position).names.push(dim.name);
    });
    return {
      mode: 'peer',
      groups: groups.filter(group => group.names.length),
      scope: peerScope(peer.query, bindings),
      median: true,
      dims: peer.dimensions.map((d) => ({ name: d.name, value: d.ratio }))
    };
  }
  const dims = (Array.isArray(dimStat?.dimensions) ? dimStat.dimensions : []).flatMap(d => {
    const score = numeric(d?.score);
    const full = numeric(d?.topScore);
    if (!d?.dimensionTitle || score === null || full === null || full <= 0 || score < 0 || score > full) return [];
    return [{ name: d.dimensionTitle, value: Math.round(score / full * 100) }];
  });
  if (dims.length) return { mode: 'score', median: false, dims };
  return null;
}

/* ---------------- 成长愿景 · 评估状态 ---------------- */

/* 已选愿景 analysisStatus：1 待分析 2 分析中 3 已完成 4 失败 */
export const ANALYSIS_STATUS = { WAIT: 1, RUNNING: 2, DONE: 3, FAILED: 4 };

/*
 * 单条愿景（目标 × 标准）的评估徽标，tone 与 jsfz 一致：pass 绿 / fail 红 / pending 琥珀 / done 灰
 * 优先级：未分析 → 分析中 / 失败 → 门槛不符合「差 N 项」→ 待确认「N 项待确认」→ 结论「可申报 / 已达成」
 * analysis：visionAnalysis/latest 汇总（gateFailCount / gatePendingCount / conclusion）
 */
export function visionBadge(record, analysis) {
  const st = Number(record && record.analysisStatus);
  if (st === ANALYSIS_STATUS.RUNNING) return { label: '分析中', tone: 'pending' };
  if (st === ANALYSIS_STATUS.FAILED) return { label: '分析失败', tone: 'fail' };
  if (st !== ANALYSIS_STATUS.DONE) return { label: '待分析', tone: 'done' };
  if (!analysis) return { label: '已完成分析', tone: 'done' };
  const fail = Number(analysis.gateNoCount ?? analysis.gateFailCount) || 0;
  const pending = Number(analysis.gateWaitCount ?? analysis.gatePendingCount) || 0;
  const conclusion = Number(analysis.conclusion);
  if (conclusion === 1) return { label: '已达成', tone: 'done' };
  if (fail > 0) return { label: `差 ${fail} 项`, tone: 'fail' };
  if (pending > 0) return { label: `${pending} 项待确认`, tone: 'pending' };
  if (conclusion === 2) return { label: '可申报', tone: 'pass' };
  if (conclusion === 4) return { label: '暂不具备', tone: 'fail' };
  return { label: '结论待确认', tone: 'pending' };
}

/* 快速评估列表：每条愿景记录一行（目标名 + 所依据标准 + 评估徽标） */
export function scenarioRows(records, analysesById) {
  return (records || []).map((r) => ({
    id: r.id,
    goalName: r.goalName || r.standardName || '未命名愿景',
    standardName: r.standardName || '',
    categoryName: r.categoryName || '',
    categoryCode: r.categoryCode || '',
    badge: visionBadge(r, (analysesById || {})[r.id])
  }));
}

/* 门槛判定归一：兼容字符串（pass/pending/fail）与数字枚举（1 符合 / 2 待确认 / 3 不符合） */
export function judgeKey(v) {
  const byEnum = { 1: 'pass', 2: 'pending', 3: 'fail' };
  const s = v == null ? '' : String(v);
  if (byEnum[s]) return byEnum[s];
  return s === 'pass' || s === 'pending' || s === 'fail' ? s : 'pending';
}

/*
 * 快速评估卡：每条已选愿景一张卡（目标 + 标准 + 评估徽标 + 门槛逐条比对）。
 * 门槛行取该愿景最近一次分析的门槛列表（gateList），左侧为条件、右侧为本人档案情况；
 * 只做展示，不提供补录入口，详情统一跳「成长愿景」。
 * gatesById: { [teacherGoalId]: AiVisionAnalysisGate[] }
 */
export function buildEvalCards(records, analysesById, gatesById, limit = 6) {
  return (records || []).map((r) => {
    const analysis = (analysesById || {})[r.id];
    const gates = (gatesById || {})[r.id] || [];
    const rows = gates
      .filter((g) => g && (g.checkItem || g.itemName))
      .map((g, i) => ({
        key: String(g.standardItemId || g.id || i),
        text: g.checkItem || g.itemName || '—',
        value: g.teacherValue || g.requirement || '',
        judge: judgeKey(g.judge)
      }));
    return {
      id: r.id,
      goalName: r.goalName || r.standardName || '未命名愿景',
      standardName: r.standardName || '',
      categoryName: r.categoryName || '',
      badge: visionBadge(r, analysis),
      rows: rows.slice(0, limit),
      more: Math.max(0, rows.length - limit),
      analyzed: Number(r.analysisStatus) === ANALYSIS_STATUS.DONE
    };
  });
}

/* 愿景计数：目标数 + 已完成分析的标准条数 */
export function visionSummary(records) {
  const list = records || [];
  const goals = new Set(list.map((r) => String(r.goalId != null ? r.goalId : r.id)));
  return {
    goals: goals.size,
    total: list.length,
    done: list.filter((r) => Number(r.analysisStatus) === ANALYSIS_STATUS.DONE).length
  };
}

/* ---------------- 成长愿景 ---------------- */

/* 愿景分类图标：按分类名关键字匹配，未命中用通用图标 */
export function categoryIcon(name) {
  const n = String(name || '');
  if (/职称/.test(n)) return 'graduation-cap';
  if (/岗位/.test(n)) return 'layers';
  if (/骨干|称号|荣誉/.test(n)) return 'award';
  return 'target';
}

export const LADDER_AXES = [
  { key: 'title', name: '职称', icon: 'el-icon-medal', match: /职称/, bindType: 2 },
  { key: 'post', name: '岗位', icon: 'el-icon-suitcase', match: /岗位/, bindType: 3 },
  { key: 'backbone', name: '骨干称号', icon: 'el-icon-trophy', match: /骨干|称号/, bindType: 1 }
];

/* 当前阶段优先取 currentGoals，缺失时读取绑定档案字段；目标按我的愿景 goalId 对应到目标字典。 */
export function buildLadder(goalDict, visionRecords, analysesById, archiveData, fieldList, bindList, currentGoals = []) {
  const byId = new Map((goalDict || []).map(goal => [String(goal.id), goal]));
  return LADDER_AXES.flatMap(axis => {
    const currentGoal = (currentGoals || []).find(goal => axis.match.test(goal?.categoryName || ''));
    const bind = (bindList || []).find(b => Number(b.bindType) === axis.bindType && Number(b.isEnable) !== 2);
    const selected = (visionRecords || []).filter(record => {
      const goal = byId.get(String(record.goalId));
      return axis.match.test(goal?.categoryName || record.categoryName || '');
    });
    return (selected.length ? selected : [null]).flatMap(record => {
      const goal = record && byId.get(String(record.goalId));
      const fieldName = goal?.fieldName || record?.bindFieldName || bind?.indexFieldName;
      const field = (fieldList || []).find(f => f.name === fieldName);
      const options = field?.options?.length ? field.options
        : bind && fieldName === bind.indexFieldName ? parseFieldScopeOptions(bind.fieldScopeOptions) : [];
      const optionLabel = key => key != null && key !== ''
        ? options.find(option => String(option.key) === String(key))?.value : '';
      const raw = archiveData?.[fieldName];
      const archiveCurrentText = (Array.isArray(raw) ? raw : [raw]).map(optionLabel).filter(Boolean).join('、');
      const currentText = currentGoal?.goalName || archiveCurrentText;
      const targetText = goal?.goalOptionValue || optionLabel(goal?.goalOptionKey) || record?.goalName;
      if (!currentText && !targetText) return [];
      return [{
        key: record ? axis.key + '-' + record.id : axis.key, name: axis.name, icon: axis.icon,
        currentText, targetText, tg: record?.id,
        badge: record ? visionBadge(record, analysesById?.[record.id]) : null
      }];
    });
  });
}

/* ---------------- AI 建议条 ---------------- */

/* 最近一次愿景分析以 JSON 字符串或数组返回补齐路径。 */
function fixPathTexts(value) {
  if (typeof value === 'string') {
    try { value = JSON.parse(value); } catch { return []; }
  }
  if (!Array.isArray(value)) return [];
  return value
    .map(item => typeof item === 'string' ? item : item?.text || item?.content)
    .filter(text => typeof text === 'string' && text.trim() && text.trim() !== '—');
}

export function buildSuggestions(analyses, limit = 8) {
  const queues = (analyses || [])
    .map((a) => ({ goalName: a.goalName, teacherGoalId: a.teacherGoalId, texts: fixPathTexts(a.fixPath) }))
    .filter((q) => q.texts.length);
  const out = [];
  let round = 0;
  while (out.length < limit && queues.some((q) => q.texts.length > round)) {
    queues.forEach((q) => {
      if (out.length < limit && q.texts[round]) {
        out.push({ key: `${q.teacherGoalId}-${round}`, text: q.texts[round], source: q.goalName, to: { path: '/growth/vision', query: { tg: q.teacherGoalId } } });
      }
    });
    round += 1;
  }
  return out;
}

/* ---------------- 大事件 ---------------- */

/* 大事件接口 status → [文案, 样式类]：1 已结束 / 2 进行中 / 3 未开始 */
export const EVENT_STATUS = { 1: ['已结束', 'done'], 2: ['进行中', 'doing'], 3: ['未开始', 'todo'] };

/* 首页排序：进行中（先截止的在前）→ 未开始（近到远）→ 已结束（最近结束的在前） */
export function sortEventsForHome(list) {
  const byStatus = (st) => (list || []).filter((e) => Number(e.status) === st);
  const asc = (k) => (a, b) => parseTime(a[k]) - parseTime(b[k]);
  const desc = (k) => (a, b) => parseTime(b[k]) - parseTime(a[k]);
  return [
    ...byStatus(2).sort(asc('eventEndTime')),
    ...byStatus(3).sort(asc('eventStartTime')),
    ...byStatus(1).sort(desc('eventEndTime'))
  ].map((e) => {
    const [stText, stCls] = EVENT_STATUS[Number(e.status)] || EVENT_STATUS[3];
    return {
      id: e.id,
      title: e.title || '—',
      // 进行中显示截止日（更有行动意义），未开始显示开始日，已结束显示结束日
      date: Number(e.status) === 2 ? '至 ' + toMonthDay(e.eventEndTime || e.eventStartTime)
        : toMonthDay(Number(e.status) === 1 ? (e.eventEndTime || e.eventStartTime) : e.eventStartTime),
      category: e.categoryName || '',
      stText,
      stCls,
      // 通知模块合并排序用：与展示日期同口径（进行中按截止、未开始按开始、已结束按结束）
      ts: parseTime(Number(e.status) === 3 ? (e.eventStartTime || e.eventEndTime) : (e.eventEndTime || e.eventStartTime))
    };
  });
}

/* ---------------- 通知（修改记录 + 教师发展大事件） ---------------- */

/*
 * 通知模块：把「我的修改记录」与「教师发展大事件」合并成一条时间线。
 * - 大事件：进行中 / 未开始在前（仍有行动意义），按 sortEventsForHome 顺序；传 liveLimit 时最多取这么多条，
 *   避免「全部」页签被大事件占满、修改记录挤不进来（其余在「大事件」页签里看）
 * - 其余（修改记录 + 已结束大事件）按时间倒序
 * records：teacherArchiveRecordPage 原始行；events：sortEventsForHome() 结果
 */
export function buildNotices(records, events, liveLimit = Infinity) {
  const recordItems = (records || []).map((r) => {
    const v = recordView(r);
    return {
      key: 'r-' + v.key,
      kind: 'record',
      kindText: '修改记录',
      title: v.moduleName,
      desc: v.value,
      statusText: v.statusText,
      statusCls: v.statusCls,
      reason: v.reason,
      date: toMonthDay(r.createTime) || '—',
      ts: parseTime(r.createTime) || 0
    };
  });
  const eventItems = (events || []).map((e) => ({
    key: 'e-' + e.id,
    kind: 'event',
    kindText: '大事件',
    id: e.id,
    title: e.title,
    desc: e.category,
    statusText: e.stText,
    statusCls: e.stCls,
    reason: '',
    date: e.date,
    ts: e.ts || 0
  }));
  const live = eventItems.filter((e) => e.statusCls !== 'done').slice(0, liveLimit);
  const rest = recordItems.concat(eventItems.filter((e) => e.statusCls === 'done')).sort((a, b) => b.ts - a.ts);
  return live.concat(rest);
}
