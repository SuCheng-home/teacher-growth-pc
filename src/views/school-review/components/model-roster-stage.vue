<template>
  <div class="m1-arena">
    <!-- 总：顶部推荐席位与三档计数带 -->
    <section class="m1-command">
      <div class="m1-slots">
        <div
          v-for="(slot, idx) in seatList"
          :key="'seat-' + idx"
          class="m1-slot"
          :class="{ filled: Boolean(slot), active: slot && activeTeacher && slot.id === activeTeacher.id }"
          @click="slot && selectTeacher(slot)"
        >
          <span class="m1-slot-num">席位 {{ idx + 1 }}</span>
          <template v-if="slot">
            <div class="m1-slot-main">
              <strong>{{ slot.姓名 }}</strong>
              <span>{{ slot.主教学科 }} · {{ slot.最高学历 }}</span>
            </div>
            <span class="m1-slot-score num">{{ slot.score }}</span>
            <button
              type="button"
              class="m1-slot-form"
              title="生成申报表"
              @click.stop="$emit('open-form', slot)"
            >申报表 ↗</button>
          </template>
          <div v-else class="m1-slot-empty">待点选推荐人选</div>
        </div>
      </div>

      <div class="m1-counters">
        <button
          type="button"
          class="m1-counter is-all"
          :class="{ active: tierFilter === 'all' }"
          @click="tierFilter = 'all'"
        >
          <b class="num">{{ evaluation.stats.total }}</b>
          <span>全校初筛</span>
        </button>
        <button
          type="button"
          class="m1-counter is-eligible"
          :class="{ active: tierFilter === 'eligible' }"
          @click="tierFilter = 'eligible'"
        >
          <b class="num">{{ evaluation.stats.eligibleCount }}</b>
          <span>符合条件</span>
        </button>
        <button
          type="button"
          class="m1-counter is-near"
          :class="{ active: tierFilter === 'near' }"
          @click="tierFilter = 'near'"
        >
          <b class="num">{{ evaluation.stats.nearCount }}</b>
          <span>仅差1项</span>
        </button>
        <button
          type="button"
          class="m1-counter is-ineligible"
          :class="{ active: tierFilter === 'ineligible' }"
          @click="tierFilter = 'ineligible'"
        >
          <b class="num">{{ evaluation.stats.ineligibleCount }}</b>
          <span>多项不符</span>
        </button>
      </div>
    </section>

    <!-- 分：左侧点将花名册 + 右侧主将检阅台 -->
    <section class="m1-split">
      <div class="m1-roster-pane">
        <div class="m1-search-row">
          <input v-model.trim="keyword" type="text" placeholder="检索姓名、学科或学历…" />
          <span class="m1-hit-count num">{{ visibleCount }} 人</span>
        </div>

        <div class="m1-roster-scroll">
          <!-- 梯队一：符合条件 -->
          <div v-if="showEligible && filteredEligible.length" class="m1-band">
            <div class="m1-band-head is-eligible">
              <span class="m1-band-dot"></span>
              <strong>符合条件 · 择优排序</strong>
              <span class="num">{{ filteredEligible.length }} 人</span>
            </div>
            <div class="m1-tile-grid">
              <button
                v-for="(t, i) in filteredEligible"
                :key="t.id"
                type="button"
                class="m1-tile is-eligible"
                :class="{
                  selected: activeTeacher && activeTeacher.id === t.id,
                  locked: isLocked(t.id),
                  'is-top': t.rank <= evaluation.quota
                }"
                :style="{ animationDelay: (i * 35) + 'ms' }"
                @click="selectTeacher(t)"
              >
                <div class="m1-tile-top">
                  <span class="m1-rank-tag num">0{{ t.rank }}</span>
                  <span v-if="isLocked(t.id)" class="m1-lock-pill">已锁定</span>
                  <span v-else-if="t.isGraduate" class="m1-deg-pill">{{ t.最高学历.slice(0, 2) }}</span>
                </div>
                <div class="m1-crest">{{ t.姓名.slice(0, 1) }}</div>
                <strong class="m1-tile-name">{{ t.姓名 }}</strong>
                <span class="m1-tile-sub">{{ t.主教学科 }} · <b class="num">{{ t.score }}</b>分</span>
              </button>
            </div>
          </div>

          <!-- 梯队二：仅差1项 -->
          <div v-if="showNear && filteredNear.length" class="m1-band">
            <div class="m1-band-head is-near">
              <span class="m1-band-dot"></span>
              <strong>接近达标 · 仅差 1 项</strong>
              <span class="num">{{ filteredNear.length }} 人</span>
            </div>
            <div class="m1-tile-grid">
              <button
                v-for="(t, i) in filteredNear"
                :key="t.id"
                type="button"
                class="m1-tile is-near"
                :class="{ selected: activeTeacher && activeTeacher.id === t.id }"
                :style="{ animationDelay: (i * 35) + 'ms' }"
                @click="selectTeacher(t)"
              >
                <div class="m1-tile-top">
                  <span class="m1-gap-pill">差{{ t.failedChecks[0].shortLabel }}</span>
                  <span v-if="t.isGraduate" class="m1-deg-pill">{{ t.最高学历.slice(0, 2) }}</span>
                </div>
                <div class="m1-crest is-near">{{ t.姓名.slice(0, 1) }}</div>
                <strong class="m1-tile-name">{{ t.姓名 }}</strong>
                <span class="m1-tile-sub">{{ t.主教学科 }} · <b class="num">{{ t.score }}</b>分</span>
              </button>
            </div>
          </div>

          <!-- 梯队三：多项不符 -->
          <div v-if="showIneligible && filteredIneligible.length" class="m1-band">
            <div class="m1-band-head is-ineligible">
              <span class="m1-band-dot"></span>
              <strong>暂不符合 · 多项不符</strong>
              <span class="num">{{ filteredIneligible.length }} 人</span>
            </div>
            <div class="m1-tile-grid">
              <button
                v-for="t in filteredIneligible"
                :key="t.id"
                type="button"
                class="m1-tile is-ineligible"
                :class="{ selected: activeTeacher && activeTeacher.id === t.id }"
                @click="selectTeacher(t)"
              >
                <div class="m1-tile-top">
                  <span class="m1-fail-pill">{{ t.failedChecks.length }}项不符</span>
                </div>
                <div class="m1-crest is-ineligible">{{ t.姓名.slice(0, 1) }}</div>
                <strong class="m1-tile-name">{{ t.姓名 }}</strong>
                <span class="m1-tile-sub">{{ t.主教学科 }}</span>
              </button>
            </div>
          </div>

          <div v-if="visibleCount === 0" class="sr-empty-box">未检索到匹配的教师档案</div>
        </div>
      </div>

      <!-- 右侧：主将检阅台 -->
      <div class="m1-stage-pane">
        <transition name="sr-stage" mode="out-in">
          <article v-if="activeTeacher" :key="activeTeacher.id" class="m1-stage-card">
            <header class="m1-stage-head">
              <div class="m1-stage-identity">
                <div class="m1-stage-avatar" :class="'is-' + activeTeacher.tier">
                  {{ activeTeacher.姓名.slice(0, 1) }}
                </div>
                <div>
                  <div class="m1-stage-name-row">
                    <h2>{{ activeTeacher.姓名 }}</h2>
                    <span class="sr-badge" :class="'is-' + activeTeacher.tier">
                      {{ activeTeacher.rank ? `符合条件 · 第 ${activeTeacher.rank} 顺位` : activeTeacher.tierTag }}
                    </span>
                    <span v-if="activeTeacher.isGraduate" class="m1-grad-badge">研究生优先</span>
                  </div>
                  <p class="m1-stage-meta">
                    {{ activeTeacher.主教学科 }} · {{ activeTeacher.最高学历 }}（{{ activeTeacher.最高学历毕业院校 || '院校待补' }}） · {{ activeTeacher.现专业技术职称名称 || '未定级' }} · {{ activeTeacher.政治面貌 }}
                  </p>
                </div>
              </div>

              <div class="m1-stage-score-box">
                <span class="m1-score-label">综合评定</span>
                <strong class="m1-score-big num">{{ activeTeacher.score }}</strong>
              </div>
            </header>

            <!-- 若存在不符项：置顶高亮阻断诊断卡 -->
            <div v-if="activeTeacher.failedChecks.length" class="m1-blocker-alert" :class="'is-' + activeTeacher.tier">
              <strong>
                {{ activeTeacher.tier === 'near' ? '距离达标仅差 1 项条件' : `共有 ${activeTeacher.failedChecks.length} 项硬性条件未满足` }}
              </strong>
              <ul>
                <li v-for="fc in activeTeacher.failedChecks" :key="fc.code">
                  <b>{{ fc.label }}</b>：{{ fc.reason }}（要求：{{ fc.requirement }}）
                </li>
              </ul>
            </div>

            <!-- 综合推荐理由（符合条件时展示） -->
            <div v-else class="m1-merit-banner">
              <strong>文件口径排序依据</strong>
              <p>{{ activeTeacher.recommendSummary }}</p>
            </div>

            <!-- 6项资格核验印章矩阵 -->
            <div class="m1-section">
              <h3>六项资格条件核验</h3>
              <div class="m1-checks-grid">
                <div
                  v-for="chk in activeTeacher.checks"
                  :key="chk.code"
                  class="m1-check-chip"
                  :class="'st-' + chk.status"
                >
                  <div class="m1-check-top">
                    <span>{{ chk.label }}</span>
                    <b>{{ chk.status === 'pass' ? '✓ 符合' : '× 不符' }}</b>
                  </div>
                  <p>{{ chk.reason }}</p>
                </div>
              </div>
            </div>

            <!-- 4维权重得分条 -->
            <div class="m1-section">
              <h3>文件侧重分项权重</h3>
              <div class="m1-bars">
                <div class="m1-bar-row">
                  <span>素质突出实绩</span>
                  <div class="m1-bar-track"><div class="m1-bar-fill is-blue" :style="{ width: (activeTeacher.scoreBreakdown.merit / 44 * 100) + '%' }"></div></div>
                  <b class="num">{{ activeTeacher.scoreBreakdown.merit }} / 44</b>
                </div>
                <div class="m1-bar-row">
                  <span>课堂质量与开课</span>
                  <div class="m1-bar-track"><div class="m1-bar-fill is-teal" :style="{ width: (activeTeacher.scoreBreakdown.teaching / 24 * 100) + '%' }"></div></div>
                  <b class="num">{{ activeTeacher.scoreBreakdown.teaching }} / 24</b>
                </div>
                <div class="m1-bar-row">
                  <span>教科研与育人</span>
                  <div class="m1-bar-track"><div class="m1-bar-fill is-indigo" :style="{ width: (activeTeacher.scoreBreakdown.research / 20 * 100) + '%' }"></div></div>
                  <b class="num">{{ activeTeacher.scoreBreakdown.research }} / 20</b>
                </div>
                <div class="m1-bar-row">
                  <span>研究生学历优先</span>
                  <div class="m1-bar-track"><div class="m1-bar-fill is-amber" :style="{ width: (activeTeacher.scoreBreakdown.degree / 12 * 100) + '%' }"></div></div>
                  <b class="num">{{ activeTeacher.scoreBreakdown.degree }} / 12</b>
                </div>
              </div>
            </div>

            <!-- 代表档案成果速览 -->
            <div class="m1-section">
              <h3>档案核心佐证</h3>
              <div class="m1-evidence-list">
                <div v-if="activeTeacher.就读期间成果" class="m1-ev-item">
                  <span>就读实绩</span>
                  <p>{{ activeTeacher.就读期间成果 }}</p>
                </div>
                <div v-if="activeTeacher.班级教学质量" class="m1-ev-item">
                  <span>教学质量</span>
                  <p>{{ activeTeacher.班级教学质量 }}</p>
                </div>
                <div v-if="activeTeacher.教学竞赛 && activeTeacher.教学竞赛.length" class="m1-ev-item">
                  <span>教学竞赛</span>
                  <p>{{ activeTeacher.教学竞赛.map(c => `${c.课题名称}（${c.级别}${c.等级}）`).join('；') }}</p>
                </div>
              </div>
            </div>

            <footer class="m1-stage-actions">
              <button
                v-if="activeTeacher.tier === 'eligible'"
                type="button"
                class="sr-btn-seat"
                :class="{ locked: isLocked(activeTeacher.id) }"
                @click="$emit('toggle-lock', activeTeacher.id)"
              >
                {{ isLocked(activeTeacher.id) ? '✓ 已锁定推荐席位' : '设为推荐人选' }}
              </button>
              <button
                type="button"
                class="sr-btn-ghost"
                @click="$emit('toggle-compare', activeTeacher.id)"
              >
                {{ compareIds.includes(activeTeacher.id) ? '已加入对比' : '＋ 加入对比' }}
              </button>
              <button
                type="button"
                class="sr-btn-primary"
                @click="$emit('open-form', activeTeacher)"
              >
                自动生成申报表 ↗
              </button>
            </footer>
          </article>
        </transition>
      </div>
    </section>
  </div>
</template>

<script>
export default {
  name: 'ModelRosterStage',
  props: {
    evaluation: { type: Object, required: true },
    lockedIds: { type: Array, default: () => [] },
    compareIds: { type: Array, default: () => [] }
  },
  data() {
    return {
      tierFilter: 'all',
      keyword: '',
      activeId: ''
    };
  },
  computed: {
    seatList() {
      const seats = [];
      for (let i = 0; i < this.evaluation.quota; i++) {
        const id = this.lockedIds[i];
        seats.push(id ? this.evaluation.all.find((t) => t.id === id) || null : null);
      }
      return seats;
    },
    showEligible() {
      return this.tierFilter === 'all' || this.tierFilter === 'eligible';
    },
    showNear() {
      return this.tierFilter === 'all' || this.tierFilter === 'near';
    },
    showIneligible() {
      return this.tierFilter === 'all' || this.tierFilter === 'ineligible';
    },
    filteredEligible() {
      return this.matchKeyword(this.evaluation.eligible);
    },
    filteredNear() {
      return this.matchKeyword(this.evaluation.near);
    },
    filteredIneligible() {
      return this.matchKeyword(this.evaluation.ineligible);
    },
    visibleCount() {
      return (
        (this.showEligible ? this.filteredEligible.length : 0) +
        (this.showNear ? this.filteredNear.length : 0) +
        (this.showIneligible ? this.filteredIneligible.length : 0)
      );
    },
    activeTeacher() {
      return this.evaluation.all.find((t) => t.id === this.activeId) || this.evaluation.all[0] || null;
    }
  },
  watch: {
    'evaluation.program.id'() {
      this.activeId = (this.evaluation.all[0] && this.evaluation.all[0].id) || '';
    }
  },
  created() {
    if (this.evaluation.all.length) {
      this.activeId = this.evaluation.all[0].id;
    }
  },
  methods: {
    matchKeyword(list) {
      if (!this.keyword) return list;
      const q = this.keyword.toLowerCase();
      return list.filter((t) => `${t.姓名}${t.主教学科}${t.最高学历}`.toLowerCase().includes(q));
    },
    selectTeacher(teacher) {
      this.activeId = teacher.id;
    },
    isLocked(id) {
      return this.lockedIds.includes(id);
    }
  }
};
</script>
