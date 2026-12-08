/**
 * 模拟数据 · 教师档案（指标定义 / 档案数据 / 修改记录 / 填报任务）
 *
 * 命名约定（与后端一致，前端多处依赖，勿随意改）：
 *   指标 index.code = 'base'      index.name = 'teacher_base'
 *   字段 field.name = 'teacher_base_zc'，field.indexCode 必须等于所属指标 code
 *   getTeacherDataByCardId.data.teacher 以 index.code 为键（无 teacher_ 前缀），
 *   由 utils/archive.js computedTeacher 展开为 teacher_<code>_<key>
 */

// 当前登录教师（与 jsfz 原型的人设保持一致：高中数学 · 教龄 8 年 · 一级教师 · 10 级岗）
export const TEACHER = {
  name: '张晓雯',
  userCode: 'T20180801',
  cardId: '320102199203151228',
  enCardId: 'enc_zhangxiaowen',
  unitName: '南京市第十三中学',
  subject: '高中数学'
};

const opts = (pairs) => pairs.map(([key, value]) => ({ key, value }));
const field = (idx, key, label, type, extra = {}) => ({
  code: key,
  name: `teacher_${idx}_${key}`,
  label,
  type,
  indexCode: idx,
  attrs: {},
  ...extra
});

export const OPTIONS = {
  xb: opts([['1', '男'], ['2', '女']]),
  xk: opts([['sx', '数学'], ['yw', '语文'], ['yy', '英语'], ['wl', '物理'], ['hx', '化学'], ['sw', '生物'], ['ls', '历史'], ['dl', '地理']]),
  xd: opts([['1', '小学'], ['2', '初中'], ['3', '高中']]),
  zc: opts([['1', '正高级教师'], ['2', '高级教师'], ['3', '一级教师'], ['4', '二级教师'], ['5', '三级教师']]),
  gw: opts([['7', '专技七级'], ['8', '专技八级'], ['9', '专技九级'], ['10', '专技十级'], ['11', '专技十一级'], ['12', '专技十二级']]),
  gg: opts([['1', '南京市学科带头人'], ['2', '南京市优秀青年教师'], ['3', '鼓楼区学科带头人'], ['4', '鼓楼区优秀青年教师'], ['0', '无']]),
  sf: opts([['1', '是'], ['2', '否']]),
  xl: opts([['1', '大学本科'], ['2', '硕士研究生'], ['3', '博士研究生']]),
  zzmm: opts([['1', '中共党员'], ['2', '共青团员'], ['3', '民主党派'], ['4', '群众']]),
  jb: opts([['1', '国家级'], ['2', '省级'], ['3', '市级'], ['4', '区级'], ['5', '校级']]),
  dj: opts([['1', '一等奖'], ['2', '二等奖'], ['3', '三等奖'], ['4', '无等第']]),
  kclx: opts([['1', '公开课'], ['2', '示范课'], ['3', '评优课']]),
  ktjs: opts([['1', '主持人'], ['2', '核心成员'], ['3', '参与者']]),
  ktzt: opts([['1', '在研'], ['2', '已结题']]),
  lwlx: opts([['1', '发表'], ['2', '获奖']]),
  xslb: opts([['1', '专业科目'], ['2', '公需科目'], ['3', '未归类']])
};

/* ------------------------------ 指标定义 ------------------------------ */

const INDEX_BASE = {
  code: 'base', name: 'teacher_base', label: '基本信息', type: 'objectform',
  fields: [
    field('base', 'xm', '姓名', 'input'),
    field('base', 'xb', '性别', 'select', { options: OPTIONS.xb }),
    field('base', 'xk', '任教学科', 'select', { options: OPTIONS.xk }),
    field('base', 'xd', '任教学段', 'select', { options: OPTIONS.xd }),
    field('base', 'jl', '教龄', 'number', { attrs: { min: 0, max: 50 } }),
    field('base', 'zc', '专业技术职称', 'select', { options: OPTIONS.zc }),
    field('base', 'gw', '专业技术岗位', 'select', { options: OPTIONS.gw }),
    field('base', 'gg', '骨干教师称号', 'select', { options: OPTIONS.gg }),
    field('base', 'bzr', '是否班主任', 'radioGroup', { options: OPTIONS.sf }),
    field('base', 'xl', '最高学历', 'select', { options: OPTIONS.xl }),
    field('base', 'zzmm', '政治面貌', 'select', { options: OPTIONS.zzmm }),
    field('base', 'cjgzsj', '参加工作时间', 'date')
  ]
};

const INDEX_ZHRY = {
  code: 'zhry', name: 'teacher_zhry', label: '综合荣誉', type: 'arrayform',
  fields: [
    field('zhry', 'mc', '荣誉名称', 'input'),
    field('zhry', 'jb', '级别', 'select', { options: OPTIONS.jb }),
    field('zhry', 'fzdw', '发证单位', 'input'),
    field('zhry', 'sj', '获得时间', 'date')
  ]
};

const INDEX_GKK = {
  code: 'gkk', name: 'teacher_gkk', label: '公开课/评优课', type: 'arrayform',
  fields: [
    field('gkk', 'mc', '课题名称', 'input'),
    field('gkk', 'lx', '课型', 'select', { options: OPTIONS.kclx }),
    field('gkk', 'jb', '级别', 'select', { options: OPTIONS.jb }),
    field('gkk', 'dj', '等第', 'select', { options: OPTIONS.dj }),
    field('gkk', 'sj', '时间', 'date')
  ]
};

const INDEX_KTYJ = {
  code: 'ktyj', name: 'teacher_ktyj', label: '课题研究', type: 'arrayform',
  fields: [
    field('ktyj', 'mc', '课题名称', 'input'),
    field('ktyj', 'jb', '级别', 'select', { options: OPTIONS.jb }),
    field('ktyj', 'js', '本人角色', 'select', { options: OPTIONS.ktjs }),
    field('ktyj', 'zt', '状态', 'select', { options: OPTIONS.ktzt }),
    field('ktyj', 'sj', '立项时间', 'date')
  ]
};

const INDEX_LW = {
  code: 'lw', name: 'teacher_lw', label: '论文发表/获奖', type: 'arrayform',
  fields: [
    field('lw', 'mc', '论文题目', 'input'),
    field('lw', 'lx', '类型', 'select', { options: OPTIONS.lwlx }),
    field('lw', 'kw', '刊物/奖项', 'input'),
    field('lw', 'jb', '级别', 'select', { options: OPTIONS.jb }),
    field('lw', 'dj', '等第', 'select', { options: OPTIONS.dj }),
    field('lw', 'sj', '时间', 'date')
  ]
};

const INDEX_JXJY = {
  code: 'jxjy', name: 'teacher_jxjy', label: '继续教育', type: 'arrayform',
  fields: [
    field('jxjy', 'xm', '培训项目', 'input'),
    field('jxjy', 'xs', '学时', 'number', { attrs: { min: 0, max: 500 } }),
    field('jxjy', 'lb', '学时类别', 'select', { options: OPTIONS.xslb }),
    field('jxjy', 'sj', '培训时间', 'date')
  ]
};

const INDEX_ZS = {
  code: 'zs', name: 'teacher_zs', label: '证书附件', type: 'file', fields: []
};

// teacherIndex/list 按 level 分三次返回：0 市级 / 1 区级 / 2 校级
export const INDEX_BY_LEVEL = {
  0: [INDEX_BASE, INDEX_ZHRY],
  1: [INDEX_GKK, INDEX_KTYJ],
  2: [INDEX_LW, INDEX_JXJY, INDEX_ZS]
};
export const ALL_INDEXES = [...INDEX_BY_LEVEL[0], ...INDEX_BY_LEVEL[1], ...INDEX_BY_LEVEL[2]];

export function findIndex(code) {
  return ALL_INDEXES.find((i) => i.code === code);
}
export function findField(fullName) {
  for (const idx of ALL_INDEXES) {
    const f = idx.fields.find((x) => x.name === fullName);
    if (f) return f;
  }
  return null;
}
export function optionText(fullName, key) {
  const f = findField(fullName);
  const o = f && (f.options || []).find((x) => x.key === String(key));
  return o ? o.value : key;
}

/* ------------------------------ 档案数据 ------------------------------ */

const row = (id, createTime, data) => ({ dataId: id, createTime, ...data });

export const ARCHIVE = {
  base: {
    xm: '张晓雯', xb: '2', xk: 'sx', xd: '3', jl: 8, zc: '3', gw: '10', gg: '4',
    bzr: '1', xl: '2', zzmm: '1', cjgzsj: '2018-08-01'
  },
  zhry: [
    row('zh1', '2025-09-12 10:20:00', { mc: '南京市优秀班主任', jb: '3', fzdw: '南京市教育局', sj: '2025-09-10' }),
    row('zh2', '2024-09-15 09:00:00', { mc: '鼓楼区优秀青年教师', jb: '4', fzdw: '鼓楼区教育局', sj: '2024-09-08' }),
    row('zh3', '2024-01-20 16:30:00', { mc: '鼓楼区优秀教育工作者', jb: '4', fzdw: '鼓楼区教育局', sj: '2024-01-10' }),
    row('zh4', '2023-06-30 11:00:00', { mc: '南京市第十三中学教学能手', jb: '5', fzdw: '南京市第十三中学', sj: '2023-06-28' })
  ],
  gkk: [
    row('gk1', '2025-10-22 14:00:00', { mc: '《函数的单调性》', lx: '1', jb: '4', dj: '4', sj: '2025-10-16' }),
    row('gk2', '2024-04-28 15:10:00', { mc: '《数列求和的方法》', lx: '3', jb: '3', dj: '1', sj: '2024-04-20' }),
    row('gk3', '2023-11-10 10:00:00', { mc: '《三角函数的图像与性质》', lx: '2', jb: '4', dj: '4', sj: '2023-11-08' }),
    row('gk4', '2022-05-18 09:30:00', { mc: '《空间向量及其运算》', lx: '1', jb: '5', dj: '4', sj: '2022-05-12' })
  ],
  ktyj: [
    row('kt1', '2024-03-15 10:00:00', { mc: '高中数学建模教学的实践研究', jb: '3', js: '1', zt: '1', sj: '2024-03-01' }),
    row('kt2', '2022-06-20 10:00:00', { mc: '大单元视角下的高中函数教学', jb: '4', js: '2', zt: '2', sj: '2021-09-01' })
  ],
  lw: [
    row('lw1', '2025-06-08 20:00:00', { mc: '数学建模活动中学生核心素养的培养路径', lx: '1', kw: '《中学数学教学参考》', jb: '1', dj: '4', sj: '2025-05-20' }),
    row('lw2', '2024-12-02 19:30:00', { mc: '基于问题链的高三复习课设计', lx: '2', kw: '江苏省“师陶杯”论文评比', jb: '2', dj: '2', sj: '2024-11-25' }),
    row('lw3', '2023-10-11 18:00:00', { mc: '例谈高中函数概念的教学', lx: '2', kw: '南京市教育学会论文评比', jb: '3', dj: '1', sj: '2023-10-01' })
  ],
  jxjy: [
    row('jx1', '2025-08-20 10:00:00', { xm: '江苏省高中数学骨干教师研修', xs: 72, lb: '1', sj: '2025-07-15' }),
    row('jx2', '2024-08-25 10:00:00', { xm: '南京市新课标新教材培训', xs: 48, lb: '1', sj: '2024-08-10' }),
    row('jx3', '2023-12-30 10:00:00', { xm: '师德师风专题网络研修', xs: 36, lb: '2', sj: '2023-12-01' }),
    row('jx4', '2023-07-20 10:00:00', { xm: '信息技术应用能力提升工程 2.0', xs: 50, lb: '3', sj: '2023-07-01' })
  ]
};

/* ------------------------------ 修改记录 ------------------------------ */

const objIndex = (code, key) => {
  const idx = findIndex(code);
  const f = idx.fields.find((x) => x.code === key);
  return { code: idx.code, name: idx.name, label: idx.label, type: idx.type, field: f };
};
const arrIndex = (code) => {
  const idx = findIndex(code);
  return { code: idx.code, name: idx.name, label: idx.label, type: idx.type };
};

// approvalStatus：1 待审批 / 2 通过 / 3 退回 / 其它 无需审批；operationType：add / modify / delete
export const RECORDS = [
  { code: 'R011', createTime: '2026-11-22 20:14:36', operationType: 'add', afterValue: { mc: '《导数在研究函数中的应用》', jb: '4' }, approvalStatus: 1, approvalDescribe: '', index: arrIndex('gkk') },
  { code: 'R010', createTime: '2026-11-21 09:32:11', operationType: 'modify', afterValue: '2', approvalStatus: 1, approvalDescribe: '', index: objIndex('base', 'xl') },
  { code: 'R009', createTime: '2026-11-18 14:05:00', operationType: 'add', afterValue: { mc: '南京市优秀班主任', jb: '3' }, approvalStatus: 3, approvalDescribe: '请补充上传证书扫描件', index: arrIndex('zhry') },
  { code: 'R008', createTime: '2026-11-10 16:40:22', operationType: 'modify', afterValue: '1', approvalStatus: 2, approvalDescribe: '', index: objIndex('base', 'bzr') },
  { code: 'R007', createTime: '2026-10-28 10:12:45', operationType: 'add', afterValue: { mc: '高中数学建模教学的实践研究' }, approvalStatus: 2, approvalDescribe: '', index: arrIndex('ktyj') },
  { code: 'R006', createTime: '2026-10-15 11:20:00', operationType: 'add', afterValue: null, approvalStatus: 0, approvalDescribe: '', index: arrIndex('zs') },
  { code: 'R005', createTime: '2026-09-30 08:50:10', operationType: 'modify', afterValue: '10', approvalStatus: 2, approvalDescribe: '', index: objIndex('base', 'gw') },
  { code: 'R004', createTime: '2026-09-12 15:30:00', operationType: 'add', afterValue: { xm: '江苏省高中数学骨干教师研修' }, approvalStatus: 2, approvalDescribe: '', index: arrIndex('jxjy') },
  { code: 'R003', createTime: '2026-06-08 20:00:00', operationType: 'add', afterValue: { mc: '数学建模活动中学生核心素养的培养路径' }, approvalStatus: 2, approvalDescribe: '', index: arrIndex('lw') },
  { code: 'R002', createTime: '2026-03-02 09:00:00', operationType: 'delete', afterValue: { mc: '重复录入的公开课记录' }, approvalStatus: 2, approvalDescribe: '', index: arrIndex('gkk') },
  { code: 'R001', createTime: '2025-12-20 10:00:00', operationType: 'modify', afterValue: '8', approvalStatus: 2, approvalDescribe: '', index: objIndex('base', 'jl') }
];

export function statusNum() {
  return {
    pendingNum: RECORDS.filter((r) => r.approvalStatus === 1).length,
    passNum: RECORDS.filter((r) => r.approvalStatus === 2).length,
    backNum: RECORDS.filter((r) => r.approvalStatus === 3).length
  };
}

/* ------------------------------ 填报任务 ------------------------------ */

export const TASKS = [
  { code: 'TASK2026A', title: '2026—2027 学年第一学期教师发展档案填报', teacherReportStartTime: '2026-11-01 00:00:00', teacherReportEndTime: '2026-12-15 23:59:59', year: '2026' },
  { code: 'TASK2025B', title: '2025—2026 学年第二学期教师发展档案填报', teacherReportStartTime: '2026-04-01 00:00:00', teacherReportEndTime: '2026-05-10 23:59:59', year: '2025' }
];
