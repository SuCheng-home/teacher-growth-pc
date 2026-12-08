/**
 * 模拟数据 · 我的画像 / 同辈对标 / 队伍分析 / 画像与同辈相关后台设置
 *
 * 一致性要求（前端按 dimensionTitle 匹配，教师端雷达最多 6 维、顺序固定）：
 *   getDimensionStat / getPeerCompareDataForTh / teacherList[].dimensionDataList / peerCompareDimension/list
 *   四处的 6 个维度 id 与标题必须完全一致。
 */
import { ARCHIVE, OPTIONS, TEACHER } from './teacher';
import { TEACHERS } from './common';

export const DIMENSIONS = [
  { id: '1001', title: '教学实践' },
  { id: '1002', title: '教研科研' },
  { id: '1003', title: '德育工作' },
  { id: '1004', title: '示范引领' },
  { id: '1005', title: '管理履职' },
  { id: '1006', title: '专业研修' }
];

// 本人六维得分（满分 100）
const MY_SCORES = [88, 64, 85, 58, 72, 70];

export const DIMENSION_STAT = {
  totalScore: MY_SCORES.reduce((a, b) => a + b, 0),
  totalTopScore: 600,
  dimensions: DIMENSIONS.map((d, i) => ({ dimensionId: d.id, dimensionTitle: d.title, score: MY_SCORES[i], topScore: 100 })),
  scoreType: { levelNo: 2, typeName: '教学见长型', minScore: 70, maxScore: 85, color: '#1d6ae5' }
};

/* ------------------------------ 画像报告文案 ------------------------------ */
export const PROFILE_SHOW_SET = {
  id: '9101', unitCode: 'njsz13', unitName: '南京市第十三中学', tenantId: 'mock',
  reportTitle: '教师发展画像报告',
  reportEyebrow: 'TEACHER DEVELOPMENT PORTRAIT REPORT',
  reportHeader: 'AI 生成解读 · 不构成评审结论',
  disclaimer: '<b>免责声明</b>：本报告由系统按既定计分口径与档案数据自动生成，AI 仅参与文字表述，不裁决资格、不修改分值、不出具评审结论。最终以档案原文及学校、区正式评审结论为准。'
};

/* ------------------------------ 画像指标绑定 ------------------------------ */
// bindType：1 骨干 2 职称 3 岗位 4 学科 5 教龄 6 任职任教 7 班主任 8 指导学生获奖 9 竞赛/获奖 10 政治面貌
// moduleCode：1 基础信息 2 基础数据 3 能力业绩 4 辐射引领 5 发展阶段；compareMethod：1 计数 2 最大 3 去重计数 4 直接取值
const scope = (key) => JSON.stringify(OPTIONS[key]);
const bind = (id, bindType, moduleCode, slotCode, showLabel, idx, fieldKey, extra = {}) => ({
  id, bindType, moduleCode, slotCode, showLabel,
  indexName: `teacher_${idx}`, indexCode: idx, indexType: extra.indexType || 'objectform',
  indexFieldName: `teacher_${idx}_${fieldKey}`, indexFieldCode: fieldKey,
  compareMethod: 4, compareFieldName: '', timeFieldName: '',
  fieldScopeOptions: '', specialOptionKeys: '', unitLabel: '', statConfig: '',
  sortNo: Number(id) % 100, isEnable: 1, ...extra
});
export const PROFILE_INDEX_BINDS = [
  bind('601', 1, 1, 'backbone', '骨干称号', 'base', 'gg', { fieldScopeOptions: scope('gg'), specialOptionKeys: '0' }),
  bind('602', 2, 1, 'title', '职称', 'base', 'zc', { fieldScopeOptions: scope('zc') }),
  bind('603', 3, 1, 'post', '岗位', 'base', 'gw', { fieldScopeOptions: scope('gw') }),
  bind('604', 4, 1, 'subject', '任教学科', 'base', 'xk', { fieldScopeOptions: scope('xk') }),
  bind('605', 5, 2, 'teachAge', '教龄', 'base', 'jl', { unitLabel: '年' }),
  bind('606', 6, 2, 'stage', '任教学段', 'base', 'xd', { fieldScopeOptions: scope('xd') }),
  bind('607', 7, 2, 'headTeacher', '班主任', 'base', 'bzr', { fieldScopeOptions: scope('sf') }),
  bind('608', 9, 3, 'honorCount', '荣誉获奖', 'zhry', 'mc', { indexType: 'arrayform', compareMethod: 1, timeFieldName: 'teacher_zhry_sj', unitLabel: '项' }),
  bind('609', 9, 3, 'lessonCount', '公开课', 'gkk', 'mc', { indexType: 'arrayform', compareMethod: 1, timeFieldName: 'teacher_gkk_sj', unitLabel: '节' }),
  bind('610', 9, 4, 'topHonor', '最高荣誉级别', 'zhry', 'jb', { indexType: 'arrayform', compareMethod: 2, fieldScopeOptions: scope('jb') }),
  bind('611', 10, 1, 'political', '政治面貌', 'base', 'zzmm', { fieldScopeOptions: scope('zzmm'), isEnable: 2 })
];

export const PROFILE = {
  teacherData: { teacher: ARCHIVE },
  bindList: PROFILE_INDEX_BINDS.filter((b) => b.isEnable === 1)
};

/* ------------------------------ 分数段类型 ------------------------------ */
export const SCORE_TYPES = [
  { id: '701', levelNo: 1, typeName: '引领示范型', minScore: 85, maxScore: null, typeDesc: '综合指数领先，可承担示范辐射任务', color: '#0f3f9e', isEnable: 1 },
  { id: '702', levelNo: 2, typeName: '教学见长型', minScore: 70, maxScore: 85, typeDesc: '教学实践突出，教研短板待补', color: '#1d6ae5', isEnable: 1 },
  { id: '703', levelNo: 3, typeName: '稳步成长型', minScore: 55, maxScore: 70, typeDesc: '各维度均衡发展中', color: '#3b8bff', isEnable: 1 },
  { id: '704', levelNo: 4, typeName: '起步积累型', minScore: 0, maxScore: 55, typeDesc: '处于专业成长起步阶段', color: '#f59e0b', isEnable: 1 }
];
export function matchScoreType(score) {
  const s = Number(score) || 0;
  return SCORE_TYPES.find((t) => s >= t.minScore && (t.maxScore == null || s < t.maxScore)) || null;
}

/* ------------------------------ 同辈对标：字段绑定 ------------------------------ */
// isShow：1 显示 / 2 隐藏条件；useScope：0 通用 / 1 仅教师 / 2 仅管理员；isDefaultUse：1 默认勾选 / 2 否
// isComprehensive：1 开启综合分析；comprehensiveType：1 占比 / 2 平均 / 3 最大
const peer = (id, key, label, type, extra = {}) => ({
  id, indexType: 'objectform', indexName: 'teacher_base', indexCode: 'base', indexLabel: '基本信息',
  indexFieldName: `teacher_base_${key}`, indexFieldCode: key, indexFieldLabel: label, indexFieldType: type,
  peerShowLabel: '', peerSearchLabel: '', isShow: 1, useScope: 0, isDefaultUse: 2,
  criteriaType: '=', defaultVal: '', optionRange: OPTIONS[key] ? JSON.stringify(OPTIONS[key]) : '',
  isComprehensive: 0, comprehensiveName: '', comprehensiveType: 1, comprehensiveCondition: '',
  icon: '', sortNo: Number(id) - 500, beginVal: 0, stepVal: 5, ...extra
});
export const PEER_BINDS = [
  peer('501', 'xk', '任教学科', 'select', { peerShowLabel: '同学科', peerSearchLabel: '同学科', isDefaultUse: 1 }),
  peer('502', 'jl', '教龄', 'number', { peerShowLabel: '同教龄段', peerSearchLabel: '同教龄段', isDefaultUse: 1, beginVal: 0, stepVal: 5, optionRange: '' }),
  peer('503', 'zc', '专业技术职称', 'select', { peerShowLabel: '同职称', peerSearchLabel: '同职称', isComprehensive: 1, comprehensiveName: '高级及以上职称占比', comprehensiveType: 1, comprehensiveCondition: '1,2' }),
  peer('504', 'gw', '专业技术岗位', 'select', { peerShowLabel: '同岗位等级', peerSearchLabel: '同岗位' }),
  peer('505', 'xd', '任教学段', 'select', { isShow: 2, criteriaType: '=', defaultVal: '3' }),
  peer('506', 'gg', '骨干教师称号', 'select', { peerShowLabel: '骨干称号', peerSearchLabel: '骨干称号', useScope: 2, isComprehensive: 1, comprehensiveName: '区级以上骨干占比', comprehensiveType: 1, comprehensiveCondition: '1,2,3,4' }),
  peer('507', 'bzr', '是否班主任', 'radioGroup', { peerShowLabel: '班主任', peerSearchLabel: '班主任', useScope: 2, isComprehensive: 1, comprehensiveName: '班主任占比', comprehensiveType: 1, comprehensiveCondition: '1' })
];
export function peerBindList(params = {}) {
  let list = PEER_BINDS.slice();
  const s = Number(params.useScope);
  if (s === 1 || s === 2) list = list.filter((b) => b.useScope === 0 || b.useScope === s);
  if (Number(params.onlyShow) === 1) list = list.filter((b) => b.isShow === 1);
  return list.sort((a, b) => a.sortNo - b.sortNo);
}

/* ------------------------------ 同辈对标：教师个人 ------------------------------ */
// 按勾选条件数决定组规模：条件越多组越小（演示用）
const GROUP_SIZE = [86, 42, 18, 9, 4];
// 各维度在组内的“超过 X%”分位（ratio 0–100），与组规模微调
const BASE_RATIO = [88.9, 44.4, 83.3, 38.9, 66.7, 55.6];
const TOP_PEOPLE = [
  ['李文涛', '江苏省高中数学基本功大赛一等奖'],
  ['王思远', '江苏省规划课题主持人'],
  ['陈丽华', '南京市优秀班主任'],
  ['李文涛', '南京市学科带头人'],
  ['赵建国', '年级组长（三年）'],
  ['王思远', '江苏省骨干教师高级研修优秀学员']
];

export function buildPeerStat(conditionCount = 1) {
  const peerNum = GROUP_SIZE[Math.min(conditionCount, GROUP_SIZE.length - 1)];
  const dims = DIMENSIONS.map((d, i) => {
    const ratio = Math.max(0, Math.min(100, +(BASE_RATIO[i] + (conditionCount - 1) * (i % 2 ? -3 : 2)).toFixed(1)));
    const rankNo = Math.max(1, Math.round((1 - ratio / 100) * (peerNum - 1)) + 1);
    return {
      dimensionId: d.id, dimensionTitle: d.title, score: MY_SCORES[i],
      avgScore: +(MY_SCORES[i] - (ratio - 50) / 6).toFixed(1),
      rankNo, ratio, topScore: Math.min(100, MY_SCORES[i] + 6 + i * 2),
      topUserName: TOP_PEOPLE[i][0], topAwardName: TOP_PEOPLE[i][1]
    };
  });
  const totalRatio = +(dims.reduce((a, b) => a + b.ratio, 0) / dims.length).toFixed(1);
  const sorted = dims.slice().sort((a, b) => b.ratio - a.ratio);
  return {
    peerNum,
    statData: {
      taskId: `77${conditionCount}1`, peerNum,
      totalScore: DIMENSION_STAT.totalScore,
      totalRank: Math.max(1, Math.round((1 - totalRatio / 100) * (peerNum - 1)) + 1),
      totalRatio,
      dimensions: dims,
      strongDimensions: sorted.slice(0, 2).map((d) => d.dimensionTitle),
      weakDimensions: sorted.slice(-2).reverse().map((d) => d.dimensionTitle)
    }
  };
}

export function peerLatestRecord() {
  const stat = buildPeerStat(2);
  return {
    id: '8801', peerNum: stat.peerNum, compareTime: '2026-11-20 09:12:33',
    compareParam: JSON.stringify({
      queryCondition: {
        conditionType: 'and', queryType: 'condition',
        conditions: [
          { criteriaType: 'eq', queryType: 'criteria', indexName: 'teacher_base', indexType: 'objectform', fieldType: 'select', fieldName: 'teacher_base_xk', fieldLabel: '任教学科', value: 'sx' },
          { criteriaType: 'eq', queryType: 'criteria', indexName: 'teacher_base', indexType: 'objectform', fieldType: 'number', fieldName: 'teacher_base_jl', fieldLabel: '教龄', value: '5~10' }
        ]
      }
    }),
    statData: JSON.stringify(stat.statData)
  };
}

/* ------------------------------ 队伍分析（校管理员） ------------------------------ */
const pick = (arr, i) => arr[i % arr.length];
const TEAM = [{ id: 'u1000', name: TEACHER.name }].concat(TEACHERS.slice(1, 42).map((t) => ({ id: t.id, name: t.name })));

export function buildSchoolStat() {
  const teacherList = TEAM.map((t, i) => {
    const teacher = {
      teacher_base_xk: pick(['sx', 'yw', 'yy', 'wl', 'hx', 'sw', 'ls', 'dl'], i),
      teacher_base_jl: 2 + ((i * 7) % 26),
      teacher_base_zc: pick(['3', '2', '3', '4', '2', '3', '1', '4'], i),
      teacher_base_gw: pick(['10', '8', '9', '11', '7', '10'], i),
      teacher_base_gg: pick(['0', '4', '0', '3', '0', '2', '0', '1', '0'], i),
      teacher_base_bzr: pick(['1', '2', '2'], i),
      teacher_base_xd: '3'
    };
    if (i === 0) Object.assign(teacher, { teacher_base_xk: 'sx', teacher_base_jl: 8, teacher_base_zc: '3', teacher_base_gw: '10', teacher_base_gg: '4', teacher_base_bzr: '1' });
    const dimensionDataList = DIMENSIONS.map((d, k) => ({
      dimensionId: d.id, dimensionTitle: d.title,
      score: i === 0 ? MY_SCORES[k] : 40 + ((i * 13 + k * 17) % 58)
    }));
    return { userName: t.name, teacher, dimensionDataList };
  });
  // 维度内排名与分位
  DIMENSIONS.forEach((d, k) => {
    const sorted = teacherList.slice().sort((a, b) => b.dimensionDataList[k].score - a.dimensionDataList[k].score);
    sorted.forEach((t, r) => {
      t.dimensionDataList[k].rankNo = r + 1;
      t.dimensionDataList[k].ratio = +(((teacherList.length - 1 - r) / (teacherList.length - 1)) * 100).toFixed(1);
    });
  });
  const n = teacherList.length;
  const cnt = (fn) => teacherList.filter(fn).length;
  const pct = (x) => +((x / n) * 100).toFixed(1);
  const seg = (label, fn) => { const num = cnt(fn); return { label, num, pct: pct(num) }; };
  const highTitle = cnt((t) => ['1', '2'].includes(t.teacher.teacher_base_zc));
  const backbone = cnt((t) => t.teacher.teacher_base_gg !== '0');
  const head = cnt((t) => t.teacher.teacher_base_bzr === '1');
  return {
    peerNum: n,
    schoolTeacherNum: 186,
    statData: {
      taskId: '7702',
      summary: [
        { name: '高级及以上职称占比', icon: '', comprehensiveType: 1, value: pct(highTitle), matchNum: highTitle, totalNum: n },
        { name: '区级以上骨干占比', icon: '', comprehensiveType: 1, value: pct(backbone), matchNum: backbone, totalNum: n },
        { name: '班主任占比', icon: '', comprehensiveType: 1, value: pct(head), matchNum: head, totalNum: n },
        { name: '平均教龄', icon: '', comprehensiveType: 2, value: +(teacherList.reduce((a, t) => a + t.teacher.teacher_base_jl, 0) / n).toFixed(1), validNum: n },
        { name: '最长教龄', icon: '', comprehensiveType: 3, value: Math.max(...teacherList.map((t) => t.teacher.teacher_base_jl)), validNum: n }
      ],
      structure: [
        {
          name: '教龄分布', icon: '', totalNum: n, segType: 1,
          items: [
            seg('0-4', (t) => t.teacher.teacher_base_jl < 5),
            seg('5-9', (t) => t.teacher.teacher_base_jl >= 5 && t.teacher.teacher_base_jl < 10),
            seg('10-14', (t) => t.teacher.teacher_base_jl >= 10 && t.teacher.teacher_base_jl < 15),
            seg('15-19', (t) => t.teacher.teacher_base_jl >= 15 && t.teacher.teacher_base_jl < 20),
            seg('20 以上', (t) => t.teacher.teacher_base_jl >= 20)
          ]
        },
        {
          name: '职称分布', icon: '', totalNum: n, segType: 2,
          items: OPTIONS.zc.map((o) => seg(o.value, (t) => t.teacher.teacher_base_zc === o.key)).filter((x) => x.num)
        },
        {
          name: '学科分布', icon: '', totalNum: n, segType: 2,
          items: OPTIONS.xk.map((o) => seg(o.value, (t) => t.teacher.teacher_base_xk === o.key)).filter((x) => x.num)
        }
      ],
      teacherList
    }
  };
}

export function schoolLatestRecord() {
  const s = buildSchoolStat();
  return {
    id: '8802', peerNum: s.peerNum, schoolTeacherNum: s.schoolTeacherNum, compareTime: '2026-11-19 16:40:00',
    compareParam: JSON.stringify({ queryCondition: { conditionType: 'and', queryType: 'condition', conditions: [] } }),
    statData: JSON.stringify(s.statData)
  };
}

/* ------------------------------ 维度分析设置（后台） ------------------------------ */
// hasHighestJx / isRank / hasScoreDj：1 否 / 2 是；rankType：1 按数量 / 2 按分数
const scoreCode = (idx, pairs) => JSON.stringify(pairs.map(([k, key, val]) => ({ fieldCode: `teacher_${idx}_${k}`, fieldName: `teacher_${idx}_${k}`, optionKey: key, optionValue: val })));
const OPTION_DEFS = {
  1001: [['公开课/评优课', 'gkk'], ['教学基本功', 'zhry']],
  1002: [['课题研究', 'ktyj'], ['论文发表/获奖', 'lw']],
  1003: [['班主任荣誉', 'zhry']],
  1004: [['骨干称号与示范', 'zhry'], ['示范课', 'gkk']],
  1005: [['综合荣誉', 'zhry']],
  1006: [['继续教育', 'jxjy']]
};
export const PEER_DIM_OPTIONS = [];
let optSeq = 2001;
DIMENSIONS.forEach((d) => {
  OPTION_DEFS[d.id].forEach(([optionName, idx], k) => {
    const id = String(optSeq++);
    PEER_DIM_OPTIONS.push({
      id, dimensionId: d.id, optionName, indexName: `teacher_${idx}`,
      filterFieldCode: `teacher_${idx}_sj`, filterFieldName: `teacher_${idx}_sj`, filterRecentYear: 3,
      hasScoreDj: 2, scoreFieldNames: `teacher_${idx}_jb`,
      hasHighestJx: 2, highestFieldCode: `teacher_${idx}_mc`, highestFieldName: `teacher_${idx}_mc`, highestFieldLabel: '名称',
      sortNo: (k + 1) * 10,
      scoreList: [
        { id: `${id}1`, scoreCode: '1', score: 10, scoreCodeJson: scoreCode(idx, [['jb', '1', '国家级']]) },
        { id: `${id}2`, scoreCode: '2', score: 8, scoreCodeJson: scoreCode(idx, [['jb', '2', '省级']]) },
        { id: `${id}3`, scoreCode: '3', score: 6, scoreCodeJson: scoreCode(idx, [['jb', '3', '市级']]) },
        { id: `${id}4`, scoreCode: '4', score: 3, scoreCodeJson: scoreCode(idx, [['jb', '4', '区级']]) },
        { id: `${id}5`, scoreCode: '5', score: 1, scoreCodeJson: scoreCode(idx, [['jb', '5', '校级']]) }
      ]
    });
  });
});
export const PEER_DIMS = DIMENSIONS.map((d, i) => ({
  id: d.id, title: d.title, showContent: `${d.title}：近三年相关成果按级别计分`,
  hasHighestJx: 2, isRank: 2, rankType: 2, sortNo: (i + 1) * 10
}));
export function peerDimList(params = {}) {
  return PEER_DIMS.map((d) => {
    const item = { ...d };
    if (String(params.withOption) === '1') {
      item.optionList = PEER_DIM_OPTIONS.filter((o) => o.dimensionId === d.id).map(({ scoreList, ...rest }) => rest);
    }
    return item;
  });
}
