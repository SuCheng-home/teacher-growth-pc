/**
 * 教师档案数据适配器
 * 1. 默认加载南京市第十三中学结构化档案数据
 * 2. 支持导入本机《转换后的教师数据.json》文件，自动标准化并重新评估
 * 3. 预留第三方开放网关（getUnitConvertTeacherDataList）对接接口定义
 */

import { TEACHERS_DATA } from './teachers-data';

function pick(obj, ...keys) {
  for (const k of keys) {
    const val = obj && obj[k];
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      return String(val).trim();
    }
  }
  return '';
}

/**
 * 将第三方接口或本机导出的原始转换 JSON 标准化为统一评估结构
 */
export function normalizeExternalTeachers(rawList) {
  if (!Array.isArray(rawList)) return [];
  return rawList
    .filter((row) => row && typeof row === 'object')
    .map((row, index) => ({
      id: pick(row, 'id', 'userCode', 'cardId') || `EXT_${index + 1}`,
      姓名: pick(row, '姓名', 'name') || `教师${index + 1}`,
      性别: pick(row, '性别', 'gender') || '',
      民族: pick(row, '民族') || '汉族',
      出生日期: pick(row, '出生日期', 'birthDate') || '',
      政治面貌: pick(row, '政治面貌') || '',
      籍贯: pick(row, '籍贯') || '',
      参加工作时间: pick(row, '参加工作时间', 'entryDate') || '',
      进入现单位时间: pick(row, '进入现单位时间') || '',
      转正定级时间: pick(row, '转正定级时间') || '',
      最高学历: pick(row, '最高学历') || '',
      最高学位: pick(row, '最高学位') || '',
      最高学历取得时间: pick(row, '最高学历取得时间') || '',
      最高学历毕业院校: pick(row, '最高学历毕业院校') || '',
      最高学历专业: pick(row, '最高学历专业') || '',
      现专业技术职称名称: pick(row, '现专业技术职称名称', '专业技术职务') || '',
      聘任时间: pick(row, '聘任时间') || '',
      手机号: pick(row, '手机号', '手机号码') || '',
      电子信箱: pick(row, '电子信箱', '邮箱') || '',
      区名称: pick(row, '区名称') || '玄武区',
      学校名称: pick(row, '学校名称') || '南京市第十三中学',
      学段: pick(row, '学段') || '高中',
      主教学科: pick(row, '主教学科', '学科') || '未分类',
      师德考核: pick(row, '师德考核') || '合格',
      班级教学质量: pick(row, '班级教学质量') || '',
      发展潜力评估: pick(row, '发展潜力评估') || '',
      学习经历: Array.isArray(row.学习经历) ? row.学习经历 : [],
      就读期间成果: pick(row, '就读期间成果') || '',
      综合表彰: Array.isArray(row.综合表彰) ? row.综合表彰 : [],
      任职任教: Array.isArray(row.任职任教) ? row.任职任教 : [],
      班主任工作: Array.isArray(row.班主任工作) ? row.班主任工作 : [],
      公开课与讲座: Array.isArray(row.公开课与讲座) ? row.公开课与讲座 : [],
      教学竞赛: Array.isArray(row.教学竞赛) ? row.教学竞赛 : [],
      个人专业获奖: Array.isArray(row.个人专业获奖) ? row.个人专业获奖 : [],
      指导学生获奖: Array.isArray(row.指导学生获奖) ? row.指导学生获奖 : [],
      论文与论著: Array.isArray(row.论文与论著) ? row.论文与论著 : [],
      论文案例获奖: Array.isArray(row.论文案例获奖) ? row.论文案例获奖 : [],
      课题研究: Array.isArray(row.课题研究) ? row.课题研究 : [],
      课程资源建设: Array.isArray(row.课程资源建设) ? row.课程资源建设 : []
    }));
}

export function getDefaultTeachers() {
  return TEACHERS_DATA;
}
