/**
 * 模拟数据 · 公共（字典 / 学年 / 教师选择器 / 大事件 / 校级评选 / 提示词配置）
 */

// 字典：113701 大事件分类；113702 愿景分类
export const DICTS = {
  113701: [
    { code: '1', name: '评优评先' },
    { code: '2', name: '职称评审' },
    { code: '3', name: '骨干评选' },
    { code: '4', name: '教研活动' },
    { code: '5', name: '培训研修' }
  ],
  113702: [
    { code: 'zcps', name: '职称评审' },
    { code: 'ggjs', name: '骨干教师' },
    { code: 'ryjx', name: '荣誉奖项' }
  ]
};

export const YEARS = [
  { code: '2026', name: '2026—2027 学年' },
  { code: '2025', name: '2025—2026 学年' },
  { code: '2024', name: '2024—2025 学年' }
];

const SURNAMES = '王李赵陈刘杨黄周吴徐孙朱马胡郭林何高';
const GIVEN = ['晓东', '静', '海燕', '志强', '思远', '丽华', '建国', '婷', '欣怡', '文博', '雨桐', '子涵', '浩然', '佳琪', '明轩', '若曦', '俊杰', '诗涵'];
export const TEACHERS = Array.from({ length: 36 }).map((_, i) => ({
  id: `u${1001 + i}`,
  name: SURNAMES[i % SURNAMES.length] + GIVEN[i % GIVEN.length],
  phoneNumber: `13${(i % 9) + 1}****${String(2000 + i * 37).slice(-4)}`,
  cardId: `3201**********${String(1000 + i * 13).slice(-4)}`,
  enCardId: `enc_u${1001 + i}`,
  avatar: ''
}));
TEACHERS.unshift({ id: 'u1000', name: '张晓雯', phoneNumber: '138****5621', cardId: '3201**********1228', enCardId: 'enc_zhangxiaowen', avatar: '' });

/* ------------------------------ 大事件 ------------------------------ */

const ev = (id, title, categoryCode, start, end, content) => ({
  id, title, categoryCode,
  categoryName: DICTS[113701].find((c) => c.code === categoryCode).name,
  termCode: start >= '2026-08-01' ? '2026' : '2025',
  termYear: start >= '2026-08-01' ? '2026—2027 学年' : '2025—2026 学年',
  eventStartTime: start, eventEndTime: end, collectFlag: 2,
  content: content || `<p>${title}相关工作安排见学校通知，请符合条件的教师按时间节点准备材料。</p>`
});

export const EVENTS = [
  ev('E001', '2026 年度职称评审材料校内初审', '2', '2026-09-05 08:00:00', '2026-09-30 18:00:00'),
  ev('E002', '鼓楼区高中数学优质课评比', '4', '2026-10-12 08:00:00', '2026-10-20 18:00:00'),
  ev('E003', '南京市优秀青年教师评选申报', '3', '2026-11-10 08:00:00', '2026-12-05 18:00:00',
    '<p><b>申报对象：</b>40 周岁以下、具有一级及以上职称的在职教师。</p><p><b>材料要求：</b>近三年公开课、论文、课题等成果证明，请于 12 月 5 日前提交至教师发展中心。</p>'),
  ev('E004', '“荣德杯”青年教师基本功大赛', '1', '2026-11-18 08:00:00', '2026-11-28 18:00:00'),
  ev('E005', '江苏省“师陶杯”教育科研论文评选', '1', '2026-12-01 08:00:00', '2026-12-25 18:00:00'),
  ev('E006', '寒假骨干教师专题研修', '5', '2027-01-20 08:00:00', '2027-01-24 18:00:00'),
  ev('E007', '新学期教学常规检查', '4', '2027-02-20 08:00:00', '2027-02-28 18:00:00'),
  ev('E008', '2025—2026 学年教师年度考核', '1', '2026-06-20 08:00:00', '2026-07-05 18:00:00')
];

// status：1 已结束 / 2 进行中 / 3 未开始（按当前时间自动判定）
export function eventWithStatus(e, now = new Date()) {
  const toDate = (v) => (v ? new Date(String(v).replace(/-/g, '/')) : null);
  const s = toDate(e.eventStartTime);
  const t = toDate(e.eventEndTime);
  const start = e.eventStartTime || '';
  const term = start >= '2026-08-01' ? ['2026', '2026—2027 学年'] : ['2025', '2025—2026 学年'];
  return {
    termCode: term[0], termYear: term[1], ...e,
    status: !s ? 3 : t && now > t ? 1 : now >= s ? 2 : 3
  };
}

/* ------------------------------ 校级评选 ------------------------------ */
// status：0 草稿(前端过滤) / 1 申报中 / 2 已结束 / 3 未开始 / 4 评审中
export const EVALUATIONS = [
  { id: 'P001', title: '2026 年校级“荣德之星”优秀教师评选', status: 1, reportType: 2, startTime: '2026-11-15 00:00:00', endTime: '2026-12-10 23:59:59' },
  { id: 'P002', title: '2026 年校级优秀教育教学论文评选', status: 4, reportType: 2, startTime: '2026-10-01 00:00:00', endTime: '2026-11-20 23:59:59' },
  { id: 'P003', title: '2026 年校级优秀班主任评选', status: 3, reportType: 2, startTime: '2026-12-15 00:00:00', endTime: '2027-01-10 23:59:59' },
  { id: 'P004', title: '2026 年校级青年教师教学新秀评选', status: 2, reportType: 2, startTime: '2026-05-01 00:00:00', endTime: '2026-06-10 23:59:59' },
  { id: 'P005', title: '2027 年度校级课题立项（草稿）', status: 0, reportType: 2, startTime: '', endTime: '' }
];

/* ------------------------------ 提示词配置 ------------------------------ */
export const PROMPT_CONFIGS = [
  { id: '9001', promptType: 1, promptName: '评比文件解析', promptContent: '请解析上传的评比文件，提取资格门槛与评分项……', remark: '' },
  { id: '9002', promptType: 2, promptName: '标准逐条比对', promptContent: '请按骨架逐条比对教师档案……', remark: '' },
  { id: '9005', promptType: 5, promptName: '同辈 AI 分析', promptContent: '请基于同辈对比数据，给出教师的优势与短板……', remark: '' }
];
