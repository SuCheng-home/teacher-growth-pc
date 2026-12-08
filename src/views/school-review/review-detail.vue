<template>
  <section class="detail-panel" aria-label="教师评审详情">
    <header class="detail-head">
      <div><h2>{{ person.name }}</h2><p>{{ person.subject }}　{{ person.degree || '学历未录入' }}</p></div>
      <button class="close-button" aria-label="关闭详情" @click="$emit('close')">×</button>
    </header>
    <nav class="detail-tabs">
      <button v-for="item in tabs" :key="item.key" :class="{ chosen: tab === item.key }" @click="tab = item.key">{{ item.label }}</button>
    </nav>
    <p v-if="message" role="status" class="feedback">{{ message }}</p>
    <div v-if="!detail" class="note">{{ loading ? '正在读取档案…' : '档案尚未载入' }}</div>
    <template v-else>
      <div v-show="tab === 'rules'" class="detail-body">
        <article v-for="check in person.checks" :key="check.code" class="check-line">
          <div class="line-top"><b>{{ check.label }}</b><span :class="'result ' + check.state">{{ stateNames[check.state] }}</span></div>
          <p>{{ check.note || check.source }}</p>
          <details>
            <summary>依据与核实</summary>
            <blockquote>{{ check.rule }}</blockquote>
            <p>档案记录　{{ check.source }}</p>
            <label>复核结果<select v-model="draft.checks[check.code].state" @change="dirty = true">
              <option value="">采用档案判断</option><option value="yes">符合</option><option value="no">不符合</option><option value="wait">待核实</option>
            </select></label>
            <template v-if="draft.checks[check.code].state">
              <template v-if="check.code === 'merit' && draft.checks.merit.state === 'yes'">
                <label>核实途径<select v-model="draft.checks.merit.path" @change="dirty = true"><option value="">请选择</option><option v-for="path in program.paths" :key="path">{{ path }}</option></select></label>
                <label>成果层级<select v-model="draft.checks.merit.level" @change="dirty = true"><option value="">未载明</option><option v-for="item in levels" :key="item">{{ item }}</option></select></label>
                <label v-if="draft.checks.merit.path === program.paths[2]">班级教学质量依据<textarea v-model.trim="draft.checks.merit.classEvidence" rows="2" placeholder="填写对应班级及核实材料" @input="dirty = true"></textarea></label>
                <label>奖次<select v-model="draft.checks.merit.prize" @change="dirty = true"><option value="">未载明</option><option v-for="item in prizes" :key="item">{{ item }}</option></select></label>
              </template>
              <label>核实依据<textarea v-model.trim="draft.checks[check.code].note" rows="2" maxlength="2500" placeholder="填写材料名称和核实结论" @input="dirty = true"></textarea></label>
            </template>
          </details>
        </article>
      </div>
      <div v-show="tab === 'evidence'" class="detail-body">
        <p class="note">勾选拟写入申报表的成果（{{ detail.evidence.length - draft.excluded.length }} / {{ detail.evidence.length }}）</p>
        <p v-if="!detail.evidence.length" class="note">档案暂无可填入的成果记录。</p>
        <label v-for="record in detail.evidence" :key="record.id" class="evidence-item">
          <input type="checkbox" :checked="!draft.excluded.includes(record.id)" @change="toggleRecord(record.id)">
          <span><b>{{ record.title }}</b><small>{{ [record.time, record.level, record.prize, record.unit].filter(Boolean).join(' · ') }}</small><small>来源　{{ record.sources.join('、') }}</small>
            <small v-if="!record.attachments.length">未附证明</small>
            <small v-for="(file, index) in record.attachments" :key="index"><a v-if="file.url" :href="file.url" target="_blank" rel="noopener noreferrer" @click.stop>{{ file.name }} ↗</a><span v-else>{{ file.name }} · 需在原档案系统查看</span></small>
          </span>
        </label>
      </div>
      <div v-show="tab === 'form'" class="detail-body">
        <h3>培育对象推荐申报表</h3>
        <p class="note">未填写 {{ missing.length }} 项{{ missing.length ? '　' + missing.join('、') : '' }}</p>
        <details open><summary>封面与基本情况</summary><div class="field-grid">
          <label v-for="(val, key) in draft.fields" :key="key">{{ key }}<input v-model.trim="draft.fields[key]" maxlength="200" placeholder="待补充" @input="dirty = true"></label>
        </div></details>
        <details><summary>主要学习经历（本科以来）　{{ draft.education.length }} 条</summary>
          <div v-for="(line, index) in draft.education" :key="index" class="history-line">
            <label v-for="(column, col) in educationCols" :key="column">{{ column }}<input v-model="line[col]" maxlength="200" @input="dirty = true"></label>
            <button @click="removeEducation(index)">移除此段</button>
          </div>
          <button @click="addEducation">＋ 添加学习经历</button>
        </details>
        <details><summary>就读期间的主要奖项、论文及毕业论文评价</summary>
          <label>高中以来的已核实材料<textarea v-model.trim="draft.studentWork" rows="4" maxlength="8000" @input="dirty = true"></textarea></label>
          <button v-if="studyEvidence" @click="useStudyEvidence">采用已核实的{{ draft.checks.merit.path }}依据</button>
        </details>
        <details v-for="(rows, key) in detail.groups" :key="key">
          <summary>{{ detail.labels[key] }}　{{ previewRows(key).length }} 条</summary>
          <p v-if="!previewRows(key).length" class="note">暂无记录</p>
          <p v-for="(row, index) in previewRows(key)" :key="index" class="preview-line">{{ row }}</p>
        </details>
        <details v-for="entry in program.narratives" :key="entry[0]"><summary>{{ entry[1] }}</summary>
          <label>{{ textLimits[entry[0]] }}<textarea v-model="draft.texts[entry[0]]" rows="5" :maxlength="entry[2] || 12000" placeholder="填写本人或推荐人已确认的正文" @input="dirty = true"></textarea></label>
        </details>
        <p v-for="warning in narrativeWarnings" :key="warning" class="note">{{ warning }}</p>
        <p class="note">照片、签名、公章及公示日期请在原表中补充。</p>
      </div>
      <footer class="detail-foot">
        <button class="quiet-button" :disabled="busy || !dirty" @click="save(false)">{{ dirty ? '保存修改' : '已保存' }}</button>
        <button class="solid-button" :disabled="busy" @click="tab === 'form' ? save(true) : tab = 'form'">{{ tab === 'form' ? '下载申报表' : '预览申报表' }}</button>
      </footer>
    </template>
  </section>
</template>

<script>
import { reviewRequest, STATE_NAMES } from './review-api';

export default {
  name: 'ReviewDetail',
  props: {
    person: { type: Object, required: true },
    program: { type: Object, required: true },
    batch: { type: String, required: true },
    firstTab: { type: String, default: 'rules' }
  },
  data() {
    return {
      tabs: [{ key: 'rules', label: '资格核实' }, { key: 'evidence', label: '档案成果' }, { key: 'form', label: '申报表' }],
      educationCols: ['起止时间', '学校', '所学专业', '学业成绩'],
      levels: ['国家级', '省级', '市级', '区级', '校级'], prizes: ['特等奖', '一等奖', '二等奖', '三等奖'],
      textLimits: { case: '1500 字以内', plan: '2000 字以内', mentor: '不少于 500 字', principal: '不少于 300 字' },
      stateNames: STATE_NAMES, tab: this.firstTab, detail: null, draft: null, dirty: false, busy: false, loading: true, message: ''
    };
  },
  computed: {
    narrativeWarnings() {
      return this.program.narratives.filter(([key]) => !this.draft.texts[key] ||
        (key === 'mentor' && this.draft.texts[key].trim().length < 500) ||
        (key === 'principal' && this.draft.texts[key].trim().length < 300))
        .map(([key, label]) => label + (this.draft.texts[key] ? ' · 字数待补足' : ' · 待填写'));
    },
    studyEvidence() {
      const merit = this.draft.checks.merit;
      return merit.state === 'yes' && this.program.paths.slice(0, 2).includes(merit.path) && merit.note;
    },
    missing() {
      return Object.keys(this.draft.fields).filter(key => !this.draft.fields[key]);
    },
    resource() {
      return '/teachers/' + this.person.id;
    }
  },
  created() {
    this.load();
  },
  methods: {
    async load() {
      try {
        const detail = await reviewRequest(this.batch, this.resource);
        const saved = detail.review;
        const checks = {};
        this.person.checks.forEach(check => {
          checks[check.code] = { state: '', note: '', path: '', level: '', prize: '', classEvidence: '', ...(saved.checks || {})[check.code] };
        });
        this.draft = { checks, education: detail.education, studentWork: saved.studentWork || '', fields: { ...detail.fields }, texts: { case: '', plan: '', mentor: '', principal: '', ...saved.texts }, excluded: [...(saved.excluded || [])], revision: saved.revision || 0 };
        this.detail = detail;
      } catch (error) {
        this.message = error.message;
      } finally {
        this.loading = false;
      }
    },
    addEducation() {
      this.draft.education.push(['', '', '', '']);
      this.dirty = true;
    },
    removeEducation(index) {
      this.draft.education.splice(index, 1);
      this.dirty = true;
    },
    useStudyEvidence() {
      this.draft.studentWork = [this.draft.studentWork, this.studyEvidence].filter(Boolean).join('\n');
      this.dirty = true;
    },
    toggleRecord(id) {
      this.draft.excluded = this.draft.excluded.includes(id) ? this.draft.excluded.filter(value => value !== id) : [...this.draft.excluded, id];
      this.dirty = true;
    },
    previewRows(key) {
      if (['teaching', 'management'].includes(key)) {
        return this.detail.groups[key].map(row => row.filter(Boolean).join('　'));
      }
      return this.detail.evidence.filter(record => record.cat === key && !this.draft.excluded.includes(record.id))
        .map(record => [record.time, record.title, record.level, record.prize, record.unit].filter(Boolean).join('　'));
    },
    async save(download) {
      this.busy = true;
      this.message = '';
      try {
        if (this.dirty) {
          const checks = Object.fromEntries(Object.entries(this.draft.checks).filter(([, item]) => item.state));
          const fields = Object.fromEntries(Object.entries(this.draft.fields).filter(([key, val]) => val !== this.detail.baseFields[key]));
          await reviewRequest(this.batch, this.resource, { ...this.draft, fields, checks });
          this.draft.revision += 1;
          this.dirty = false;
          this.$emit('saved');
          this.message = '核实记录已保存';
        }
        if (download) {
          const response = await fetch('/school-review-api/' + this.batch + this.resource + '/form');
          if (!response.ok || !response.headers.get('content-type')?.includes('wordprocessingml')) {
            throw new Error('生成申报表失败，请重新读取本机档案。');
          }
          const url = URL.createObjectURL(await response.blob());
          const link = document.createElement('a');
          link.href = url;
          link.download = this.person.name + '－培育对象推荐申报表.docx';
          link.click();
          setTimeout(() => URL.revokeObjectURL(url), 30000);
          this.message = '申报表已生成';
        }
      } catch (error) {
        this.message = error.message;
      } finally {
        this.busy = false;
      }
    }
  }
};
</script>

<style scoped src="./review-detail.css"></style>
