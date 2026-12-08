<template>
  <div class="m2-board">
    <!-- 总：三段式梯队总览卡 -->
    <section class="m2-tier-cards">
      <button
        type="button"
        class="m2-tier-card is-eligible"
        :class="{ active: activeTier === 'eligible' }"
        @click="toggleTier('eligible')"
      >
        <div class="m2-tc-head">
          <span class="m2-tc-title">符合全部条件</span>
          <span class="m2-tc-tag">拟推荐 {{ evaluation.quota }} 人</span>
        </div>
        <div class="m2-tc-num-row">
          <strong class="num">{{ evaluation.stats.eligibleCount }}</strong>
          <span>人</span>
          <em class="m2-tc-sub">其中研究生 {{ evaluation.stats.graduateEligibleCount }} 人</em>
        </div>
        <div class="m2-tc-names">
          <span v-for="t in evaluation.eligible.slice(0, 4)" :key="t.id" class="m2-name-chip is-eligible">
            {{ t.rank }}. {{ t.姓名 }}
          </span>
        </div>
      </button>

      <button
        type="button"
        class="m2-tier-card is-near"
        :class="{ active: activeTier === 'near' }"
        @click="toggleTier('near')"
      >
        <div class="m2-tc-head">
          <span class="m2-tc-title">接近达标（仅差1项）</span>
          <span class="m2-tc-tag">可核实补录</span>
        </div>
        <div class="m2-tc-num-row">
          <strong class="num">{{ evaluation.stats.nearCount }}</strong>
          <span>人</span>
          <em class="m2-tc-sub">单点缺失，辅助核查</em>
        </div>
        <div class="m2-tc-names">
          <span v-for="t in evaluation.near.slice(0, 4)" :key="t.id" class="m2-name-chip is-near">
            {{ t.姓名 }}·差{{ t.failedChecks[0].shortLabel }}
          </span>
        </div>
      </button>

      <button
        type="button"
        class="m2-tier-card is-ineligible"
        :class="{ active: activeTier === 'ineligible' }"
        @click="toggleTier('ineligible')"
      >
        <div class="m2-tc-head">
          <span class="m2-tc-title">暂不符合（多项不符）</span>
          <span class="m2-tc-tag">2项及以上不符</span>
        </div>
        <div class="m2-tc-num-row">
          <strong class="num">{{ evaluation.stats.ineligibleCount }}</strong>
          <span>人</span>
          <em class="m2-tc-sub">全校共初筛 {{ evaluation.stats.total }} 人</em>
        </div>
        <div class="m2-tc-names">
          <span v-for="t in evaluation.ineligible.slice(0, 4)" :key="t.id" class="m2-name-chip is-ineligible">
            {{ t.姓名 }}（{{ t.failedChecks.length }}项）
          </span>
        </div>
      </button>
    </section>

    <!-- 分（上）：系统优先推荐领奖席 -->
    <section v-if="evaluation.recommended.length" class="m2-podium">
      <div class="m2-section-bar">
        <h3>按文件侧重优先推荐（名额 {{ evaluation.quota }} 人）</h3>
        <span class="m2-priority-rule">{{ evaluation.program.priorityNote }}</span>
      </div>
      <div class="m2-podium-grid">
        <article
          v-for="(t, idx) in evaluation.recommended"
          :key="t.id"
          class="m2-podium-card"
          :style="{ animationDelay: (idx * 70) + 'ms' }"
        >
          <div class="m2-podium-left">
            <div class="m2-medal num">第 {{ t.rank }} 顺位</div>
            <div class="m2-podium-who">
              <strong>{{ t.姓名 }}</strong>
              <span>{{ t.主教学科 }} · {{ t.最高学历 }} · {{ t.参加工作时间 }}入职</span>
            </div>
          </div>
          <p class="m2-podium-reason">{{ t.recommendSummary }}</p>
          <div class="m2-podium-foot">
            <div class="m2-podium-pills">
              <span v-for="p in t.meritPaths" :key="p.key" class="m2-merit-pill">{{ p.label }}</span>
            </div>
            <div class="m2-podium-actions">
              <span class="m2-podium-score num">{{ t.score }} 分</span>
              <button type="button" class="sr-btn-primary sm" @click="$emit('open-form', t)">生成申报表 ↗</button>
            </div>
          </div>
        </article>
      </div>
    </section>

    <!-- 分（下）：全校结构化评议清单（6格资格条码 + 点击展开不符详情） -->
    <section class="m2-list-card">
      <div class="m2-list-toolbar">
        <div class="m2-tabs">
          <button type="button" :class="{ active: activeTier === 'all' }" @click="activeTier = 'all'">
            全部（{{ evaluation.stats.total }}）
          </button>
          <button type="button" :class="{ active: activeTier === 'eligible' }" @click="activeTier = 'eligible'">
            符合条件（{{ evaluation.stats.eligibleCount }}）
          </button>
          <button type="button" :class="{ active: activeTier === 'near' }" @click="activeTier = 'near'">
            仅差1项（{{ evaluation.stats.nearCount }}）
          </button>
          <button type="button" :class="{ active: activeTier === 'ineligible' }" @click="activeTier = 'ineligible'">
            多项不符（{{ evaluation.stats.ineligibleCount }}）
          </button>
        </div>
        <div class="m2-search-box">
          <input v-model.trim="keyword" type="text" placeholder="搜索教师姓名、学科…" />
        </div>
      </div>

      <div class="m2-rows">
        <div v-if="!filteredList.length" class="sr-empty-box">暂无符合筛选条件的教师</div>
        <div
          v-for="t in filteredList"
          :key="t.id"
          class="m2-row-wrap"
          :class="['tier-' + t.tier, { expanded: expandedId === t.id }]"
        >
          <div class="m2-row" @click="toggleExpand(t.id)">
            <div class="m2-col-rank">
              <span v-if="t.rank" class="m2-rank-badge num" :class="{ top: t.rank <= evaluation.quota }">
                {{ t.rank }}
              </span>
              <span v-else class="m2-status-dot" :class="'is-' + t.tier"></span>
            </div>

            <div class="m2-col-person">
              <div class="m2-person-top">
                <strong>{{ t.姓名 }}</strong>
                <span class="sr-badge" :class="'is-' + t.tier">{{ t.tierTag }}</span>
                <span v-if="t.isGraduate" class="m2-grad-chip">{{ t.最高学历.slice(0, 2) }}</span>
              </div>
              <span class="m2-person-sub">{{ t.主教学科 }} · {{ t.出生日期.slice(0, 7) }}生 · {{ t.参加工作时间 }}入职</span>
            </div>

            <!-- 6格资格条码 -->
            <div class="m2-col-barcode">
              <span
                v-for="chk in t.checks"
                :key="chk.code"
                class="m2-code-cell"
                :class="'st-' + chk.status"
                :title="`${chk.label}：${chk.reason}`"
              >
                {{ chk.shortLabel }}
              </span>
            </div>

            <div class="m2-col-summary">
              <span v-if="t.failedChecks.length" class="m2-fail-text">
                不符：{{ t.failedChecks.map(f => `${f.label}（${f.actual}）`).join('、') }}
              </span>
              <span v-else class="m2-pass-text">{{ t.recommendSummary }}</span>
            </div>

            <div class="m2-col-score">
              <strong class="num">{{ t.score }}</strong>
              <div class="m2-mini-bar">
                <div class="m2-mini-fill" :class="'is-' + t.tier" :style="{ width: t.score + '%' }"></div>
              </div>
            </div>

            <div class="m2-col-act" @click.stop>
              <button
                type="button"
                class="sr-btn-ghost sm"
                @click="$emit('toggle-compare', t.id)"
              >{{ compareIds.includes(t.id) ? '已对比' : '＋对比' }}</button>
              <button
                type="button"
                class="sr-btn-primary sm"
                @click="$emit('open-form', t)"
              >申报表</button>
            </div>
          </div>

          <!-- 点击行平滑展开：逐项条件透视 -->
          <transition name="sr-expand">
            <div v-if="expandedId === t.id" class="m2-row-detail">
              <div class="m2-detail-grid">
                <div
                  v-for="chk in t.checks"
                  :key="chk.code"
                  class="m2-detail-cell"
                  :class="'st-' + chk.status"
                >
                  <div class="m2-dc-head">
                    <b>{{ chk.label }}</b>
                    <span>{{ chk.status === 'pass' ? '✓ 符合' : '× 不符' }}</span>
                  </div>
                  <p>{{ chk.reason }}</p>
                  <small>文件要求：{{ chk.requirement }}</small>
                </div>
              </div>
            </div>
          </transition>
        </div>
      </div>
    </section>

    <!-- 总（底）：汇总决策条 -->
    <footer class="m2-summary-bar">
      <div class="m2-sum-left">
        <strong>初筛结论汇总</strong>
        <span>
          全校 {{ evaluation.stats.total }} 人中，<b>{{ evaluation.stats.eligibleCount }} 人完全符合</b>，
          <b>{{ evaluation.stats.nearCount }} 人仅差1项</b>；按文件侧重已锁定前 {{ evaluation.quota }} 位优先人选：
          <b>{{ evaluation.recommended.map(r => r.姓名).join('、') || '暂无' }}</b>
        </span>
      </div>
      <div class="m2-sum-right">
        <button
          v-for="rec in evaluation.recommended"
          :key="rec.id"
          type="button"
          class="sr-btn-ghost sm"
          @click="$emit('open-form', rec)"
        >
          {{ rec.姓名 }}申报表 ↗
        </button>
      </div>
    </footer>
  </div>
</template>

<script>
export default {
  name: 'ModelTierBoard',
  props: {
    evaluation: { type: Object, required: true },
    compareIds: { type: Array, default: () => [] }
  },
  data() {
    return {
      activeTier: 'all',
      keyword: '',
      expandedId: ''
    };
  },
  computed: {
    filteredList() {
      const base =
        this.activeTier === 'eligible'
          ? this.evaluation.eligible
          : this.activeTier === 'near'
            ? this.evaluation.near
            : this.activeTier === 'ineligible'
              ? this.evaluation.ineligible
              : this.evaluation.all;
      if (!this.keyword) return base;
      const q = this.keyword.toLowerCase();
      return base.filter((t) => `${t.姓名}${t.主教学科}${t.最高学历}`.toLowerCase().includes(q));
    }
  },
  methods: {
    toggleTier(tier) {
      this.activeTier = this.activeTier === tier ? 'all' : tier;
    },
    toggleExpand(id) {
      this.expandedId = this.expandedId === id ? '' : id;
    }
  }
};
</script>
