/**
 * 结构化评选引擎注册表
 * 每个评选项目独立声明：条件规则、实绩途径、权重排序口径、名额规则、表单映射。
 * 当前内置：
 *   1. city-young-2026：第六批“南京市优秀青年教师培育计划”（宁教函〔2026〕65号）
 *   2. district-young-2026：玄武区优秀青年教师评选（扩展项目示例，验证多评选结构化复用）
 */

const LEVEL_WEIGHT = { 国家级: 5, 全国: 5, 省级: 4, 市级: 3, 区级: 2, 校级: 1 };
const PRIZE_WEIGHT = { 特等奖: 4, 一等奖: 3, 二等奖: 2, 三等奖: 1 };

function parseLevelScore(text = '') {
  for (const [k, v] of Object.entries(LEVEL_WEIGHT)) {
    if (text.includes(k)) return v;
  }
  return 0;
}

function parsePrizeScore(text = '') {
  for (const [k, v] of Object.entries(PRIZE_WEIGHT)) {
    if (text.includes(k)) return v;
  }
  return 0;
}

function degreeScore(degree = '') {
  if (degree.includes('博士')) return 12;
  if (degree.includes('硕士') || degree.includes('研究生')) return 8;
  return 0;
}

function formatMonth(val = '') {
  const m = String(val).match(/^(\d{4})[-./](\d{1,2})/);
  return m ? `${m[1]}.${m[2].padStart(2, '0')}` : val;
}

function detectMeritPaths(teacher, minContestLevel = 3) {
  const paths = [];
  const study = teacher.就读期间成果 || '';

  // 途径1：高中学习期间高层级学科竞赛（奥赛省级一等奖及以上）
  if (/(奥林匹克|数学联赛|物理竞赛|化学奥林匹克|生物联赛)/.test(study) && /(一等奖|金牌|国家级)/.test(study)) {
    paths.push({
      key: 'highschool',
      label: '高中高层级学科竞赛',
      detail: '高中阶段获学科奥赛省级一等奖及以上',
      level: 4,
      prize: 3
    });
  }

  // 途径2：本科/研究生期间综合表彰（优秀学生干部、省师范生基本功大赛一等奖等）
  if (/(优秀学生干部|优秀研究生干部|师范生.*基本功.*一等奖|国家奖学金)/.test(study)) {
    const isNormalFirst = /师范生.*基本功.*一等奖/.test(study);
    paths.push({
      key: 'university',
      label: isNormalFirst ? '省师范生基本功一等奖' : '高校综合表彰',
      detail: isNormalFirst ? '高校期间获省师范生教学基本功大赛一等奖' : '本研期间获优秀学生干部等综合表彰',
      level: isNormalFirst ? 4 : 3,
      prize: 3
    });
  }

  // 途径3：入职以来教学质量优异 + 省/市级教学竞赛奖项（区级项目可配置为区级）
  const contests = [...(teacher.教学竞赛 || []), ...(teacher.个人专业获奖 || [])];
  const validContests = contests.filter((c) => {
    const lv = parseLevelScore(c.级别 || c.获奖级别 || '');
    const isPreService = (c.课题名称 || c.获奖名称 || '').includes('师范生');
    return !isPreService && lv >= minContestLevel;
  });

  if (validContests.length > 0) {
    const best = validContests.sort((a, b) => {
      const la = parseLevelScore(a.级别 || a.获奖级别 || '');
      const lb = parseLevelScore(b.级别 || b.获奖级别 || '');
      if (lb !== la) return lb - la;
      return parsePrizeScore(b.等级 || b.获奖等级 || '') - parsePrizeScore(a.等级 || a.获奖等级 || '');
    })[0];
    const lvText = best.级别 || best.获奖级别 || '';
    const pzText = best.等级 || best.获奖等级 || '';
    paths.push({
      key: 'inservice',
      label: `${lvText}教学竞赛${pzText}`,
      detail: `${best.课题名称 || best.获奖名称}（${lvText}${pzText}）`,
      level: parseLevelScore(lvText),
      prize: parsePrizeScore(pzText)
    });
  }

  return paths;
}

function buildCityYoungEvaluator(program) {
  return (teacher) => {
    const birth = teacher.出生日期 || '';
    const entry = teacher.参加工作时间 || '';
    const regular = teacher.转正定级时间 || '';
    const ethics = teacher.师德考核 || '';
    const meritPaths = detectMeritPaths(teacher, program.minContestLevel);

    const birthOk = Boolean(birth) && birth > program.birthCutoff;
    const entryOk = Boolean(entry) && entry >= `${program.entryMinYear}-01`;
    const regularOk = Boolean(regular);
    const ethicsOk = ['优秀', '良好', '合格'].includes(ethics);
    const meritOk = meritPaths.length > 0;
    const futureOk = Boolean(teacher.发展潜力评估) && (meritOk || (teacher.公开课与讲座 || []).length > 0 || (teacher.课题研究 || []).length > 0);

    const checks = [
      {
        code: 'birth',
        label: '出生日期',
        shortLabel: '年龄',
        status: birthOk ? 'pass' : 'fail',
        actual: birth ? formatMonth(birth) : '未录入',
        requirement: `${program.birthCutoff.replace(/-/g, '.')} 以后出生`,
        reason: birthOk ? `${formatMonth(birth)}，符合年龄要求` : `${formatMonth(birth)}，早于 ${formatMonth(program.birthCutoff)} 门槛`
      },
      {
        code: 'entry',
        label: '入职年限',
        shortLabel: '入职',
        status: entryOk ? 'pass' : 'fail',
        actual: entry ? formatMonth(entry) : '未录入',
        requirement: `${program.entryMinYear}年及以后入职`,
        reason: entryOk ? `${formatMonth(entry)}入职，符合入职3年内要求` : `${formatMonth(entry)}入职，超出${program.entryMinYear}年及以后口径`
      },
      {
        code: 'regular',
        label: '试用期转正',
        shortLabel: '转正',
        status: regularOk ? 'pass' : 'fail',
        actual: regular ? `${formatMonth(regular)}转正` : '未转正',
        requirement: '试用期满且已转正定级',
        reason: regularOk ? `${formatMonth(regular)}完成转正定级` : '尚在试用期或档案缺少转正定级记录'
      },
      {
        code: 'ethics',
        label: '师德与履职',
        shortLabel: '师德',
        status: ethicsOk ? 'pass' : 'fail',
        actual: ethics || '待核实',
        requirement: '师德及思想政治过硬、爱岗敬业',
        reason: ethicsOk ? `年度师德考核${ethics}` : '缺少师德考核记录'
      },
      {
        code: 'merit',
        label: '教学素质突出',
        shortLabel: '实绩',
        status: meritOk ? 'pass' : 'fail',
        actual: meritOk ? meritPaths[0].label : '暂无达标项',
        requirement: program.meritRequirement,
        reason: meritOk
          ? `命中 ${meritPaths.length} 条途径：${meritPaths.map((p) => p.label).join(' + ')}`
          : program.meritFailHint
      },
      {
        code: 'future',
        label: '未来三年潜力',
        shortLabel: '潜力',
        status: futureOk ? 'pass' : 'fail',
        actual: futureOk ? '具备潜力' : '佐证不足',
        requirement: '3年内可在省市开课、参赛并出教科研成果',
        reason: futureOk ? teacher.发展潜力评估 : '缺少开课、教研或竞赛成长佐证'
      }
    ];

    const failedChecks = checks.filter((c) => c.status === 'fail');
    const passCount = checks.length - failedChecks.length;
    const tier = failedChecks.length === 0 ? 'eligible' : failedChecks.length === 1 ? 'near' : 'ineligible';

    // 文件侧重综合评分（100分制）：素质突出途径(44) + 学历优先(12) + 教学实绩与公开课(24) + 教科研与班主任(20)
    const bestMerit = meritPaths.reduce((acc, p) => Math.max(acc, p.level * 7 + p.prize * 4), 0);
    const multiPathBonus = Math.min(8, Math.max(0, meritPaths.length - 1) * 5);
    const meritScore = Math.min(44, bestMerit + multiPathBonus);
    const degBonus = degreeScore(teacher.最高学历);
    const lessonScore = Math.min(12, (teacher.公开课与讲座 || []).reduce((s, l) => s + parseLevelScore(l.级别) * 2.5, 0));
    const qualityScore = (teacher.班级教学质量 || '').includes('第1') ? 12 : (teacher.班级教学质量 || '').includes('前2') ? 10 : (teacher.班级教学质量 || '').includes('前') ? 8 : 5;
    const teachingScore = Math.min(24, Math.round(lessonScore + qualityScore));
    const researchRaw =
      (teacher.论文与论著 || []).length * 6 +
      (teacher.论文案例获奖 || []).length * 4 +
      (teacher.课题研究 || []).length * 6 +
      (teacher.课程资源建设 || []).length * 4 +
      (teacher.综合表彰 || []).length * 3 +
      (teacher.指导学生获奖 || []).length * 4;
    const researchScore = Math.min(20, researchRaw);

    const totalScore = Math.min(100, Math.round(meritScore + degBonus + teachingScore + researchScore));

    // 生成文件口径推荐语
    const highlights = [];
    if (meritPaths.length >= 2) highlights.push(`兼备${meritPaths.slice(0, 2).map((p) => p.label).join('与')}`);
    else if (meritPaths.length === 1) highlights.push(meritPaths[0].detail);
    if (degBonus > 0) highlights.push(`${teacher.最高学历}优先`);
    if ((teacher.公开课与讲座 || []).some((l) => l.级别 === '市级')) highlights.push('已开设市级公开课');
    if ((teacher.课题研究 || []).some((k) => k.级别 === '市级')) highlights.push('主持市级课题');

    return {
      ...teacher,
      tier,
      checks,
      failedChecks,
      passCount,
      meritPaths,
      isGraduate: degBonus > 0,
      score: totalScore,
      scoreBreakdown: {
        merit: Math.round(meritScore),
        degree: degBonus,
        teaching: teachingScore,
        research: researchScore
      },
      recommendSummary:
        tier === 'eligible'
          ? highlights.join('，') || '六项条件全部达标，综合素质均衡'
          : `不符项：${failedChecks.map((f) => f.label).join('、')}`
    };
  };
}

export const EVALUATION_PROGRAMS = [
  {
    id: 'city-young-2026',
    name: '南京市优秀青年教师培育计划',
    shortName: '市优青培育计划',
    batch: '第六批',
    docNo: '宁教函〔2026〕65号',
    deadline: '2026.12.14 12:00',
    quotaMax: 2,
    defaultQuota: 2,
    quotaRule: '2024—2025年入职新教师满10人或集团总校可择优推荐1—2人，其余学校推荐1人',
    birthCutoff: '1993-01-01',
    entryMinYear: 2024,
    minContestLevel: 3,
    meritRequirement: '高中奥赛省一+ / 高校综合表彰 / 省市教学竞赛获奖（三选一）',
    meritFailHint: '尚缺高中奥赛省一+、高校综合表彰或省市级教学竞赛奖项',
    priorityNote: '好中选优；突出教育教学素质与潜力，同等条件下优先推荐研究生及以上学历。',
    formTitle: '《附件1 “南京市优秀青年教师培育计划”培育对象推荐申报表》',
    templateUrl: '/templates/young-teacher-form.docx',
    noticeSections: [
      { title: '推荐范围', content: '1993年1月1日以后出生，入职3年内（2024年及以后入职）试用期满且已转正的优秀青年教师。同等条件下，优先推荐研究生及以上学历。' },
      { title: '名额分配', content: '集团总校、副理事长学校或2024—2025年入职新教师10人以上的学校，可择优推荐1—2人；其他学校可择优推荐1人。无符合条件可不推荐。' },
      { title: '素质与潜力突出口径', content: '高中期间获高层级学科竞赛（数理化生奥赛省一及以上）；或本研期间获综合表彰（优秀学生干部、省师范生基本功一等奖等）；或入职后所带班级教学质量优异且获省、市基本功/优质课/技能大赛奖项；未来3年内能在省市开课、参赛并出教科研成果。' },
      { title: '关键日程', content: '12月3日—7日学校摸查酝酿；12月7日—8日集体研究并校内公示5个工作日；12月14日12:00前报送电子材料至区人事科。' }
    ]
  },
  {
    id: 'district-young-2026',
    name: '玄武区优秀青年教师评选',
    shortName: '区优青评选',
    batch: '2026年度',
    docNo: '玄教人〔2026〕18号',
    deadline: '2026.12.25 17:00',
    quotaMax: 4,
    defaultQuota: 3,
    quotaRule: '按本校青年教师总数的5%择优推荐，最多推荐4人',
    birthCutoff: '1990-01-01',
    entryMinYear: 2021,
    minContestLevel: 2,
    meritRequirement: '区级及以上教学竞赛获奖或高校综合表彰（二选一）',
    meritFailHint: '尚缺区级及以上教学竞赛获奖或高校综合表彰佐证',
    priorityNote: '侧重课堂教学质量与区级以上竞赛实绩，研究生学历及班主任经历优先。',
    formTitle: '《玄武区优秀青年教师推荐申报表》',
    templateUrl: '/templates/young-teacher-form.docx',
    noticeSections: [
      { title: '推荐范围', content: '1990年1月1日以后出生，2021年及以后入职且已转正定级的青年教师。' },
      { title: '实绩要求', content: '入职以来教学质量良好，获区级及以上教学竞赛奖项，或具备高校突出综合表彰。' }
    ]
  }
];

export function evaluateProgram(programId, teachers, quotaOverride) {
  const program = EVALUATION_PROGRAMS.find((p) => p.id === programId) || EVALUATION_PROGRAMS[0];
  const quota = typeof quotaOverride === 'number' && quotaOverride > 0 ? quotaOverride : program.defaultQuota;
  const evaluator = buildCityYoungEvaluator(program);

  const evaluated = teachers.map(evaluator);

  // 排序：1. 符合条件(按总分降序、研究生优先、实绩途径数降序) 2. 接近达标(仅1项不符，按总分降序) 3. 多项不符(按不符项数升序、总分降序)
  const tierOrder = { eligible: 0, near: 1, ineligible: 2 };
  evaluated.sort((a, b) => {
    if (tierOrder[a.tier] !== tierOrder[b.tier]) return tierOrder[a.tier] - tierOrder[b.tier];
    if (a.tier === 'ineligible' && a.failedChecks.length !== b.failedChecks.length) {
      return a.failedChecks.length - b.failedChecks.length;
    }
    if (b.score !== a.score) return b.score - a.score;
    if (Number(b.isGraduate) !== Number(a.isGraduate)) return Number(b.isGraduate) - Number(a.isGraduate);
    return b.meritPaths.length - a.meritPaths.length;
  });

  let eligibleRank = 0;
  let nearRank = 0;
  const ranked = evaluated.map((item) => {
    if (item.tier === 'eligible') {
      eligibleRank += 1;
      return {
        ...item,
        rank: eligibleRank,
        isRecommended: eligibleRank <= quota,
        tierTag: eligibleRank <= quota ? '优先推荐' : '符合条件'
      };
    }
    if (item.tier === 'near') {
      nearRank += 1;
      return {
        ...item,
        rank: null,
        nearRank,
        isRecommended: false,
        tierTag: '仅差1项'
      };
    }
    return {
      ...item,
      rank: null,
      isRecommended: false,
      tierTag: `${item.failedChecks.length}项不符`
    };
  });

  const eligible = ranked.filter((t) => t.tier === 'eligible');
  const near = ranked.filter((t) => t.tier === 'near');
  const ineligible = ranked.filter((t) => t.tier === 'ineligible');

  return {
    program,
    quota,
    all: ranked,
    eligible,
    near,
    ineligible,
    recommended: eligible.slice(0, quota),
    stats: {
      total: ranked.length,
      eligibleCount: eligible.length,
      nearCount: near.length,
      ineligibleCount: ineligible.length,
      graduateEligibleCount: eligible.filter((t) => t.isGraduate).length
    }
  };
}

/**
 * 为《附件1 培育对象推荐申报表》自动装配初始表单数据与智能起草文本
 */
export function buildDeclarationDraft(teacher) {
  const today = new Date();
  const fillDate = `${today.getFullYear()}.${String(today.getMonth() + 1).padStart(2, '0')}`;
  const meritDesc = (teacher.meritPaths || []).map((p) => p.detail).join('；') || '教育教学工作扎实';
  const courses = (teacher.公开课与讲座 || []).map((c) => `《${c.课题名称}》（${c.级别}）`).join('、');
  const research = (teacher.课题研究 || []).map((k) => `《${k.课题名称}》`).join('、');

  return {
    cover: {
      区域: teacher.区名称 || '玄武区',
      学校: teacher.学校名称 || '南京市第十三中学',
      姓名: teacher.姓名 || '',
      任教学段: teacher.学段 || '高中',
      任教学科: teacher.主教学科 || '',
      填表日期: fillDate
    },
    basic: {
      姓名: teacher.姓名 || '',
      性别: teacher.性别 || '',
      民族: teacher.民族 || '汉族',
      出生年月: formatMonth(teacher.出生日期),
      政治面貌: teacher.政治面貌 || '',
      籍贯: teacher.籍贯 || '',
      参加工作时间: formatMonth(teacher.参加工作时间),
      转正定级时间: formatMonth(teacher.转正定级时间),
      最高学历: teacher.最高学历 || '',
      最高学位: teacher.最高学位 || '',
      最高学历毕业时间: formatMonth(teacher.最高学历取得时间),
      毕业院校及专业: [teacher.最高学历毕业院校, teacher.最高学历专业].filter(Boolean).join(' · '),
      专业技术职务: teacher.现专业技术职称名称 || '',
      聘任时间: formatMonth(teacher.聘任时间),
      手机号码: teacher.手机号 || '',
      电子信箱: teacher.电子信箱 || ''
    },
    education: (teacher.学习经历 || []).map((e) => ({
      起止时间: `${formatMonth(e.开始时间)}-${formatMonth(e.结束时间)}`,
      学校: e.学校 || '',
      所学专业: e.所学专业 || '',
      学业成绩: e.学业成绩 || ''
    })),
    studentWork: teacher.就读期间成果 || '',
    narratives: {
      case: `在${teacher.主教学科}课堂实践中，我围绕学生核心素养与高阶思维障碍开展深度课例探索。针对学生在重难点知识迁移中容易出现“机械套用、缺乏本质建构”的问题，我结合${courses || '日常公开课打磨'}，设计了由浅入深的问题链与可视化探究任务，引导学生在真实情境中自主发现规律、修正认知偏差。课后通过分层作业追踪与学情访谈，班级整体达成度显著提升。这段经历让我深刻认识到，好课不在于教师讲得有多满，而在于精准锚定学生的思维最近发展区，让真实学习在课堂中自然发生。`,
      plan: `入职南京市第十三中学以来，我始终坚守立德树人初心，立足${teacher.主教学科}教学一线，${teacher.班级教学质量 || '教学工作稳步推进'}，并在专业成长中取得阶段性成果（${meritDesc}）。对照“南京市优秀青年教师培育计划”的高标准，我也清醒看到自己在跨学科课题深度与省市级辐射影响力上仍需持续突破。\n未来三年发展规划：\n第一年（夯基提质）：深耕大单元教学与学情诊断，力争在市级公开课与教学基本功评比中再创佳绩，形成系统化教学课例集；\n第二年（科研赋能）：依托${research || '校市级教科研课题'}，在省级及以上核心期刊发表高质量教研论文1—2篇，打造校本精品课程资源；\n第三年（辐射引领）：在省市范围内开设示范课与专题讲座，兼顾拔尖创新人才培养与青年教师共同体建设，成长为师德高尚、业务精湛、具有鲜明教学风格的骨干型青年教师。`,
      mentor: `${teacher.姓名}老师政治立场坚定、师德高尚，入职以来始终保持极高的教育热忱与专业自律。在${teacher.主教学科}教研组日常备课与听评课中，该同志勤于钻研教材与课标，善于将${teacher.最高学历}阶段积累的学术功底转化为清晰灵动的课堂教学语言。${teacher.班级教学质量 || '其所带班级教学质量优异'}，深受学生喜爱与家长信赖。尤为难得的是，${teacher.姓名}老师具备突出的反思意识与教科研敏感度，${meritDesc}，在青年教师群体中展现出鲜明的示范潜力。作为指导教师，我充分肯定该同志扎实的教学基本功、突出的专业爆发力与持续向上的成长格局，相信经过市优青培育计划的系统培养，其必将在未来三年内成为学校乃至区域学科发展的中坚力量。特此郑重推荐！`,
      principal: `${teacher.姓名}老师是我校近年来引进并重点培养的优秀青年教师代表。该同志师德师风过硬、爱岗敬业、肯干能干，兼具${teacher.最高学历}的深厚专业素养与一线课堂的扎实执行力。入职以来，${teacher.姓名}老师迅速挑起${teacher.主教学科}教学与育人重担，${meritDesc}，${teacher.班级教学质量 || '所带班级成绩优异'}，在全校青年教师中脱颖而出。学校领导班子经集体研究，认为其完全符合“南京市优秀青年教师培育计划”推荐标准且极具培养价值，同意作为本校重点人选向区、市推荐。`
    }
  };
}
