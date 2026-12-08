<template>
  <div>
    <div v-if="conclusion || gateTotal || scores.length || total != null || pullTime || analyzeTime" class="vw-summary">
      <strong v-if="conclusion" class="vw-state">{{ conclusion }}</strong>
      <div v-if="gateTotal > 0" class="vw-meter">
        <div><span>基本条件已匹配</span><strong>{{ matched }} <small>/ {{ gateTotal }} 项</small></strong></div>
        <progress :aria-valuetext="matched + ' 项已匹配，共 ' + gateTotal + ' 项'" :value="matched" :max="gateTotal" aria-label="已匹配的基本条件" />
      </div>
      <div v-if="total != null" class="vw-meter score">
        <div><span>材料参考分</span><strong>{{ total }} <small v-if="full != null">/ {{ full }} 分</small></strong></div>
        <progress v-if="full > 0" :value="total" :max="full" aria-label="材料参考分" />
      </div>
      <div v-else-if="scores.length" class="vw-meter score">
        <div><span>已有参考分的项目</span><strong>{{ scored }} <small>/ {{ scores.length }} 项</small></strong></div>
        <progress :aria-valuetext="scored + ' 项已有参考分，共 ' + scores.length + ' 项'" :value="scored" :max="scores.length" aria-label="已有参考分的材料项目" />
      </div>
      <div v-if="pullTime || analyzeTime" class="vw-analysis-times">
        <span v-if="pullTime"><i class="el-icon-time" aria-hidden="true" /> 档案时点 <time>{{ pullTime }}</time></span>
        <span v-if="analyzeTime"><i class="el-icon-time" aria-hidden="true" /> 分析时点 <time>{{ analyzeTime }}</time></span>
      </div>
    </div>
    <div class="vw-paper">
      <div class="vw-overview-bar">
        <nav class="vw-tabs" aria-label="愿景详情">
          <button :aria-pressed="!showReport" @click="showReport = false"><i class="el-icon-data-analysis" /> 规则与评估</button>
          <button :aria-pressed="showReport" @click="showReport = true"><i class="el-icon-document" /> 分析报告</button>
        </nav>
        <label v-if="!showReport && rows.length" class="vw-check-filter"><input v-model="onlyAttention" type="checkbox" /> 只看待核与差距</label>
      </div>
      <p v-if="loading" class="vw-status" role="status">正在读取分析记录…</p>
      <p v-else-if="error" class="vw-status" role="alert">分析记录加载失败。<button class="vw-link" @click="$emit('retry')">重新加载</button></p>
      <pane-rpt v-else-if="showReport" :key="detail && detail.id" :structure="structure" :detail="detail"
        :busy="busy" :goal-name="goal.goalName" :goal-key="goal.id" />
      <template v-else-if="rows.length">
        <p v-if="ruleNote" class="vw-note"><i class="el-icon-info" aria-hidden="true" />{{ ruleNote }}</p>
        <div v-if="current" class="vw-reader">
          <nav class="vw-directory" aria-label="评估条目目录">
            <div v-if="compact" class="vw-directory-picks">
              <label v-for="group in groups" :key="group.title">
                <span><i :class="group.icon" aria-hidden="true" /> {{ group.title }} <small>{{ group.count }} 项</small></span>
                <select :value="current.gate === group.gate ? current.key : ''" :aria-label="group.title" aria-controls="vw-item-detail"
                  @change="selectRow(visibleRows.find(row => row.key === $event.target.value))">
                  <option disabled value="">选择条目</option>
                  <optgroup v-for="section in group.sections" :key="section.key" :label="section.name || group.title">
                    <option v-for="row in section.rows" :key="row.key" :value="row.key">{{ row.title }} · {{ row.state }}</option>
                  </optgroup>
                </select>
              </label>
            </div>
            <div v-else class="vw-directory-list">
              <section v-for="group in groups" :key="group.title" class="vw-nav-group" :aria-label="group.title">
                <header><i :class="group.icon" aria-hidden="true" /><h3>{{ group.title }}</h3><small>{{ group.count }} 项</small></header>
                <div v-for="section in group.sections" :key="section.key" class="vw-nav-section">
                  <h4 v-if="section.name && section.name !== group.title">{{ section.name }}</h4>
                  <ul>
                    <li v-for="row in section.rows" :key="row.key">
                      <button type="button" :aria-current="current.key === row.key ? 'true' : null"
                        aria-controls="vw-item-detail" @click="selectRow(row)">
                        <span>{{ row.title }}</span>
                        <small :class="{ pending: row.attention }">{{ row.state }}</small>
                        <i class="el-icon-arrow-right" aria-hidden="true" />
                      </button>
                    </li>
                  </ul>
                </div>
              </section>
            </div>
          </nav>
          <article :key="current.key" id="vw-item-detail" class="vw-detail" aria-labelledby="vw-item-title">
            <header class="vw-detail-head">
              <div>
                <small class="vw-kicker">{{ currentGroup }}<template v-if="current.category && current.category !== currentGroup"> / {{ current.category }}</template></small>
                <h2 ref="detailTitle" id="vw-item-title" tabindex="-1">{{ current.title }}</h2>
              </div>
              <div v-if="!current.gate && current.score != null" class="vw-item-score">
                <span>本项参考分</span>
                <div><strong>{{ current.score }}</strong><small v-if="current.fullScore != null"> / {{ current.fullScore }}</small> 分</div>
                <progress v-if="current.fullScore > 0" :value="current.score" :max="current.fullScore" aria-label="本项材料参考分" />
                <small v-if="item.gap < 0">距满分 {{ Math.abs(item.gap) }} 分</small>
              </div>
              <span v-else class="vw-state" :class="{ attention: current.attention }">
                <i :class="current.attention ? 'el-icon-info' : 'el-icon-success'" aria-hidden="true" />{{ current.state }}
              </span>
            </header>

            <div class="vw-compare">
              <section v-if="rule || ruleLines.length || showOriginal || item.howToScore" class="vw-fact vw-rule">
                <h3><i class="el-icon-reading" aria-hidden="true" />评比要求</h3>
                <p v-if="rule" class="vw-fact-text">{{ rule }}</p>
                <details v-for="(line, i) in ruleLines" :key="i" class="vw-rule-line" :open="!rule">
                  <summary>{{ line.itemKey || '规则详情' }}</summary><p>{{ line.text }}</p>
                </details>
                <dl v-if="showOriginal || item.howToScore" class="vw-fact-meta">
                  <template v-if="showOriginal"><dt>条文依据</dt><dd>{{ original }}</dd></template>
                  <template v-if="item.howToScore"><dt>计分方式</dt><dd>{{ item.howToScore }}</dd></template>
                </dl>
              </section>
              <section v-if="item.teacherValue || gapLines.length || item.archiveBasis || item.dataSourceFrom || current.records.length" class="vw-fact vw-evidence">
                <h3><i class="el-icon-folder-opened" aria-hidden="true" />我的档案</h3>
                <p v-if="item.teacherValue" class="vw-fact-text">{{ item.teacherValue }}</p>
                <dl v-if="gapLines.length || item.archiveBasis || item.dataSourceFrom" class="vw-fact-meta">
                  <template v-for="(line, i) in gapLines"><dt v-if="line.label" :key="'label-'+i">{{ line.label }}</dt><dd :key="i" :class="{ wide: !line.label }">{{ line.value }}</dd></template>
                  <template v-if="item.archiveBasis || item.dataSourceFrom"><dt>数据来源</dt><dd>{{ item.archiveBasis || item.dataSourceFrom }}</dd></template>
                </dl>
                <div v-if="current.records.length" class="vw-record-count"><i class="el-icon-files" aria-hidden="true" />已关联 {{ current.records.length }} 条记录</div>
              </section>
            </div>
            <section v-if="nextSteps.length || teacherAction" class="vw-advice">
              <i class="el-icon-edit-outline" aria-hidden="true" />
              <div>
                <h3>材料准备建议</h3>
                <p v-if="teacherAction">{{ teacherAction }}</p>
                <ul v-if="nextSteps.length"><li v-for="v in nextSteps" :key="v">{{ v }}</li></ul>
              </div>
            </section>
            <section v-if="current.records.length" class="vw-item-records">
              <h3>本项档案记录</h3>
              <record-list :rows="current.records" />
            </section>
            <details v-if="otherSources.length" class="vw-records">
              <summary>查阅其他项目的档案素材</summary>
              <label>选择材料来源 <select v-model="sourceKey"><option value="" disabled>请选择</option><option v-for="r in otherSources" :key="r.key" :value="r.key">{{ r.item.archiveBasis || r.item.dataSourceFrom || r.title }} · {{ r.title }}</option></select></label>
              <record-list v-if="source" :rows="source.records" />
            </details>
            <nav v-if="visibleRows.length > 1" class="vw-item-pager" aria-label="逐项核对">
              <button type="button" :disabled="currentIndex === 0" @click="selectRow(visibleRows[currentIndex - 1], true)"><i class="el-icon-arrow-left" aria-hidden="true" /> 上一项</button>
              <span>{{ currentIndex + 1 }} / {{ visibleRows.length }}</span>
              <button type="button" :disabled="currentIndex === visibleRows.length - 1" @click="selectRow(visibleRows[currentIndex + 1], true)">下一项 <i class="el-icon-arrow-right" aria-hidden="true" /></button>
            </nav>
          </article>
        </div>
        <p v-else class="vw-status" role="status">当前没有待核或有差距的项目。<button class="vw-link" @click="onlyAttention = false">查看全部条目</button></p>
      </template>
      <p v-else-if="!busy" class="vw-status">暂无可展示的分析明细。</p>
      <template v-if="!showReport">
        <section v-if="summary" class="vw-plan">
          <h3><i class="el-icon-data-analysis" aria-hidden="true" /> 分析小结</h3>
          <p class="vw-analysis-text">{{ summary }}</p>
        </section>
        <div v-if="files.length" class="vw-files" style="padding: 16px 20px;">
          <a v-for="f in files" :key="f.href + f.name" :href="f.href" :download="f.name" target="_blank" rel="noopener">
            <i class="el-icon-document" /><span><small>{{ f.label }}</small>{{ f.name }}</span><i class="el-icon-download" />
          </a>
        </div>
        <p v-if="filesError" class="vw-status">文件列表加载失败。<button class="vw-link" @click="loadFiles">重试</button></p>
        <section v-if="actions.length || pendingGates || pendingScores" class="vw-plan">
          <h3><i class="el-icon-finished" /> 下一步准备</h3>
          <p v-if="pendingGates || pendingScores" class="vw-plan-status">
            <span v-if="pendingGates">{{ pendingGates }} 项基本条件需核对</span>
            <span v-if="pendingScores">{{ pendingScores }} 项材料待核分</span>
          </p>
          <ul v-if="actions.length"><li v-for="(step,i) in actions" :key="i">{{ step }}</li></ul>
        </section>
      </template>
    </div>
  </div>
</template>
<script>
import { mixin } from 'auth-layout-zw';
import { visionStandardList } from '@/api/vision';
import { conclusionLabel, criteria, decoded, list, stepsOf, textValue } from '../vision-data';
import PaneRpt from './pane-rpt.vue';
import RecordList from './vision-records.vue';

const TEACHER_ACTION = { confirm: '确认归类', pick: '勾选档案记录', fill: '补录材料' };

export default {
  components: { PaneRpt, RecordList },
  props: { goal: Object, structure: Object, detail: Object, loading: Boolean, error: Boolean, busy: Boolean, compact: Boolean },
  data() { return { showReport: false, chosen: '', onlyAttention: false, sourceKey: '', files: [], filesError: false, fileRequest: 0 }; },
  computed: {
    rows() { return criteria(this.structure); },
    gates() { return this.rows.filter(r => r.gate); },
    scores() { return this.rows.filter(r => !r.gate); },
    gateTotal() { return this.structure?.gateTotal ?? this.detail?.gateTotal ?? this.gates.length; },
    matched() { return this.structure?.sumStat?.gateStat?.ok ?? this.detail?.gateOkCount ?? this.gates.filter(row => !row.attention).length; },
    scored() { return this.scores.filter(row => row.score != null).length; },
    pendingGates() { return Math.max(0, this.gateTotal - this.matched); },
    pendingScores() { return this.scores.length - this.scored; },
    total() { return this.structure?.scoreTotal ?? this.detail?.scoreTotal; },
    full() { return this.structure?.scoreFull ?? this.detail?.scoreFull; },
    conclusion() { return textValue(this.structure?.sumStat?.conclusionLabel) || conclusionLabel(this.structure?.conclusion ?? this.detail?.conclusion); },
    summary() { return textValue(this.structure?.summary) || textValue(this.detail?.aiSummary); },
    pullTime() { return this.detail?.pullTime || this.structure?.pullTime; },
    analyzeTime() { return this.detail?.analyzeTime || this.structure?.analyzeTime; },
    actions() { return stepsOf(this.structure?.fixPath ?? this.detail?.fixPath); },
    visibleRows() { return this.onlyAttention ? this.rows.filter(row => row.attention) : this.rows; },
    groups() {
      return [
        { title: '基本条件', icon: 'el-icon-finished', gate: true },
        { title: '材料评分', icon: 'el-icon-document-checked', gate: false }
      ].map(group => {
        const rows = this.visibleRows.filter(row => row.gate === group.gate);
        const sections = new Map();
        for (const row of rows) {
          if (!sections.has(row.groupKey)) {
            sections.set(row.groupKey, { key: row.groupKey, name: row.category, rows: [] });
          }
          sections.get(row.groupKey).rows.push(row);
        }
        return { ...group, count: rows.length, sections: Array.from(sections.values()) };
      }).filter(group => group.count);
    },
    current() { return this.visibleRows.find(row => row.key === this.chosen) || this.visibleRows[0]; },
    currentIndex() { return this.visibleRows.indexOf(this.current); },
    currentGroup() { return this.current?.gate ? '基本条件' : '材料评分'; },
    showOriginal() { return this.original && this.original !== this.rule && this.original !== this.current?.title; },
    item() { return this.current?.item || {}; },
    rule() { return this.item.requirement || this.item.scoreRule || this.item.plainRule || ''; },
    ruleLines() {
      const lines = list(this.item.standardText).filter(l => l && l.text && l.text !== this.rule && l.itemKey !== '适用说明');
      if (this.item.plainRule && this.item.plainRule !== this.rule) return [{ itemKey: '如何理解', text: this.item.plainRule }, ...lines];
      return lines;
    },
    original() {
      return textValue(this.item.standardBasis || this.item.standardOriginal).replace(/<[^>]*>/g, '').trim();
    },
    ruleNote() {
      return list(this.structure?.scoreItems).flatMap(g => list(g.entries)).flatMap(e => list(e.standardText)).find(t => t?.itemKey === '适用说明')?.text;
    },
    gapLines() {
      const gap = decoded(this.item.gapDetail);
      if (!gap) return [];
      if (typeof gap === 'string' || Array.isArray(gap)) return [{ label: '', value: textValue(gap) }];
      return Object.entries({current:'现状', required:'要求', gap:'差距', deduction:'扣分说明'}).filter(([k]) => textValue(gap[k])).map(([k,label]) => ({label, value:textValue(gap[k])}));
    },
    nextSteps() { return [...new Set([this.item.fixSuggestion, this.item.actionTip, this.item.suggestion].map(textValue).filter(Boolean))]; },
    teacherAction() { return TEACHER_ACTION[this.item.teacherAction] || ''; },
    otherSources() {
      if (!this.current) return [];
      const seen = new Set([JSON.stringify(this.current.records)]);
      return this.rows.filter(r => {
        const key = JSON.stringify(r.records);
        if (!r.records.length || seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    },
    source() { return this.otherSources.find(r => r.key === this.sourceKey); }
  },
  watch: {
    'current.key'() { this.sourceKey = ''; },
    'goal.standardId'() { this.loadFiles(); }
  },
  mounted() { this.loadFiles(); },
  beforeDestroy() { this.fileRequest++; },
  methods: {
    selectRow(row, focusDetail = false) {
      if (!row) return;
      this.chosen = row.key;
      this.$nextTick(() => {
        const title = this.$refs.detailTitle;
        if (!title) return;
        if (focusDetail) title.focus({ preventScroll: true });
        const bounds = title.getBoundingClientRect();
        const topInset = parseFloat(getComputedStyle(title).scrollMarginTop);
        if (bounds.top < topInset || bounds.bottom > window.innerHeight) {
          title.scrollIntoView({ block: 'start' });
        }
      });
    },
    async loadFiles() {
      const seq = ++this.fileRequest;
      this.filesError = false;
      this.files = [];
      if (!this.goal.goalId) return;
      try {
        const { data } = await visionStandardList({ goalId: this.goal.goalId });
        if (seq !== this.fileRequest) return;
        const standards = list(data);
        const selected = standards.find(std => String(std.id) === String(this.goal.standardId));
        const seen = new Set();
        this.files = (selected ? [selected] : this.goal.standardId ? [] : standards).flatMap(standard =>
          [['compareFile', '评分标准原文'], ['attachment', '参考附件']].flatMap(([field, label]) =>
            list(standard[field]).filter(file => file?.fileName).flatMap(file => {
              const href = (file.attachmentKey && mixin.getDownloadUrlByAttachmentKey(file.attachmentKey)) || file.url;
              if (!/^(https?:\/\/|\/(?!\/))/i.test(href) || seen.has(href)) return [];
              seen.add(href);
              return [{ name: file.fileName, href, label }];
            })
          )
        );
      } catch {
        if (seq === this.fileRequest) this.filesError = true;
      }
    }
  }
};
</script>
