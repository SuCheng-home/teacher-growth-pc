<template>
  <transition name="sr-drawer">
    <div v-if="visible && teacher" class="sr-drawer-mask" @click.self="$emit('close')">
      <aside class="sr-drawer" role="dialog" aria-modal="true" aria-label="培育对象推荐申报表">
        <header class="sr-drawer-head">
          <div class="sr-drawer-title">
            <h2>{{ teacher.姓名 }} · 培育对象推荐申报表</h2>
            <span class="sr-badge" :class="'is-' + teacher.tier">{{ teacher.tierTag }}</span>
          </div>
          <div class="sr-drawer-tools">
            <div class="sr-seg-mini">
              <button type="button" :class="{ active: mode === 'preview' }" @click="mode = 'preview'">原表预览</button>
              <button type="button" :class="{ active: mode === 'edit' }" @click="mode = 'edit'">内容补录</button>
            </div>
            <button type="button" class="sr-icon-close" aria-label="关闭" @click="$emit('close')">×</button>
          </div>
        </header>

        <div class="sr-drawer-body">
          <!-- 原表预览视图（还原附件1官方A4表格结构） -->
          <div v-if="mode === 'preview'" class="sr-paper">
            <div class="sr-paper-cover">
              <div class="sr-paper-att">附件1</div>
              <h3>{{ program.name }}</h3>
              <h4>培育对象推荐申报表</h4>
              <table class="sr-doc-table sr-cover-table">
                <tbody>
                  <tr v-for="(val, key) in draft.cover" :key="key">
                    <th>{{ key }}</th>
                    <td>{{ val || '—' }}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <section class="sr-paper-sec">
              <h5>一、基本情况</h5>
              <table class="sr-doc-table">
                <tbody>
                  <tr>
                    <th>姓 名</th><td>{{ draft.basic.姓名 }}</td>
                    <th>性 别</th><td>{{ draft.basic.性别 }}</td>
                  </tr>
                  <tr>
                    <th>民 族</th><td>{{ draft.basic.民族 }}</td>
                    <th>出生年月</th><td class="num">{{ draft.basic.出生年月 }}</td>
                  </tr>
                  <tr>
                    <th>政治面貌</th><td>{{ draft.basic.政治面貌 }}</td>
                    <th>籍 贯</th><td>{{ draft.basic.籍贯 }}</td>
                  </tr>
                  <tr>
                    <th>参加工作时间</th><td class="num">{{ draft.basic.参加工作时间 }}</td>
                    <th>转正定级时间</th><td class="num">{{ draft.basic.转正定级时间 || '待补录' }}</td>
                  </tr>
                  <tr>
                    <th>最高学历</th><td>{{ draft.basic.最高学历 }}</td>
                    <th>最高学位</th><td>{{ draft.basic.最高学位 }}</td>
                  </tr>
                  <tr>
                    <th>最高学历毕业时间</th><td class="num">{{ draft.basic.最高学历毕业时间 }}</td>
                    <th>毕业院校及专业</th><td>{{ draft.basic.毕业院校及专业 }}</td>
                  </tr>
                  <tr>
                    <th>专业技术职务</th><td>{{ draft.basic.专业技术职务 }}</td>
                    <th>聘任时间</th><td class="num">{{ draft.basic.聘任时间 || '—' }}</td>
                  </tr>
                  <tr>
                    <th>手机号码</th><td class="num">{{ draft.basic.手机号码 }}</td>
                    <th>电子信箱</th><td>{{ draft.basic.电子信箱 }}</td>
                  </tr>
                </tbody>
              </table>

              <div class="sr-paper-sub">主要学习经历（本科以来）</div>
              <table class="sr-doc-table">
                <thead>
                  <tr><th>起止时间</th><th>学校</th><th>所学专业</th><th>学业成绩</th></tr>
                </thead>
                <tbody>
                  <tr v-if="!draft.education.length"><td colspan="4" class="sr-empty-cell">暂无学习经历，可切换至“内容补录”添加</td></tr>
                  <tr v-for="(edu, idx) in draft.education" :key="idx">
                    <td class="num">{{ edu.起止时间 }}</td>
                    <td>{{ edu.学校 }}</td>
                    <td>{{ edu.所学专业 }}</td>
                    <td>{{ edu.学业成绩 }}</td>
                  </tr>
                </tbody>
              </table>

              <div class="sr-paper-sub">就读期间（高中以来）所获主要奖项、发表论文及毕业论文评价结果</div>
              <div class="sr-paper-box">{{ draft.studentWork || '暂无记录' }}</div>
            </section>

            <section class="sr-paper-sec">
              <h5>二、综合表彰情况</h5>
              <table class="sr-doc-table">
                <thead>
                  <tr><th>荣誉称号</th><th>获奖时间</th><th>授奖单位</th><th>级别</th></tr>
                </thead>
                <tbody>
                  <tr v-if="!(teacher.综合表彰 && teacher.综合表彰.length)"><td colspan="4" class="sr-empty-cell">暂无系统归档记录</td></tr>
                  <tr v-for="(item, idx) in teacher.综合表彰" :key="idx">
                    <td>{{ item.表彰名称 }}</td>
                    <td class="num">{{ item.获奖时间 }}</td>
                    <td>{{ item.表彰单位 }}</td>
                    <td>{{ item.表彰级别 }}</td>
                  </tr>
                </tbody>
              </table>
            </section>

            <section class="sr-paper-sec">
              <h5>三、教育教学主要工作情况</h5>
              <div class="sr-paper-sub">1. 教学工作情况</div>
              <table class="sr-doc-table">
                <thead>
                  <tr><th>起止时间</th><th>任教学校</th><th>任教学科、年级</th><th>周课时</th><th>兼任工作</th></tr>
                </thead>
                <tbody>
                  <tr v-if="!(teacher.任职任教 && teacher.任职任教.length)"><td colspan="5" class="sr-empty-cell">暂无系统归档记录</td></tr>
                  <tr v-for="(item, idx) in teacher.任职任教" :key="idx">
                    <td class="num">{{ item.所教学期 }}</td>
                    <td>{{ item.任职学校 }}</td>
                    <td>{{ item.所教学科 }} {{ item.所教年级 }}</td>
                    <td class="num">{{ item.周课时 }}</td>
                    <td>{{ item.兼任工作 }}</td>
                  </tr>
                </tbody>
              </table>

              <div class="sr-paper-sub">2. 学生教育教学管理或学校部门管理工作</div>
              <table class="sr-doc-table">
                <thead>
                  <tr><th>起止时间</th><th>任职班级或职务</th><th>工作内容</th></tr>
                </thead>
                <tbody>
                  <tr v-if="!(teacher.班主任工作 && teacher.班主任工作.length)"><td colspan="3" class="sr-empty-cell">暂无系统归档记录</td></tr>
                  <tr v-for="(item, idx) in teacher.班主任工作" :key="idx">
                    <td class="num">{{ item.年度 }}</td>
                    <td>{{ item.本人身份 }}</td>
                    <td>{{ item.工作说明 }}</td>
                  </tr>
                </tbody>
              </table>
            </section>

            <section class="sr-paper-sec">
              <h5>四、教学实绩</h5>
              <div class="sr-paper-sub">1. 公开课、示范课和专题讲座（{{ (teacher.公开课与讲座 || []).length }} 项）</div>
              <table class="sr-doc-table">
                <thead>
                  <tr><th>时间</th><th>课题名称</th><th>授课对象及人数</th><th>组织单位</th></tr>
                </thead>
                <tbody>
                  <tr v-if="!(teacher.公开课与讲座 && teacher.公开课与讲座.length)"><td colspan="4" class="sr-empty-cell">暂无记录</td></tr>
                  <tr v-for="(item, idx) in teacher.公开课与讲座" :key="idx">
                    <td class="num">{{ item.时间 }}</td>
                    <td>{{ item.课题名称 }}</td>
                    <td>{{ item.授课对象及人数 }}</td>
                    <td>{{ item.组织单位 }}</td>
                  </tr>
                </tbody>
              </table>

              <div class="sr-paper-sub">2. 赛课、教学基本功比赛、数字化教学类评比（{{ (teacher.教学竞赛 || []).length }} 项）</div>
              <table class="sr-doc-table">
                <thead>
                  <tr><th>时间</th><th>名称</th><th>奖项</th><th>组织单位</th></tr>
                </thead>
                <tbody>
                  <tr v-if="!(teacher.教学竞赛 && teacher.教学竞赛.length)"><td colspan="4" class="sr-empty-cell">暂无记录</td></tr>
                  <tr v-for="(item, idx) in teacher.教学竞赛" :key="idx">
                    <td class="num">{{ item.时间 }}</td>
                    <td>{{ item.课题名称 }}</td>
                    <td>{{ item.级别 }}{{ item.等级 }}</td>
                    <td>{{ item.组织单位 }}</td>
                  </tr>
                </tbody>
              </table>

              <div class="sr-paper-sub">3. 个人专业获奖及指导学生获奖</div>
              <table class="sr-doc-table">
                <thead>
                  <tr><th>类别</th><th>时间</th><th>奖励名称及奖次</th><th>授奖单位</th></tr>
                </thead>
                <tbody>
                  <tr v-if="!combinedAwards.length"><td colspan="4" class="sr-empty-cell">暂无记录</td></tr>
                  <tr v-for="(item, idx) in combinedAwards" :key="idx">
                    <td>{{ item.kind }}</td>
                    <td class="num">{{ item.time }}</td>
                    <td>{{ item.name }}</td>
                    <td>{{ item.unit }}</td>
                  </tr>
                </tbody>
              </table>
            </section>

            <section class="sr-paper-sec">
              <h5>五、教育教学研究</h5>
              <table class="sr-doc-table">
                <thead>
                  <tr><th>类别</th><th>时间</th><th>成果名称</th><th>刊物/单位与等第</th><th>本人角色</th></tr>
                </thead>
                <tbody>
                  <tr v-if="!combinedResearch.length"><td colspan="5" class="sr-empty-cell">暂无记录</td></tr>
                  <tr v-for="(item, idx) in combinedResearch" :key="idx">
                    <td>{{ item.kind }}</td>
                    <td class="num">{{ item.time }}</td>
                    <td>{{ item.name }}</td>
                    <td>{{ item.detail }}</td>
                    <td>{{ item.role }}</td>
                  </tr>
                </tbody>
              </table>
            </section>

            <section class="sr-paper-sec">
              <h5>六、教育教学案例及反思（{{ draft.narratives.case.length }} / 1500字）</h5>
              <div class="sr-paper-box pre">{{ draft.narratives.case }}</div>
            </section>

            <section class="sr-paper-sec">
              <h5>七、工作总结及个人未来3年职业发展规划（{{ draft.narratives.plan.length }} / 2000字）</h5>
              <div class="sr-paper-box pre">{{ draft.narratives.plan }}</div>
            </section>

            <section class="sr-paper-sec">
              <h5>八、教研组长（或指导教师）推荐意见（{{ draft.narratives.mentor.length }} 字，要求不少于500字）</h5>
              <div class="sr-paper-box pre">{{ draft.narratives.mentor }}</div>
            </section>

            <section class="sr-paper-sec">
              <h5>九、校长推荐意见（{{ draft.narratives.principal.length }} 字，要求不少于300字）</h5>
              <div class="sr-paper-box pre">{{ draft.narratives.principal }}</div>
            </section>

            <section class="sr-paper-sec">
              <h5>十、单位意见（导出时原样保留官方末页盖章栏）</h5>
              <div class="sr-paper-seal">
                <div>所在单位意见：____月____日至____月____日已对推荐人选及申报表在单位内部进行公示，无异议。（公章）</div>
                <div>区级教育行政部门意见 / 市级教育行政部门意见（公章）</div>
              </div>
            </section>
          </div>

          <!-- 内容补录与微调视图 -->
          <div v-else class="sr-edit-form">
            <div class="sr-form-block">
              <h4>封面与基本信息</h4>
              <div class="sr-form-grid">
                <label v-for="(val, key) in draft.basic" :key="key" class="sr-field">
                  <span>{{ key }}</span>
                  <input v-model="draft.basic[key]" type="text" />
                </label>
              </div>
            </div>

            <div class="sr-form-block">
              <div class="sr-form-block-head">
                <h4>主要学习经历（本科以来）</h4>
                <button type="button" class="sr-btn-ghost sm" @click="addEducation">＋ 添加经历</button>
              </div>
              <div v-for="(edu, idx) in draft.education" :key="idx" class="sr-edu-row">
                <input v-model="edu.起止时间" placeholder="起止时间（如 2018.09-2022.06）" />
                <input v-model="edu.学校" placeholder="毕业院校" />
                <input v-model="edu.所学专业" placeholder="所学专业" />
                <input v-model="edu.学业成绩" placeholder="学业成绩" />
                <button type="button" class="sr-btn-danger-text" @click="draft.education.splice(idx, 1)">删除</button>
              </div>
            </div>

            <div class="sr-form-block">
              <h4>就读期间（高中以来）主要奖项、论文及毕业论文评价</h4>
              <textarea v-model="draft.studentWork" rows="3"></textarea>
            </div>

            <div class="sr-form-block">
              <div class="sr-form-block-head">
                <h4>六、教育教学案例及反思</h4>
                <span class="sr-count" :class="{ warn: draft.narratives.case.length > 1500 }">{{ draft.narratives.case.length }} / 1500字</span>
              </div>
              <textarea v-model="draft.narratives.case" rows="5"></textarea>
            </div>

            <div class="sr-form-block">
              <div class="sr-form-block-head">
                <h4>七、工作总结及个人未来3年职业发展规划</h4>
                <span class="sr-count" :class="{ warn: draft.narratives.plan.length > 2000 }">{{ draft.narratives.plan.length }} / 2000字</span>
              </div>
              <textarea v-model="draft.narratives.plan" rows="6"></textarea>
            </div>

            <div class="sr-form-block">
              <div class="sr-form-block-head">
                <h4>八、教研组长（或指导教师）推荐意见</h4>
                <span class="sr-count" :class="{ warn: draft.narratives.mentor.length < 500 }">{{ draft.narratives.mentor.length }} 字（不少于500字）</span>
              </div>
              <textarea v-model="draft.narratives.mentor" rows="5"></textarea>
            </div>

            <div class="sr-form-block">
              <div class="sr-form-block-head">
                <h4>九、校长推荐意见</h4>
                <span class="sr-count" :class="{ warn: draft.narratives.principal.length < 300 }">{{ draft.narratives.principal.length }} 字（不少于300字）</span>
              </div>
              <textarea v-model="draft.narratives.principal" rows="4"></textarea>
            </div>
          </div>
        </div>

        <footer class="sr-drawer-foot">
          <div class="sr-foot-status">
            <span v-if="exportMsg" class="sr-export-msg">{{ exportMsg }}</span>
            <span v-else class="sr-foot-meta">已自动映射档案 10 项板块 · 保留官方末页结构</span>
          </div>
          <div class="sr-foot-actions">
            <button type="button" class="sr-btn-ghost" @click="resetDraft">重置自动填充</button>
            <button type="button" class="sr-btn-primary" :disabled="exporting" @click="handleExport">
              {{ exporting ? '正在生成 Word…' : '导出申报表 (.docx)' }}
            </button>
          </div>
        </footer>
      </aside>
    </div>
  </transition>
</template>

<script>
import { buildDeclarationDraft } from '../engine/program-registry';
import { generateDeclarationDocx } from '../engine/zip-docx';

export default {
  name: 'DeclarationDrawer',
  props: {
    visible: { type: Boolean, default: false },
    teacher: { type: Object, default: null },
    program: { type: Object, required: true }
  },
  data() {
    return {
      mode: 'preview',
      draft: null,
      exporting: false,
      exportMsg: ''
    };
  },
  computed: {
    combinedAwards() {
      if (!this.teacher) return [];
      const a = (this.teacher.个人专业获奖 || []).map((x) => ({
        kind: '个人专业',
        time: x.获奖时间,
        name: `${x.获奖名称}（${x.获奖级别 || ''}${x.获奖等级 || ''}）`,
        unit: x.颁发单位
      }));
      const b = (this.teacher.指导学生获奖 || []).map((x) => ({
        kind: '指导学生',
        time: x.获奖时间,
        name: `${x.获奖名称}（${x.级别 || ''}${x.等级 || ''}）`,
        unit: x.组织单位
      }));
      return [...a, ...b];
    },
    combinedResearch() {
      if (!this.teacher) return [];
      const list = [];
      (this.teacher.论文与论著 || []).forEach((p) => {
        list.push({ kind: '论文发表', time: p.论文发表时间, name: p.论文名称, detail: `${p.报刊名称} ${p.刊物号 || ''}`, role: p.本人承担情况 });
      });
      (this.teacher.论文案例获奖 || []).forEach((w) => {
        list.push({ kind: '论文获奖', time: w.论文获奖时间, name: w.论文名称, detail: `${w.颁奖单位} · ${w.获奖级别}${w.获奖等级}`, role: w.本人承担情况 });
      });
      (this.teacher.课题研究 || []).forEach((r) => {
        list.push({ kind: '课题研究', time: r.立项时间, name: r.课题名称, detail: `${r.立项单位}（${r.级别}）`, role: r.本人承担情况 });
      });
      (this.teacher.课程资源建设 || []).forEach((c) => {
        list.push({ kind: '课程资源', time: c.建设时间, name: c.课程名称, detail: `${c.主办单位} · ${c.获奖情况}`, role: c.本人承担情况 });
      });
      return list;
    }
  },
  watch: {
    teacher: {
      immediate: true,
      handler(val) {
        if (val) {
          this.draft = buildDeclarationDraft(val);
          this.exportMsg = '';
          this.mode = 'preview';
        }
      }
    }
  },
  methods: {
    addEducation() {
      this.draft.education.push({ 起止时间: '', 学校: '', 所学专业: '', 学业成绩: '' });
    },
    resetDraft() {
      if (this.teacher) {
        this.draft = buildDeclarationDraft(this.teacher);
        this.exportMsg = '已恢复系统档案自动填充内容';
      }
    },
    async handleExport() {
      if (!this.teacher || !this.draft) return;
      this.exporting = true;
      this.exportMsg = '';
      try {
        const fileName = await generateDeclarationDocx(this.teacher, this.draft, this.program.templateUrl);
        this.exportMsg = `已导出：${fileName}`;
      } catch (err) {
        this.exportMsg = `导出失败：${err.message || '请稍后重试'}`;
      } finally {
        this.exporting = false;
      }
    }
  }
};
</script>
