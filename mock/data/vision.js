/**
 * 模拟数据 · 成长愿景（愿景分类 / 标准 / 我的愿景 / 分析流程 / 分析报告）
 *
 * 链路：myList[].id(teacherGoalId) → latest(teacherGoalId).id(analysisId) → analysisStructure(analysisId)
 * 注意：id 一律字符串（前端严格 === 比较）；analysisStatus / status 一律数字。
 * analysisStructure 中 judge 为字符串 pass / pending / fail；reportContent 是 JSON（不是 HTML）。
 */
import { TEACHER } from './teacher';

const now = () => {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
};
const file = (fileName, attachmentKey) => ({ fileName, attachmentKey });

/* ------------------------------ 愿景目标（后台：愿景分类管理） ------------------------------ */
// status：1 正常 / 2 标准待补；isEnable：1 启用 / 2 停用
const goal = (id, categoryCode, categoryName, goalName, sortNo, fieldKey, optionKey, optionValue, preGoalIds = '', extra = {}) => ({
  id, categoryCode, categoryName, goalName, sortNo, preGoalIds, preGoalNames: '', status: 1, isEnable: 1,
  indexName: 'teacher_base', indexLabel: '基本信息', fieldName: `teacher_base_${fieldKey}`, fieldCode: fieldKey,
  fieldLabel: fieldKey === 'zc' ? '专业技术职称' : '骨干教师称号', goalOptionKey: optionKey, goalOptionValue: optionValue, ...extra
});
export const GOALS = [
  goal('1001', 'zcps', '职称评审', '高级教师职称评审', 1, 'zc', '2', '高级教师'),
  goal('1004', 'zcps', '职称评审', '正高级教师职称评审', 2, 'zc', '1', '正高级教师', '1001'),
  goal('1006', 'ggjs', '骨干教师', '鼓楼区学科带头人', 1, 'gg', '3', '鼓楼区学科带头人'),
  goal('1002', 'ggjs', '骨干教师', '南京市优秀青年教师', 2, 'gg', '2', '南京市优秀青年教师'),
  goal('1005', 'ggjs', '骨干教师', '南京市学科带头人', 3, 'gg', '1', '南京市学科带头人', '1002,1006', { status: 2 })
];
function fillPreNames() {
  GOALS.forEach((g) => {
    g.preGoalNames = (g.preGoalIds || '').split(',').filter(Boolean)
      .map((id) => (GOALS.find((x) => x.id === id) || {}).goalName).filter(Boolean).join(' 或 ');
  });
}
fillPreNames();

export function goalList(params = {}) {
  const groups = [];
  GOALS.slice().sort((a, b) => a.sortNo - b.sortNo).forEach((g) => {
    if (params.categoryCode && g.categoryCode !== params.categoryCode) return;
    let grp = groups.find((x) => x.categoryCode === g.categoryCode);
    if (!grp) groups.push((grp = { categoryCode: g.categoryCode, categoryName: g.categoryName, goalCount: 0, goals: [] }));
    grp.goals.push(g);
    grp.goalCount = grp.goals.length;
  });
  return groups;
}
export function saveGoal(data) {
  if (data.id) {
    const g = GOALS.find((x) => x.id === String(data.id));
    if (g) Object.assign(g, data);
  } else {
    GOALS.push({ status: 1, isEnable: 1, sortNo: 99, preGoalIds: '', ...data, id: String(Date.now()) });
  }
  fillPreNames();
  return GOALS.find((x) => x.id === String(data.id)) || GOALS[GOALS.length - 1];
}
export function deleteGoal(id) {
  const i = GOALS.findIndex((x) => x.id === String(id));
  if (i > -1) GOALS.splice(i, 1);
  return null;
}

/* ------------------------------ 评分结构（与骨架同构） ------------------------------ */
const gate = (itemId, checkItem, requirement, teacherValue, judge, extra = {}) => ({
  itemId, standardItemId: itemId, checkItem, requirement,
  standardBasis: extra.standardBasis || `评审条件：${requirement}。`,
  teacherValue, judge, fixSuggestion: extra.fixSuggestion || '', archiveBasis: extra.archiveBasis || '', records: extra.records || []
});
const item = (itemId, itemName, fullScore, score, gapType, extra = {}) => ({
  itemId, standardItemId: itemId, itemName, fullScore, score,
  gap: score == null ? null : +(score - fullScore).toFixed(1), gapType, isSum: 2,
  scoreRule: extra.scoreRule || '', howToScore: extra.howToScore || '自动取数',
  standardText: extra.standardText || [{ itemKey: '基本条件', text: extra.scoreRule || '' }],
  standardOriginal: extra.standardOriginal || `<p>${extra.scoreRule || itemName}</p>`,
  plainRule: extra.plainRule || '', suggestion: extra.suggestion || '—',
  dataSource: extra.dataSource || 'auto', dataSourceFrom: extra.dataSourceFrom || '档案',
  teacherAction: extra.teacherAction || 'none', actionTip: extra.actionTip || '',
  records: extra.records || [], gapDetail: extra.gapDetail || {}
});
const sum = (itemId, name, entries) => {
  const full = entries.reduce((a, e) => a + e.fullScore, 0);
  const sc = entries.reduce((a, e) => a + (e.score || 0), 0);
  return { itemId, standardItemId: itemId, itemName: `${name}小计`, fullScore: full, score: sc, gap: sc - full, gapType: '', isSum: 1, dataSource: 'sum', records: [], gapDetail: {} };
};
function finalize(s) {
  const entries = s.scoreItems.flatMap((g) => g.entries).filter((e) => e.isSum !== 1);
  const gatesAll = s.gates.flatMap((g) => g.entries);
  s.gateTotal = gatesAll.length;
  s.scoreFull = entries.reduce((a, e) => a + e.fullScore, 0);
  s.scoreTotal = +entries.reduce((a, e) => a + (e.score || 0), 0).toFixed(1);
  s.sumStat = {
    conclusionLabel: ['', '已达成', '具备申报资格', '待确认', '暂不具备'][s.conclusion],
    gateStat: {
      ok: gatesAll.filter((g) => g.judge === 'pass').length,
      wait: gatesAll.filter((g) => g.judge === 'pending').length,
      no: gatesAll.filter((g) => g.judge === 'fail').length
    }
  };
  s.scoreItems.forEach((g) => { g.categorySub = String(g.entries.filter((e) => e.isSum !== 1).reduce((a, e) => a + e.fullScore, 0)); });
  return s;
}

// 高级教师职称评审（具备申报资格）
function structureSenior() {
  const teach = [
    item('s1', '公开课/示范课', 12, 9, 'num', {
      scoreRule: '区级每节 3 分，市级每节 4 分，最高 12 分', plainRule: '近 5 年在区里或市里上过的公开课、示范课，按级别计分。',
      suggestion: '再开设 1 节区级公开课即可满分', dataSourceFrom: '档案·公开课/评优课', teacherAction: 'fill', actionTip: '上传 2026 年新增公开课证明',
      records: [{ 课题: '《函数的单调性》', 级别: '区级', 时间: '2025-10-16' }, { 课题: '《三角函数的图像与性质》', 级别: '区级', 时间: '2023-11-08' }, { 课题: '《数列求和的方法》', 级别: '市级', 时间: '2024-04-20' }],
      gapDetail: { current: '区级 2 节 + 市级 1 节（折合 10 分，封顶前取 9 分口径）', required: '满分需 4 节区级或 3 节市级', gap: '差 1 节区级', deduction: '每少 1 节区级扣 3 分' },
      standardText: [{ itemKey: '基本条件', text: '任现职以来开设区级及以上公开课、示范课' }, { itemKey: '加分', text: '市级每节 4 分' }, { itemKey: '封顶', text: '本项最高 12 分' }],
      standardOriginal: '<p>任现职以来开设区级及以上公开课、示范课，<b>区级每节 3 分、市级每节 4 分</b>，本项最高 12 分。</p>'
    }),
    item('s2', '评优课获奖', 10, 8, 'level', {
      scoreRule: '市级一等奖 8 分，省级一等奖 10 分', plainRule: '优质课、评优课比赛获奖按最高级别计。',
      suggestion: '参加省级评优课可再得 2 分', dataSourceFrom: '档案·公开课/评优课',
      records: [{ 课题: '《数列求和的方法》', 级别: '市级', 等第: '一等奖', 时间: '2024-04-20' }],
      gapDetail: { current: '市级一等奖', required: '省级一等奖', gap: '级别不足' }
    }),
    item('s3', '教学质量考核', 10, 10, 'done', { scoreRule: '近 3 年教学质量考核优秀得 10 分', dataSource: 'school', dataSourceFrom: '教务处', howToScore: '学校提供' })
  ];
  const research = [
    item('s4', '课题研究', 20, 12, 'level', {
      scoreRule: '主持市级课题结题 12 分，省级 20 分', plainRule: '本人主持的课题按级别计分，参与者减半。',
      suggestion: '在研市级课题按期结题，或申报省级规划课题', dataSource: 'auto2', dataSourceFrom: '档案·课题研究',
      teacherAction: 'confirm', actionTip: '确认课题主持人身份',
      records: [{ 课题名称: '高中数学建模教学的实践研究', 级别: '市级', 角色: ['主持人'], 状态: { label: '在研' } }],
      gapDetail: JSON.stringify({ current: '市级在研 1 项（主持）', required: '省级结题', gap: '级别不足' })
    }),
    item('s5', '论文发表/获奖', 15, 9, 'quality', {
      scoreRule: '核心期刊每篇 6 分，省级获奖 4 分，市级获奖 3 分，最高 15 分', plainRule: '勾选 3 篇代表作计分。',
      suggestion: '补 1 篇省级以上期刊发表论文', dataSource: 'pick', dataSourceFrom: '档案·论文发表/获奖', teacherAction: 'pick', actionTip: '勾选代表作 3 篇',
      records: [{ 题目: '数学建模活动中学生核心素养的培养路径', 刊物: '《中学数学教学参考》', 时间: '2025-05' }, { 题目: '基于问题链的高三复习课设计', 奖项: '省二等奖', 时间: '2024-11' }]
    })
  ];
  const lead = [
    item('s6', '班主任工作', 10, 10, 'done', { scoreRule: '任现职以来担任班主任满 3 年得 10 分', dataSourceFrom: '档案·基本信息' }),
    item('s7', '指导青年教师', 8, 0, 'miss', {
      scoreRule: '指导青年教师并有考核记录，每人 4 分', suggestion: '与 1–2 名青年教师签订师徒协议并留存考核记录',
      dataSource: 'fill', teacherAction: 'fill', actionTip: '补录师徒结对材料', gapDetail: { current: '无记录', required: '至少 2 人', gap: '缺 2 人' }
    })
  ];
  return finalize({
    conclusion: 2,
    scoreExcludeNote: '不含答辩与人工评审 15 分',
    summary: `${TEACHER.name}老师（南京市第十三中学·高中数学·一级教师）任职年限、学历、师德考核均满足要求，继续教育学时待本人确认归类。材料分已过申报线，主要缺口在课题研究级别与指导青年教师，优先补录师徒结对材料可再增加 8 分。`,
    fixPath: ['补录与青年教师的师徒结对协议及考核记录', '确认 50 学时信息技术培训归类为专业科目', '在研市级课题按期结题，争取申报省级规划课题'],
    gates: [
      { group: '基本资格', entries: [
        gate('g1', '任职年限', '取得一级教师职称后任职满 5 年', '2021-09 取得一级教师，至 2026-07 任职满 5 年', 'pass', { archiveBasis: '档案·基本信息·专业技术职称', records: [{ 职称名称: '中学一级教师', 取得时间: '2021-09-01', 发证单位: '南京市人社局' }] }),
        gate('g2', '学历要求', '大学本科及以上学历', '硕士研究生', 'pass', { archiveBasis: '档案·基本信息·最高学历' }),
        gate('g3', '班主任经历', '任现职以来担任班主任满 3 年', '现任高二（5）班班主任，累计 5 年', 'pass')
      ] },
      { group: '师德与继续教育', entries: [
        gate('g4', '师德考核', '近 5 年年度考核均为合格及以上', '2021—2025 年度考核：优秀 2 次、合格 3 次', 'pass'),
        gate('g5', '继续教育学时', '任现职以来不少于 360 学时，其中专业科目不少于 120 学时', '总计 206 学时，专业科目 120 学时（另有 50 学时未归类）', 'pending', {
          fixSuggestion: '确认“信息技术应用能力提升工程 2.0”学时归类', archiveBasis: '档案·继续教育',
          records: [{ 培训项目: '信息技术应用能力提升工程 2.0', 学时: 50, 类别: '未归类' }]
        })
      ] }
    ],
    scoreItems: [
      { category: '教学与公开课类', entries: [...teach, sum('t-sum', '教学与公开课类', teach)] },
      { category: '教科研类', entries: [...research, sum('r-sum', '教科研类', research)] },
      { category: '育人与示范类', entries: [...lead, sum('l-sum', '育人与示范类', lead)] }
    ]
  });
}

// 南京市优秀青年教师（待确认）
function structureYoung() {
  const a = [
    item('y1', '教学竞赛获奖', 15, 12, 'level', { scoreRule: '市一等奖 12 分，省一等奖 15 分', suggestion: '参加省级基本功大赛', records: [{ 名称: '《数列求和的方法》', 级别: '市级', 等第: '一等奖' }] }),
    item('y2', '公开课', 10, 7, 'num', { scoreRule: '区级每节 2 分，市级每节 3 分，最高 10 分', suggestion: '再开 1 节市级公开课' })
  ];
  const b = [
    item('y3', '课题研究', 10, 6, 'window', { scoreRule: '主持市级课题 10 分（需结题）', suggestion: '课题结题后可再得 4 分', dataSource: 'auto2', teacherAction: 'confirm', actionTip: '结题后更新档案' }),
    item('y4', '论文', 10, 4, 'quality', { scoreRule: '市级获奖一等 4 分，省级发表 6 分', suggestion: '补一篇省级期刊论文', dataSource: 'pick', teacherAction: 'pick' })
  ];
  return finalize({
    conclusion: 3,
    scoreExcludeNote: '不含现场说课 30 分',
    summary: `${TEACHER.name}老师年龄、教龄、职称均符合市优青申报要求；区级骨干称号证书尚未上传，门槛待确认。材料分 29/45，课题结题与省级论文是主要提升点。`,
    fixPath: ['上传“鼓楼区优秀青年教师”称号证书', '推进市级课题结题'],
    gates: [
      { group: '申报资格', entries: [
        gate('h1', '年龄', '申报当年未满 40 周岁', '34 周岁', 'pass'),
        gate('h2', '教龄', '教龄满 5 年', '8 年', 'pass'),
        gate('h3', '职称', '一级及以上职称', '一级教师', 'pass'),
        gate('h4', '区级骨干称号', '已获区级优秀青年教师或以上称号', '档案已登记，证书未上传', 'pending', { fixSuggestion: '上传称号证书扫描件' })
      ] }
    ],
    scoreItems: [
      { category: '教学业绩', entries: [...a, sum('ya-sum', '教学业绩', a)] },
      { category: '教研成果', entries: [...b, sum('yb-sum', '教研成果', b)] }
    ]
  });
}

// 其它目标：通用结构
function structureGeneric(goalName) {
  const a = [
    item('x1', '教学业绩', 20, 14, 'num', { scoreRule: '按公开课与竞赛获奖级别计分', suggestion: '增加市级以上公开课' }),
    item('x2', '教研成果', 20, 11, 'level', { scoreRule: '课题、论文按级别计分', suggestion: '主持市级以上课题' }),
    item('x3', '示范引领', 10, 4, 'miss', { scoreRule: '讲座、带徒每项 2 分', suggestion: '承担区级讲座 1 次' })
  ];
  return finalize({
    conclusion: 3,
    scoreExcludeNote: '',
    summary: `${TEACHER.name}老师距「${goalName}」尚有差距，基础门槛部分满足，建议先补齐教研与示范类成果。`,
    fixPath: ['主持或参与一项市级课题', '承担一次区级以上专题讲座'],
    gates: [{ group: '基本资格', entries: [
      gate('k1', '职称要求', '具有一级及以上职称', '一级教师', 'pass'),
      gate('k2', '前置称号', '已获得前置骨干称号', '鼓楼区优秀青年教师', 'pending', { fixSuggestion: '确认前置称号是否满足' })
    ] }],
    scoreItems: [{ category: '综合业绩', entries: [...a, sum('x-sum', '综合业绩', a)] }]
  });
}

/* ------------------------------ 标准（后台：标准管理 / 教师端评估文件） ------------------------------ */
// status：1 待配置 / 2 标准待补 / 3 已配置
export const STANDARDS = [
  {
    id: '2001', goalId: '1001', standardName: '江苏省中小学高级教师职称评审条件（2026 版）', status: 3, isEnable: 1,
    compareFile: JSON.stringify([file('江苏省中小学高级教师职称评审条件（2026）.pdf', 'att_2001a')]),
    attachment: JSON.stringify([file('高级职称申报材料填报说明.docx', 'att_2001b'), file('任现职以来业绩一览表.xlsx', 'att_2001c')])
  },
  {
    id: '2002', goalId: '1002', standardName: '南京市优秀青年教师评选办法（2026）', status: 3, isEnable: 1,
    compareFile: JSON.stringify([file('南京市优秀青年教师评选办法.pdf', 'att_2002a')]), attachment: '[]'
  },
  {
    id: '2006', goalId: '1006', standardName: '鼓楼区学科带头人评选细则（2026）', status: 3, isEnable: 1,
    compareFile: JSON.stringify([file('鼓楼区学科带头人评选细则.pdf', 'att_2006a')]), attachment: '[]'
  },
  {
    id: '2004', goalId: '1004', standardName: '江苏省正高级教师评审条件', status: 1, isEnable: 1,
    compareFile: JSON.stringify([file('江苏省正高级教师评审条件.pdf', 'att_2004a')]), attachment: '[]'
  },
  { id: '2005', goalId: '1005', standardName: '南京市学科带头人评选办法', status: 2, isEnable: 1, compareFile: '', attachment: '' }
];
function withGoal(s) {
  const g = GOALS.find((x) => x.id === s.goalId) || {};
  return { ...s, goalName: g.goalName, categoryCode: g.categoryCode, categoryName: g.categoryName };
}
const STRUCTURE_BY_STANDARD = { 2001: structureSenior, 2002: structureYoung };
function structureFor(standardId) {
  const fn = STRUCTURE_BY_STANDARD[standardId];
  if (fn) return fn();
  const s = STANDARDS.find((x) => x.id === standardId);
  return structureGeneric(s ? withGoal(s).goalName : '目标');
}
function skeletonOf(structure) {
  const blank = JSON.parse(JSON.stringify(structure));
  ['conclusion', 'gateTotal', 'scoreTotal', 'scoreFull', 'summary', 'fixPath', 'sumStat'].forEach((k) => delete blank[k]);
  blank.gates.forEach((g) => g.entries.forEach((e) => Object.assign(e, { teacherValue: '', judge: '', fixSuggestion: '', archiveBasis: '', records: [] })));
  blank.scoreItems.forEach((g) => g.entries.forEach((e) => Object.assign(e, { score: null, gap: null, gapDetail: {}, records: [], suggestion: '' })));
  return blank;
}
const PROMPTS = {
  standardCompareFilePrompt: '请解析上传的评比文件，按「资格门槛 gates / 评分项 scoreItems」输出结构骨架 JSON……',
  standardComparePrompt: '请依据结构骨架逐条核对教师档案，判定每条资格门槛 pass / pending / fail……',
  itemComparePrompt: '请逐条计算评分项得分，给出 gapType 与补齐建议……',
  analysisReportPrompt: '请基于分析结果撰写面向教师本人的分析报告，语气客观，不出具评审结论……'
};
export function standardList(params = {}) {
  return STANDARDS.map(withGoal).filter((s) =>
    (!params.categoryCode || s.categoryCode === params.categoryCode) && (!params.goalId || s.goalId === String(params.goalId)));
}
export function standardDetail(id) {
  const s = STANDARDS.find((x) => x.id === String(id));
  if (!s) return null;
  const configured = s.status === 3;
  return {
    ...withGoal(s),
    standardCompareFilePrompt: PROMPTS.standardCompareFilePrompt,
    standardComparePrompt: configured ? PROMPTS.standardComparePrompt : '',
    itemComparePrompt: configured ? PROMPTS.itemComparePrompt : '',
    analysisReportPrompt: configured ? PROMPTS.analysisReportPrompt : '',
    standardCompareContent: s.compareFile ? JSON.stringify(skeletonOf(structureFor(s.id))) : ''
  };
}
export function standardSave(data) {
  if (data.id) {
    const s = STANDARDS.find((x) => x.id === String(data.id));
    if (s) Object.assign(s, data, { status: data.compareFile ? (s.status === 3 ? 3 : 1) : 2 });
  } else {
    STANDARDS.push({ isEnable: 1, attachment: '', ...data, id: String(Date.now()), status: data.compareFile ? 1 : 2 });
  }
  return null;
}
export function standardDelete(id) {
  const i = STANDARDS.findIndex((x) => x.id === String(id));
  if (i > -1) STANDARDS.splice(i, 1);
  return null;
}
export function standardGoalOptions(params = {}) {
  return GOALS.filter((g) => !params.categoryCode || g.categoryCode === params.categoryCode)
    .map((g) => ({ id: g.id, goalName: g.goalName, categoryCode: g.categoryCode, categoryName: g.categoryName }));
}

/* ------------------------------ 教师：我的愿景 + 分析 ------------------------------ */
// analysisStatus：1 待分析 / 2 分析中 / 3 已完成 / 4 失败
const MY_GOALS = [
  { id: '3001', standardId: '2001', pullTime: '2026-11-20 09:12:30', lastAnalysisTime: '2026-11-20 09:15:02', analysisStatus: 3 },
  { id: '3002', standardId: '2002', pullTime: '2026-11-18 14:00:00', lastAnalysisTime: '2026-11-18 14:03:10', analysisStatus: 3 }
];
const ANALYSES = {}; // analysisId → { record, structure }
const LATEST = {}; // teacherGoalId → analysisId
const RUNS = {}; // analysisId → { polls }
const REPORTS = {}; // teacherGoalId → report

function myGoalView(m) {
  const s = withGoal(STANDARDS.find((x) => x.id === m.standardId) || {});
  const g = GOALS.find((x) => x.id === s.goalId) || {};
  return {
    ...m, goalId: s.goalId, goalName: s.goalName, standardName: s.standardName,
    categoryCode: s.categoryCode, categoryName: s.categoryName, bindFieldName: g.fieldName || ''
  };
}
function createAnalysis(teacherGoalId, analysisId, time) {
  const m = myGoalView(MY_GOALS.find((x) => x.id === teacherGoalId));
  const structure = structureFor(m.standardId);
  const gatesAll = structure.gates.flatMap((g) => g.entries);
  ANALYSES[analysisId] = {
    structure,
    record: {
      id: analysisId, analysisId, teacherGoalId, goalId: m.goalId, standardId: m.standardId,
      goalName: m.goalName, standardName: m.standardName, pullTime: time, analyzeTime: time,
      gateTotal: structure.gateTotal, gateOkCount: structure.sumStat.gateStat.ok,
      gateWaitCount: structure.sumStat.gateStat.wait, gateNoCount: structure.sumStat.gateStat.no,
      scoreTotal: structure.scoreTotal, scoreFull: structure.scoreFull, conclusion: structure.conclusion,
      aiSummary: structure.summary, fixPath: JSON.stringify(structure.fixPath),
      stateFingerprint: `${structure.scoreTotal}|${gatesAll.length}`
    }
  };
  LATEST[teacherGoalId] = analysisId;
}
createAnalysis('3001', '4001', '2026-11-20 09:15:02');
createAnalysis('3002', '4002', '2026-11-18 14:03:10');

function buildReport(teacherGoalId) {
  const a = ANALYSES[LATEST[teacherGoalId]];
  if (!a) return null;
  const s = a.structure;
  const items = s.scoreItems.flatMap((g) => g.entries).filter((e) => e.isSum !== 1);
  const content = {
    goalName: a.record.goalName,
    teacherName: `${TEACHER.name}（高中数学 · 一级教师 · 南京市第十三中学）`,
    standardName: a.record.standardName,
    conclusion: s.conclusion, conclusionLabel: s.sumStat.conclusionLabel,
    scoreTotal: s.scoreTotal, scoreFull: s.scoreFull, scoreExcludeNote: s.scoreExcludeNote,
    itemDetails: items.map((e) => ({ itemName: e.itemName, fullScore: e.fullScore, score: e.score, validScore: e.score, dataSource: e.dataSource === 'school' ? '学校提供' : e.dataSource === 'pick' ? '本人勾选' : '自动采集档案数据' })),
    excludedItems: [{ itemName: '支教经历', score: 3, reason: '不适用本人' }],
    editedItems: [],
    gaps: items.filter((e) => e.score < e.fullScore).map((e) => ({ itemName: e.itemName, gap: +(e.score - e.fullScore).toFixed(1), suggestion: e.suggestion })),
    fixPath: s.fixPath,
    pullTime: a.record.pullTime
  };
  return { id: `rpt_${teacherGoalId}`, teacherGoalId, generateTime: now(), pullTime: a.record.pullTime, reportContent: JSON.stringify(content), expired: false };
}
REPORTS['3001'] = { ...buildReport('3001'), generateTime: '2026-11-20 09:20:11' };

export const vision = {
  myList: () => MY_GOALS.map(myGoalView),
  goalOptions: () => STANDARDS.filter((s) => s.status === 3 && s.isEnable === 1).map(withGoal),
  add(list = []) {
    const added = (Array.isArray(list) ? list : [list]).map((x, i) => {
      const exists = MY_GOALS.find((m) => m.standardId === String(x.standardId));
      if (exists) return exists;
      const m = { id: String(3100 + MY_GOALS.length + i), standardId: String(x.standardId), pullTime: '', lastAnalysisTime: '', analysisStatus: 1 };
      MY_GOALS.push(m);
      return m;
    });
    return added.map(myGoalView);
  },
  cancel(id) {
    const i = MY_GOALS.findIndex((m) => m.id === String(id));
    if (i > -1) MY_GOALS.splice(i, 1);
    return null;
  },
  start(teacherGoalId) {
    const m = MY_GOALS.find((x) => x.id === String(teacherGoalId));
    if (!m) throw new Error('愿景不存在');
    if (m.analysisStatus === 2) throw new Error('该愿景正在分析中');
    const analysisId = String(4100 + Object.keys(RUNS).length + Object.keys(ANALYSES).length);
    m.analysisStatus = 2;
    RUNS[analysisId] = { teacherGoalId: m.id, polls: 0 };
    return { analysisId };
  },
  result(analysisId) {
    const run = RUNS[analysisId];
    if (!run) return { analysisId, isFinished: true, status: 2, errorMsg: '', progress: 100, progressText: '分析完成' };
    run.polls += 1;
    const steps = [
      [15, '正在拉取档案数据…'],
      [40, '正在核对资格门槛…'],
      [70, '正在比对评分项（AI 逐条分析）…'],
      [90, '正在生成小结与补齐路径…']
    ];
    if (run.polls <= steps.length) {
      const [progress, progressText] = steps[run.polls - 1];
      return { analysisId, isFinished: false, status: 1, errorMsg: '', progress, progressText };
    }
    const m = MY_GOALS.find((x) => x.id === run.teacherGoalId);
    const t = now();
    if (m) Object.assign(m, { analysisStatus: 3, pullTime: t, lastAnalysisTime: t });
    createAnalysis(run.teacherGoalId, analysisId, t);
    delete RUNS[analysisId];
    return { analysisId, isFinished: true, status: 2, errorMsg: '', progress: 100, progressText: '分析完成' };
  },
  detail: (analysisId) => (ANALYSES[analysisId] || {}).record || null,
  latest: (teacherGoalId) => {
    const id = LATEST[teacherGoalId];
    return id ? ANALYSES[id].record : null;
  },
  structure(analysisId) {
    const a = ANALYSES[analysisId];
    if (!a) throw new Error('分析记录不存在！');
    return a.structure;
  },
  gateList(analysisId) {
    const a = ANALYSES[analysisId];
    if (!a) return [];
    const j = { pass: 1, pending: 2, fail: 3 };
    return a.structure.gates.flatMap((g) => g.entries.map((e) => ({ id: `${analysisId}_${e.itemId}`, groupName: g.group, itemName: e.checkItem, ...e, judge: j[e.judge] || 2 })));
  },
  itemList(analysisId) {
    const a = ANALYSES[analysisId];
    if (!a) return [];
    return a.structure.scoreItems.flatMap((g) => g.entries.map((e) => ({ id: `${analysisId}_${e.itemId}`, categoryName: g.category, categorySub: g.categorySub, teacherConfirm: '', ...e })));
  },
  reportGenerate(teacherGoalId) {
    const r = buildReport(String(teacherGoalId));
    if (!r) throw new Error('暂无成功的分析记录，请先完成分析');
    REPORTS[teacherGoalId] = r;
    return r;
  },
  reportLatest: (teacherGoalId) => REPORTS[teacherGoalId] || null,
  // 后台提示词工作台：模拟分析（不入库）
  mockStart(params = {}) {
    const mockId = `mk_${Date.now()}`;
    RUNS[mockId] = { mock: true, polls: 0, standardId: String(params.standardId || '2001'), analysisType: Number(params.analysisType) || 3 };
    return { mockId };
  },
  mockResult(mockId) {
    const run = RUNS[mockId];
    if (!run) return { mockId, isFinished: true, status: 3, errorMsg: '模拟任务不存在', progress: 0, progressText: '' };
    run.polls += 1;
    if (run.polls < 3) return { mockId, isFinished: false, status: 1, errorMsg: '', progress: run.polls * 40, progressText: '模拟分析中…' };
    const s = structureFor(run.standardId);
    const mockResult = run.analysisType === 1 ? { summary: s.summary, fixPath: s.fixPath, gates: s.gates }
      : run.analysisType === 2 ? { scoreExcludeNote: s.scoreExcludeNote, scoreItems: s.scoreItems } : s;
    return { mockId, isFinished: true, status: 2, errorMsg: '', progress: 100, progressText: '完成', mockResult };
  },
  skeletonFor: (standardId) => skeletonOf(structureFor(String(standardId)))
};
