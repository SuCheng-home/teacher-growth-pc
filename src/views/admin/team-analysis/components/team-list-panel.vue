<template>
  <section class="card teacher-detail">
    <div class="card-head">
      <h2 id="team-teacher-detail"><i data-lucide="list"></i>教师明细</h2>
      <span class="side">{{ teacherList.length }} 人</span>
    </div>
    <div v-if="listRows.length" class="detail-frame">
      <table class="detail-table" :class="{ grouped: grouped }" aria-labelledby="team-teacher-detail">
        <thead>
          <tr>
            <th scope="col">姓名</th>
            <th v-for="dim in archiveColumns" :key="'a-' + dim.key" scope="col">{{ dim.label }}</th>
            <th v-for="dim in dimensions" :key="'d-' + dim.key" class="metric" scope="col">{{ dim.title }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, index) in listRows" :key="index">
            <th scope="row" class="teacher-name">{{ row.name }}</th>
            <td v-for="dim in archiveColumns" :key="'a-' + dim.key">
              <span class="field-label" aria-hidden="true">{{ dim.label }}</span>{{ row.archives[dim.key] || '—' }}
            </td>
            <td v-for="(dim, di) in dimensions" :key="'d-' + dim.key" class="metric" :class="{ 'first-metric': di === 0 }">
              <span class="field-label" aria-hidden="true">{{ dim.title }}</span>
              <template v-if="row.metrics[di]">
                <b v-if="row.metrics[di].score != null">{{ row.metrics[di].score }}<small class="unit">分</small></b>
                <span class="metric-detail">
                  <span v-if="row.metrics[di].rank != null">第{{ row.metrics[di].rank }}名</span>
                  <span v-if="row.metrics[di].ratio != null">超过{{ row.metrics[di].ratio }}%</span>
                </span>
              </template>
              <template v-else>—</template>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <div v-else class="empty-tip">当前条件下没有命中的教师。</div>
    <div v-if="teacherList.length > page.pageSize" class="card-foot">
      <el-pagination
        small
        layout="prev, pager, next"
        :current-page="page.currentPage"
        :page-size="page.pageSize"
        :total="teacherList.length"
        @current-change="handlePageChange"
      />
    </div>
    <div v-if="listRows.length" class="note"><i data-lucide="shield-check"></i><span>档案字段取自本次教师数据。维度名次与分位均以当前对比组为范围。校管理员查看个人明细将全程留痕。</span></div>
  </section>
</template>

<script>
import { archiveValueOf, archiveTextOf, dimensionKey } from '../analysis-helper';
import { computedFieldValue } from '@/utils/archive';

const PAGE_SIZE = 20;

function numericValue(value) {
  if (typeof value !== 'number' && (typeof value !== 'string' || !value.trim())) return null;
  return Number.isFinite(Number(value)) ? Number(value) : null;
}

export default {
  name: 'TeamListPanel',
  props: {
    teacherList: { type: Array, default: () => [] },
    dims: { type: Array, default: () => [] }
  },
  data() {
    return { page: { currentPage: 1, pageSize: PAGE_SIZE }, availableWidth: 0 };
  },
  computed: {
    allRows() {
      return this.teacherList.map(row => {
        const archives = {};
        for (const dim of this.dims) archives[dim.key] = this.archiveCellText(row, dim);
        const metrics = new Map();
        for (const item of row.dimensionDataList || []) {
          if (!item?.dimensionTitle) continue;
          const score = numericValue(item.score);
          const rank = numericValue(item.rankNo);
          const ratio = numericValue(item.ratio);
          if (score == null && rank == null && ratio == null) continue;
          metrics.set(dimensionKey(item), { title: item.dimensionTitle, score, rank, ratio: ratio?.toFixed(1) });
        }
        return { name: row.userName || '—', archives, metrics };
      });
    },
    archiveColumns() {
      return this.dims.filter(dim => this.allRows.some(row => row.archives[dim.key] !== ''));
    },
    dimensions() {
      const columns = new Map();
      for (const row of this.allRows) {
        for (const [key, item] of row.metrics) columns.set(key, item.title);
      }
      return Array.from(columns, ([key, title]) => ({ key, title }));
    },
    listRows() {
      const start = (this.page.currentPage - 1) * this.page.pageSize;
      return this.allRows.slice(start, start + this.page.pageSize).map(row => ({
        ...row, metrics: this.dimensions.map(dim => row.metrics.get(dim.key))
      }));
    },
    grouped() {
      // 每列保留完整姓名、表头和分位所需的最小阅读宽度。列数随当前接口结果变化。
      const minTableWidth = 62 + this.archiveColumns.length * 62 + this.dimensions.length * 78;
      return this.availableWidth < minTableWidth;
    }
  },
  watch: {
    teacherList() { this.page.currentPage = 1; }
  },
  mounted() {
    this.resizeObserver = new ResizeObserver(([entry]) => {
      this.availableWidth = entry.contentRect.width;
    });
    this.resizeObserver.observe(this.$el);
  },
  beforeDestroy() {
    this.resizeObserver.disconnect();
  },
  methods: {
    handlePageChange(currentPage) { this.page.currentPage = currentPage; },
    archiveCellText(row, dim) {
      const value = archiveValueOf(row, dim);
      if (value == null || value === '' || (Array.isArray(value) && !value.length)) return '';
      const text = dim.field && computedFieldValue(dim.field, value, '');
      return text || archiveTextOf(row, dim);
    }
  }
};
</script>

<style scoped>
.detail-frame { border: 1px solid var(--line); border-radius: 9px; overflow: hidden; }
.detail-table { width: 100%; border-collapse: collapse; color: var(--ink); font-size: 14px; line-height: 1.45; }
.detail-table th, .detail-table td { padding: 7px 5px; text-align: left; overflow-wrap: anywhere; vertical-align: middle; }
.detail-table thead th { background: #f7f8f9; color: var(--muted); font-size: 13px; font-weight: 600; }
.detail-table tbody tr { border-top: 1px solid var(--line-soft); }
.detail-table tbody tr:hover { background: #f8fafc; }
.detail-table .teacher-name { font-weight: 600; }
.detail-table .metric { text-align: right; font-variant-numeric: tabular-nums; }
.detail-table .first-metric { border-left: 1px solid var(--line-soft); }
.metric-detail { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 0 5px; font-size: 12px; color: var(--muted); }
.metric-detail span { white-space: nowrap; }
.unit { margin-left: 2px; font-size: 11px; font-weight: 400; }
.field-label { display: none; }
.card-foot { display: flex; justify-content: flex-end; margin-top: 14px; }

.grouped, .grouped tbody { display: block; }
.grouped thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
.grouped tbody tr {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(min(88px, 100%), 1fr));
  gap: 8px 12px; padding: 12px 14px;
}
.grouped tbody tr:first-child { border-top: 0; }
.grouped .teacher-name { grid-column: 1 / -1; font-size: 15px; }
.grouped th, .grouped td { min-width: 0; padding: 0; text-align: left; }
.grouped .metric { border-top: 1px solid var(--line-soft); padding-top: 5px; text-align: left; }
.grouped .first-metric { grid-column-start: 1; border-left: 0; }
.grouped .metric-detail { justify-content: flex-start; }
.grouped .field-label { display: block; font-size: 12px; color: var(--muted); }
</style>
