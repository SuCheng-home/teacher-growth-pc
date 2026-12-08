<template>
  <div class="m3-workspace">
    <!-- 总：比例分布色带与快筛栏 -->
    <section class="m3-overview">
      <div class="m3-dist-header">
        <div class="m3-dist-stats">
          <span class="m3-stat-item is-eligible"><i></i>符合条件 <b class="num">{{ evaluation.stats.eligibleCount }}</b> 人</span>
          <span class="m3-stat-item is-near"><i></i>仅差1项 <b class="num">{{ evaluation.stats.nearCount }}</b> 人</span>
          <span class="m3-stat-item is-ineligible"><i></i>多项不符 <b class="num">{{ evaluation.stats.ineligibleCount }}</b> 人</span>
        </div>
        <div class="m3-dist-filters">
          <button type="button" :class="{ active: filter === 'all' }" @click="filter = 'all'">全部</button>
          <button type="button" :class="{ active: filter === 'eligible' }" @click="filter = 'eligible'">仅看符合</button>
          <button type="button" :class="{ active: filter === 'near' }" @click="filter = 'near'">仅看差1项</button>
          <button type="button" :class="{ active: filter === 'ineligible' }" @click="filter = 'ineligible'">多项不符</button>
          <input v-model.trim="keyword" type="text" placeholder="搜索姓名/学科" />
        </div>
      </div>

      <div class="m3-bar-wrap" role="img" aria-label="全校资格分布比例">
        <div
          class="m3-seg is-eligible"
          :style="{ width: pct(evaluation.stats.eligibleCount) }"
          @click="filter = 'eligible'"
        >
          <span v-if="evaluation.stats.eligibleCount">{{ evaluation.stats.eligibleCount }}人</span>
        </div>
        <div
          class="m3-seg is-near"
          :style="{ width: pct(evaluation.stats.nearCount) }"
          @click="filter = 'near'"
        >
          <span v-if="evaluation.stats.nearCount">{{ evaluation.stats.nearCount }}人</span>
        </div>
        <div
          class="m3-seg is-ineligible"
          :style="{ width: pct(evaluation.stats.ineligibleCount) }"
          @click="filter = 'ineligible'"
        >
          <span v-if="evaluation.stats.ineligibleCount">{{ evaluation.stats.ineligibleCount }}人</span>
        </div>
      </div>
    </section>

    <!-- 分：左侧全项资格矩阵 + 右侧实时透视卡 -->
    <section class="m3-split">
      <div class="m3-matrix-card">
        <div class="m3-table-scroll">
          <table class="m3-table">
            <thead>
              <tr>
                <th class="col-name">候选教师</th>
                <th>出生日期</th>
                <th>入职年限</th>
                <th>试用期转正</th>
                <th>师德履职</th>
                <th>教学素质</th>
                <th>发展潜力</th>
                <th class="col-score">评定</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="t in filteredRows"
                :key="t.id"
                class="m3-tr"
                :class="['tier-' + t.tier, { selected: focused && focused.id === t.id }]"
                @click="focusedId = t.id"
              >
                <td class="col-name">
                  <div class="m3-cell-person">
                    <span v-if="t.rank" class="m3-rank-num num" :class="{ top: t.rank <= evaluation.quota }">{{ t.rank }}</span>
                    <span v-else class="m3-tier-dot" :class="'is-' + t.tier"></span>
                    <div>
                      <strong>{{ t.姓名 }}</strong>
                      <small>{{ t.主教学科 }} · {{ t.最高学历.slice(0, 2) }}</small>
                    </div>
                  </div>
                </td>
                <td v-for="chk in t.checks" :key="chk.code" class="col-chk">
                  <span class="m3-cell-pill" :class="'st-' + chk.status">
                    <b>{{ chk.status === 'pass' ? '✓' : '×' }}</b>
                    <i>{{ shortActual(chk) }}</i>
                  </span>
                </td>
                <td class="col-score">
                  <strong class="num" :class="'is-' + t.tier">{{ t.score }}</strong>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- 右侧：候选人实时透视卡 -->
      <aside class="m3-inspector">
        <transition name="sr-stage" mode="out-in">
          <div v-if="focused" :key="focused.id" class="m3-ins-card">
            <header class="m3-ins-head">
              <div>
                <div class="m3-ins-title">
                  <h3>{{ focused.姓名 }}</h3>
                  <span class="sr-badge" :class="'is-' + focused.tier">
                    {{ focused.rank ? `第 ${focused.rank} 顺位` : focused.tierTag }}
                  </span>
                </div>
                <p>{{ focused.主教学科 }} · {{ focused.最高学历 }} · {{ focused.最高学历毕业院校 || '院校待补' }}</p>
              </div>
              <div class="m3-ins-score num">{{ focused.score }}</div>
            </header>

            <div v-if="focused.failedChecks.length" class="m3-ins-gap" :class="'is-' + focused.tier">
              <strong>{{ focused.failedChecks.length === 1 ? '唯一不符项' : `${focused.failedChecks.length} 项不符明细` }}</strong>
              <p v-for="fc in focused.failedChecks" :key="fc.code">
                × {{ fc.label }}：{{ fc.reason }}
              </p>
            </div>
            <div v-else class="m3-ins-pass">
              <strong>全部 6 项条件符合</strong>
              <p>{{ focused.recommendSummary }}</p>
            </div>

            <div class="m3-ins-checks">
              <div v-for="chk in focused.checks" :key="chk.code" class="m3-ins-row" :class="'st-' + chk.status">
                <span class="m3-ins-mark">{{ chk.status === 'pass' ? '✓' : '×' }}</span>
                <div>
                  <b>{{ chk.label }}</b>
                  <small>{{ chk.reason }}</small>
                </div>
              </div>
            </div>

            <div class="m3-ins-actions">
              <button type="button" class="sr-btn-primary" @click="$emit('open-form', focused)">
                生成申报表 (.docx)
              </button>
              <button type="button" class="sr-btn-ghost" @click="$emit('toggle-compare', focused.id)">
                {{ compareIds.includes(focused.id) ? '移出对比' : '＋ 加入对比' }}
              </button>
            </div>
          </div>
        </transition>
      </aside>
    </section>
  </div>
</template>

<script>
export default {
  name: 'ModelCriteriaMatrix',
  props: {
    evaluation: { type: Object, required: true },
    compareIds: { type: Array, default: () => [] }
  },
  data() {
    return {
      filter: 'all',
      keyword: '',
      focusedId: ''
    };
  },
  computed: {
    filteredRows() {
      const base =
        this.filter === 'eligible'
          ? this.evaluation.eligible
          : this.filter === 'near'
            ? this.evaluation.near
            : this.filter === 'ineligible'
              ? this.evaluation.ineligible
              : this.evaluation.all;
      if (!this.keyword) return base;
      const q = this.keyword.toLowerCase();
      return base.filter((t) => `${t.姓名}${t.主教学科}${t.最高学历}`.toLowerCase().includes(q));
    },
    focused() {
      return this.filteredRows.find((t) => t.id === this.focusedId) || this.filteredRows[0] || null;
    }
  },
  watch: {
    'evaluation.program.id'() {
      this.focusedId = (this.evaluation.all[0] && this.evaluation.all[0].id) || '';
    }
  },
  created() {
    if (this.evaluation.all.length) {
      this.focusedId = this.evaluation.all[0].id;
    }
  },
  methods: {
    pct(count) {
      const total = this.evaluation.stats.total || 1;
      return `${Math.round((count / total) * 1000) / 10}%`;
    },
    shortActual(chk) {
      if (chk.code === 'birth' || chk.code === 'entry') return chk.actual;
      if (chk.code === 'regular') return chk.status === 'pass' ? '已转正' : '未转正';
      if (chk.code === 'ethics') return chk.actual;
      if (chk.code === 'merit') return chk.status === 'pass' ? chk.actual.slice(0, 6) : '缺佐证';
      return chk.status === 'pass' ? '具备' : '待补';
    }
  }
};
</script>
