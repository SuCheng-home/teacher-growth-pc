<template>
  <article id="pane-rpt" class="pane vw-report" aria-labelledby="vw-report-title">
    <header class="vw-report-cover">
      <div class="vw-report-title-row">
        <div class="vw-report-title">
          <i class="el-icon-document" aria-hidden="true" />
          <div>
            <p v-if="content.goalName || goalName" class="vw-report-goal">{{ content.goalName || goalName }}</p>
            <h2 id="vw-report-title">个人材料核对报告</h2>
          </div>
        </div>
        <div class="vw-report-actions">
          <button v-if="canGenerate" type="button" class="vw-button" :class="{ 'vw-primary': !report }"
            :disabled="working || fetching" @click="generate">
            <i :class="working ? 'el-icon-loading' : 'el-icon-refresh'" aria-hidden="true" />
            {{ working ? '正在生成…' : report ? '重新生成' : '生成核对报告' }}
          </button>
          <button v-if="report" type="button" class="vw-button vw-primary" @click="printReport">
            <i class="el-icon-printer" aria-hidden="true" />打印报告
          </button>
        </div>
      </div>
      <template v-if="report">
        <dl v-if="content.teacherName || content.standardName" class="vw-report-context">
          <template v-if="content.teacherName"><dt>教师</dt><dd>{{ content.teacherName }}</dd></template>
          <template v-if="content.standardName"><dt>依据标准</dt><dd>{{ content.standardName }}</dd></template>
        </dl>
        <div v-if="report.generateTime || snapshotTime" class="vw-report-dates">
          <span v-if="snapshotTime">档案时点 <time>{{ snapshotTime }}</time></span>
          <span v-if="report.generateTime">生成时间 <time>{{ report.generateTime }}</time></span>
        </div>
      </template>
    </header>

    <p v-if="error" class="vw-report-message" role="alert">
      {{ error }} <button type="button" class="vw-link" @click="load">重新读取</button>
    </p>
    <p v-if="fetching" class="vw-report-message" role="status">正在读取报告…</p>
    <p v-else-if="!report && !error" class="vw-report-message" role="status">
      {{ reportStatus }}
    </p>
    <template v-if="report">
      <p v-if="snapshotConclusion" class="vw-report-message">评估结论 <strong>{{ snapshotConclusion }}</strong></p>
      <p v-if="expired" class="vw-report-stale" role="status">
        <i class="el-icon-warning-outline" aria-hidden="true" />档案或确认结果已更新，本报告保留生成时的数据。
      </p>
      <div class="vw-report-grid">
        <section v-if="showScores && (items.length || content.scoreTotal != null || content.scoreExcludeNote)"
          class="vw-report-card vw-report-scores" aria-labelledby="vw-score-title">
          <h3 id="vw-score-title"><i class="el-icon-data-analysis" aria-hidden="true" />材料评分明细</h3>
          <dl v-if="content.scoreTotal != null || items.length" class="vw-report-metrics">
            <div v-if="content.scoreTotal != null">
              <dt>材料参考分</dt>
              <dd>{{ content.scoreTotal }}<small v-if="content.scoreFull != null"> / {{ content.scoreFull }}</small><small> 分</small></dd>
            </div>
            <div v-if="items.length"><dt>已有参考分</dt><dd>{{ scoredCount }}<small> 项</small></dd></div>
            <div v-if="items.length > scoredCount" class="vw-pending-metric"><dt>待核分</dt><dd>{{ items.length - scoredCount }}<small> 项</small></dd></div>
          </dl>
          <table v-if="items.length" aria-labelledby="vw-score-title">
            <thead><tr><th scope="col">评分项</th><th scope="col">参考分</th><th v-if="hasSources" scope="col">数据来源</th></tr></thead>
            <tbody>
              <tr v-for="(item,i) in items" :key="i">
                <th scope="row">{{ item.name }}</th>
                <td>
                  <strong v-if="item.score != null" class="vw-report-score">{{ item.score }}</strong>
                  <span v-else class="vw-report-pending">待核分</span>
                  <span v-if="item.full != null" class="vw-report-max"> / {{ item.full }}</span>
                </td>
                <td v-if="hasSources" class="vw-report-source">{{ item.source }}</td>
              </tr>
            </tbody>
          </table>
          <p v-if="content.scoreExcludeNote" class="vw-report-scope"><strong>计分说明</strong>{{ content.scoreExcludeNote }}</p>
        </section>

        <div v-if="gaps.length || steps.length" class="vw-report-next">
          <section v-if="gaps.length" class="vw-report-card vw-report-gaps" aria-labelledby="vw-gaps-title">
            <h3 id="vw-gaps-title"><i class="el-icon-aim" aria-hidden="true" />材料差距</h3>
            <ul>
              <li v-for="(g,i) in gaps" :key="i">
                <div><strong>{{ g.itemName }}</strong><span v-if="showScores && g.gap != null">距满分 {{ Math.abs(g.gap) }} 分</span></div>
                <p v-if="g.suggestion && g.suggestion !== '—'">{{ g.suggestion }}</p>
              </li>
            </ul>
          </section>
          <section v-if="steps.length" class="vw-report-card vw-report-steps" aria-labelledby="vw-steps-title">
            <h3 id="vw-steps-title"><i class="el-icon-tickets" aria-hidden="true" />准备清单</h3>
            <ol><li v-for="(step,i) in steps" :key="i">{{ step }}</li></ol>
          </section>
        </div>
      </div>
      <section v-if="changes.length" class="vw-report-card vw-report-changes" aria-labelledby="vw-changes-title">
        <h3 id="vw-changes-title"><i class="el-icon-edit-outline" aria-hidden="true" />调整记录</h3>
        <ul><li v-for="(s,i) in changes" :key="i">{{ s }}</li></ul>
      </section>
      <p class="vw-report-footnote"><i class="el-icon-info" aria-hidden="true" />本报告由 AI 辅助整理，供个人核对材料。资格认定、复核分及评选结果以当期正式文件和评审组织审核为准。</p>
    </template>
  </article>
</template>
<script>
import { visionReportGenerate, visionReportLatest } from '@/api/vision';
import { asObject, conclusionLabel, list, stepsOf, textValue } from '../vision-data';
export default {
  props: { goalKey: [String, Number], goalName: String, structure: Object, detail: Object, busy: Boolean },
  data() { return { report: null, content: {}, working: false, fetching: false, error: '', version: 0 }; },
  computed: {
    conclusion() { return this.structure?.conclusion ?? this.detail?.conclusion; },
    canGenerate() { return !this.busy && !!this.structure && Number(this.conclusion) !== 1; },
    reportStatus() {
      if (this.working) return '正在汇总本次材料…';
      if (Number(this.conclusion) === 1) return '该目标已达成，无需生成核对报告。';
      return '此愿景尚无核对报告。';
    },
    snapshotTime() { return this.report?.pullTime || this.content.pullTime; },
    snapshotConclusion() { return textValue(this.content.conclusionLabel) || conclusionLabel(this.content.conclusion); },
    expired() { return this.report?.expired === true || Number(this.report?.expired) === 1; },
    showScores() { return Number(this.content.conclusion) !== 4; },
    items() {
      return list(this.content.itemDetails)
        .filter(i => i && i.itemName && Number(i.isSum) !== 1)
        .map(i => ({
          name: i.itemName,
          score: textValue(i.validScore) || textValue(i.score) || null,
          full: textValue(i.fullScore) || null,
          source: textValue(i.dataSource)
        }));
    },
    scoredCount() { return this.items.filter(item => item.score != null).length; },
    hasSources() { return this.items.some(item => item.source); },
    steps() { return stepsOf(this.content.fixPath); },
    gaps() { return list(this.content.gaps).filter(g => g && g.itemName); },
    changes() {
      return [
        ...list(this.content.editedItems).filter(i => i && i.itemName).map(i => [i.itemName, i.overrideValue, i.overrideScore != null ? '调整为 ' + i.overrideScore + ' 分' : '', i.reason].filter(Boolean).join(' · ')),
        ...list(this.content.excludedItems).filter(i => i && i.itemName).map(i => [i.itemName, '已剔除', i.reason].filter(Boolean).join(' · '))
      ];
    }
  },
  mounted() { this.load(); },
  beforeDestroy() { this.version++; },
  methods: {
    load() { return this.read(false); },
    generate() {
      if (this.canGenerate) return this.read(true);
    },
    async read(generate) {
      if (!this.goalKey || this.working || this.fetching) return;
      const seq = ++this.version;
      this.error = '';
      this.working = generate;
      this.fetching = !generate;
      try {
        const { data } = await (generate ? visionReportGenerate : visionReportLatest)(this.goalKey);
        if (seq !== this.version) return;
        const content = asObject(data?.reportContent);
        if (content && Object.keys(content).length) {
          this.report = data;
          this.content = content;
        } else {
          if (generate) throw new Error('报告正文为空');
          this.report = null;
          this.content = {};
        }
      } catch {
        if (seq === this.version) this.error = generate ? '生成失败，可重新生成。' : '无法读取报告快照，可重新读取或生成。';
      } finally {
        if (seq === this.version) this.working = this.fetching = false;
      }
    },
    printReport() { window.print(); }
  }
};
</script>
