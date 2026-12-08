<template>
  <div class="review-workspace" :class="'mode-' + view">
    <header class="view-bar">
      <span class="location"><i class="book-icon" aria-hidden="true"></i>校级评选</span>
      <nav aria-label="设计布局"><button v-for="item in views" :key="item.key" :aria-pressed="view === item.key" :class="{ current: view === item.key }" @click="view = item.key">{{ item.label }}</button></nav>
    </header>
    <div v-if="error" class="message" role="alert">{{ error }} <button class="text-button" @click="load">重新读取</button></div>
    <div v-if="!program" class="blank">{{ loading ? '正在读取本机教师档案…' : '评审数据未连接' }}</div>
    <template v-else>
      <header class="masthead">
        <div><div class="edition">{{ program.school }} <span>{{ program.batch }}</span></div>
          <h1>{{ program.title }}</h1><p class="date-line">区级申报截止　{{ program.deadline }}</p>
        </div>
        <div class="mast-actions">
          <select v-if="programs.length > 1" v-model="batch" aria-label="评选项目" @change="changeBatch"><option v-for="item in programs" :key="item.id" :value="item.id">{{ item.title }} · {{ item.batch }}</option></select>
          <button class="outline-button" @click="openOverlay('policy')">评选依据与名额 <span>↗</span></button>
        </div>
      </header>
      <section class="overview" aria-label="全校筛查概览">
        <button v-for="item in groups" :key="item.key" class="overview-cell" :class="[item.key, { picked: group === item.key }]" :aria-pressed="group === item.key" @click="filterGroup(item.key)">
          <span class="group-name"><i class="status-mark">{{ item.mark }}</i>{{ item.label }}</span>
          <strong>{{ buckets[item.key].length }}<small>人</small></strong>
          <span class="sample-names">{{ sampleNames(item) }}</span>
        </button>
      </section>
      <div class="tools">
        <div class="list-heading"><h2>{{ view === 'file' ? '教师案卷' : view === 'stage' ? '候选席' : '教师名册' }}</h2><span>{{ filtered.length }} 人</span><button v-if="group" class="text-button" @click="filterGroup('')">查看全部</button></div>
        <div class="filters"><input v-model.trim="search" aria-label="搜索姓名或学科" placeholder="搜索姓名或学科" @input="resetPage">
          <select v-model="scope" aria-label="筛选范围" @change="resetPage"><option value="">全部档案</option><option value="hit">日期初筛命中</option><option value="near">仅一项不符</option><option value="direct">已有突出成果</option></select>
          <button class="outline-button" @click="openOverlay('compare')">人选对比{{ compareIds.length ? ' · ' + compareIds.length : '' }}</button>
        </div>
      </div>
      <div v-if="!filtered.length" class="blank">{{ group === 'pass' && !buckets.pass.length ? '尚无已完成全部资格核实的人选' : '没有符合当前筛选的教师' }}</div>
      <template v-else>
        <div v-if="view === 'list'" class="table-scroll"><table class="roster">
          <thead><tr><th>教师</th><th>资格判断</th><th>成果与核实依据</th><th>操作</th></tr></thead>
          <tbody><tr v-for="row in pageRows" :key="row.id" :class="{ selected: selectedId === row.id }">
            <td><button class="name" @click="inspect(row)">{{ row.name }}</button><small>{{ row.subject }} · {{ row.degree || '学历待补' }}</small></td>
            <td><span class="pill" :class="row.status">{{ statusText(row) }}</span><small>{{ brief(row) }}</small></td>
            <td><span class="achievement">{{ row.highlight || '暂无已归档的代表成果' }}</span><small>{{ reason(row) }}</small></td>
            <td><button class="text-button" @click="inspect(row)">查看</button><button class="compare-toggle" :aria-label="compareLabel(row)" @click="toggleCompare(row)">{{ compared(row) ? '已选' : '＋对比' }}</button></td>
          </tr></tbody>
        </table></div>
        <div v-else-if="view === 'stage'" class="stage-grid">
          <section class="spotlight" aria-label="当前候选人">
            <div class="spotlight-person" :key="focusPerson.id">
              <img v-if="focusPerson.photo && !badPhotos[focusPerson.id]" :src="focusPerson.photo" alt="" referrerpolicy="no-referrer" @error="$set(badPhotos, focusPerson.id, true)">
              <div><span>{{ focusPerson.subject }}　{{ focusPerson.degree }}</span><h2>{{ focusPerson.name }}</h2></div>
            </div>
            <div class="spotlight-evidence"><span class="pill" :class="focusPerson.status">{{ statusText(focusPerson) }}</span>
              <p>{{ focusPerson.highlight || reason(focusPerson) }}</p>
              <button @click="inspect(focusPerson)">查看核实依据 ↗</button>
            </div>
          </section>
          <article v-for="row in pageRows" :key="row.id" class="person-card" :class="{ selected: selectedId === row.id }">
            <div class="card-top"><span>{{ row.subject }}</span><span class="pill" :class="row.status">{{ statusText(row) }}</span></div>
            <button class="hero-name" @click="selectedId = row.id"><img v-if="row.photo && !badPhotos[row.id]" :src="row.photo" alt="" loading="lazy" referrerpolicy="no-referrer" @error="$set(badPhotos, row.id, true)">{{ row.name }}</button>
            <p class="card-degree">{{ row.degree || '学历待补' }}　{{ brief(row) }}</p>
            <div class="card-achievement">{{ row.highlight || reason(row) }}</div>
            <div class="card-buttons"><button @click="inspect(row)">查看材料 ↗</button><button @click="toggleCompare(row)">{{ compared(row) ? '移出对比' : '＋ 对比' }}</button></div>
          </article>
        </div>
        <div v-else class="file-layout">
          <nav class="file-index" aria-label="案卷索引"><button v-for="row in pageRows" :key="row.id" :class="{ active: focusPerson.id === row.id }" @click="selectedId = row.id"><b>{{ row.name }}</b><span>{{ row.subject }}</span></button></nav>
          <article class="file-sheet">
            <div class="file-title"><div><small>{{ focusPerson.subject }}　{{ focusPerson.degree }}</small><h2>{{ focusPerson.name }}</h2></div><span class="stamp">{{ statusText(focusPerson) }}</span></div>
            <div v-for="check in focusPerson.checks" :key="check.code" class="file-line"><strong>{{ check.label }}</strong><span>{{ check.note || check.source }}</span><b :class="'ink-' + check.state">{{ stateNames[check.state] }}</b></div>
            <div class="file-actions"><button class="solid-button" @click="inspect(focusPerson)">核实案卷</button><button class="outline-button" @click="inspect(focusPerson, 'form')">预览申报表</button><button class="text-button" @click="toggleCompare(focusPerson)">{{ compared(focusPerson) ? '移出对比' : '加入对比' }}</button></div>
          </article>
        </div>
        <div class="pagination"><span>第 {{ page }} / {{ pages }} 页</span><button :disabled="page === 1" @click="page -= 1">上一页</button><button :disabled="page >= pages" @click="page += 1">下一页</button></div>
      </template>
      <div class="source-line"><span>本机真实档案 · {{ rows.length }} 人</span><span>日期初筛命中 {{ dateHits }} 人</span></div>
    </template>
    <div v-if="overlay" class="scrim" @click.self="closeOverlay" @keydown.esc="closeOverlay">
      <div ref="dialog" class="dialog" :class="{ wide: overlay === 'compare' }" role="dialog" aria-modal="true" :aria-label="dialogTitle" tabindex="-1" @keydown.tab="trapFocus">
        <ReviewDetail v-if="overlay === 'detail' && selected" ref="detail" :key="batch + selected.id" :person="selected" :program="program" :batch="batch" :first-tab="firstTab" @close="closeOverlay" @saved="load"/>
        <template v-else-if="overlay === 'compare'"><header class="dialog-head"><h2>人选对比</h2><button aria-label="关闭对比" @click="closeOverlay">×</button></header>
          <p v-if="!compareRows.length" class="blank">在名册中点「＋对比」，可并排查看最多三位教师。</p>
          <div v-else class="compare-grid"><article v-for="row in compareRows" :key="row.id"><h3>{{ row.name }}</h3><p>{{ row.subject }} · {{ row.degree }}</p><span class="pill" :class="row.status">{{ statusText(row) }}</span>
            <p class="compare-highlight">{{ row.highlight || '暂无已归档代表成果' }}</p><div v-for="check in row.checks" :key="check.code" class="compare-line"><b>{{ check.label }} · {{ stateNames[check.state] }}</b><small>{{ check.note || check.source }}</small></div>
            <button class="text-button" @click="inspect(row)">查看材料</button><button class="text-button" @click="toggleCompare(row)">移除</button>
          </article></div>
        </template>
        <template v-else-if="overlay === 'policy'"><header class="dialog-head"><h2>评选依据与名额</h2><button aria-label="关闭评选依据" @click="closeOverlay">×</button></header>
          <div class="policy-body"><p>区级通知 · 宁教函〔2026〕65号</p><div v-for="(rule, code) in program.rules" :key="code"><b>{{ rule[0] }}</b><p>{{ rule[1] }}</p></div>
            <details><summary>查看通知原文</summary><p v-for="paragraph in program.notice" :key="paragraph">{{ paragraph }}</p></details>
            <p>{{ program.priority }} 不同途径的突出成果并列，名额边界由学校审议。</p><p>{{ program.schoolRule }}</p>
            <label>校方确认名额　<select v-model.number="quotaDraft"><option :value="0">待确认</option><option :value="1">1 人</option><option :value="2">2 人</option></select></label>
            <button class="solid-button" @click="saveQuota">保存名额</button><p v-if="notice">{{ notice }}</p>
          </div>
        </template>
      </div>
    </div>
    <p v-if="notice && !overlay" class="toast" role="status">{{ notice }}</p>
  </div>
</template>
<script>
import ReviewDetail from './review-detail.vue';
import { DEFAULT_BATCH, GROUPS, VIEWS, STATE_NAMES, reviewRequest } from './review-api';

const PAGE_SIZE = 12;

export default {
  name: 'SchoolReview',
  components: { ReviewDetail },
  data() {
    return {
      groups: GROUPS, views: VIEWS, stateNames: STATE_NAMES, batch: DEFAULT_BATCH, program: null, programs: [],
      rows: [], view: 'list', group: '', search: '', scope: '', page: 1, selectedId: '', compareIds: [],
      overlay: '', firstTab: 'rules', error: '', loading: true, quota: 0, quotaDraft: 0, notice: '', badPhotos: {}
    };
  },
  computed: {
    buckets() {
      return Object.fromEntries(this.groups.map(group => [group.key, this.rows.filter(row => row.status === group.key)]));
    },
    dateHits() { return this.rows.filter(row => row.dateHit).length; },
    filtered() {
      return (this.group ? this.buckets[this.group] : this.rows).filter(row =>
        (!this.search || (row.name + row.subject).includes(this.search)) &&
        (!this.scope || (this.scope === 'hit' && row.dateHit) || (this.scope === 'near' && row.failed === 1) || (this.scope === 'direct' && row.direct)));
    },
    pages() { return Math.max(1, Math.ceil(this.filtered.length / PAGE_SIZE)); },
    pageRows() { return this.filtered.slice((this.page - 1) * PAGE_SIZE, this.page * PAGE_SIZE); },
    selected() { return this.rows.find(row => row.id === this.selectedId); },
    focusPerson() { return this.pageRows.find(row => row.id === this.selectedId) || this.pageRows[0]; },
    compareRows() { return this.compareIds.map(id => this.rows.find(row => row.id === id)).filter(Boolean); },
    dialogTitle() { return { detail: '教师评审详情', compare: '人选对比', policy: '评选依据与名额' }[this.overlay]; }
  },
  created() { this.load(); },
  methods: {
    async load() {
      this.loading = true;
      this.error = '';
      try {
        const data = await reviewRequest(this.batch);
        this.rows = data.rows;
        this.program = data.program;
        this.programs = data.programs;
        this.quota = data.quota;
        this.page = Math.min(this.page, this.pages);
      } catch (error) {
        this.rows = [];
        this.program = null;
        this.overlay = '';
        this.error = error.message;
      } finally {
        this.loading = false;
      }
    },
    changeBatch() {
      this.group = '';
      this.scope = '';
      this.search = '';
      this.selectedId = '';
      this.compareIds = [];
      this.resetPage();
      this.load();
    },
    statusText(row) { return this.groups.find(item => item.key === row.status).label; },
    brief(row) {
      if (row.status === 'pass') { return '第 ' + row.rank + ' 顺位 · ' + row.recommend; }
      if (row.status === 'fail') { return row.failed + ' 项不符'; }
      return row.dateHit ? '日期初筛命中' : row.pending + ' 项待核';
    },
    reason(row) {
      const blocking = row.checks.find(check => check.state === 'no');
      return blocking ? blocking.label + '　' + (blocking.note || blocking.source) : row.reason || row.path;
    },
    sampleNames(item) {
      const list = this.buckets[item.key];
      return list.length ? list.slice(0, 3).map(row => row.name).join('、') + (list.length > 3 ? ' 等' : '') : item.empty;
    },
    filterGroup(key) {
      this.group = this.group === key ? '' : key;
      this.resetPage();
    },
    resetPage() { this.page = 1; },
    compared(row) { return this.compareIds.includes(row.id); },
    compareLabel(row) { return (this.compared(row) ? '移出对比 ' : '加入对比 ') + row.name; },
    toggleCompare(row) {
      this.notice = '';
      if (this.compared(row)) { this.compareIds = this.compareIds.filter(id => id !== row.id); }
      else if (this.compareIds.length < 3) { this.compareIds.push(row.id); }
      else { this.notice = '已选三人，请先从对比中移除一人。'; }
    },
    inspect(row, tab = 'rules') {
      this.selectedId = row.id;
      this.firstTab = tab;
      this.openOverlay('detail');
    },
    openOverlay(kind) {
      this.notice = '';
      this.quotaDraft = this.quota;
      if (!this.overlay) { this.returnFocus = document.activeElement; }
      this.overlay = kind;
      this.$nextTick(() => this.$refs.dialog?.focus());
    },
    trapFocus(event) {
      const nodes = [...this.$refs.dialog.querySelectorAll('button:not([disabled]), input, select, textarea, summary')].filter(node => node.offsetParent);
      if (!nodes.length) { return; }
      if (event.shiftKey && [nodes[0], this.$refs.dialog].includes(document.activeElement)) {
        event.preventDefault();
        nodes[nodes.length - 1].focus();
      } else if (!event.shiftKey && document.activeElement === nodes[nodes.length - 1]) {
        event.preventDefault();
        nodes[0].focus();
      }
    },
    closeOverlay() {
      if (this.$refs.detail?.busy) { return; }
      if (this.$refs.detail?.dirty && !window.confirm('放弃未保存的修改？')) { return; }
      this.overlay = '';
      this.notice = '';
      this.$nextTick(() => this.returnFocus?.focus());
    },
    async saveQuota() {
      try {
        await reviewRequest(this.batch, '/quota', { quota: this.quotaDraft });
        await this.load();
        this.notice = '学校推荐名额已保存';
      } catch (error) { this.notice = error.message; }
    }
  }
};
</script>
<style scoped src="./review-workspace.css"></style>
