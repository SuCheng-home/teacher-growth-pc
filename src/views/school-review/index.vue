<template>
  <div class="sr-shell">
    <!-- 顶部结构化评选控制条：评选项目切换 + 三套设计模型切换 + 核心操作 -->
    <header class="sr-topbar">
      <div class="sr-top-left">
        <div class="sr-program-pick">
          <select v-model="programId" aria-label="切换评选项目" @change="onProgramChange">
            <option v-for="p in programs" :key="p.id" :value="p.id">
              {{ p.name }}（{{ p.batch }}）
            </option>
          </select>
        </div>
        <span class="sr-doc-tag">{{ evaluation.program.docNo }}</span>
        <span class="sr-deadline-tag num">截止 {{ evaluation.program.deadline }}</span>
      </div>

      <div class="sr-top-center">
        <div class="sr-model-switch" role="tablist" aria-label="设计模型切换">
          <span
            class="sr-switch-thumb"
            :style="{ transform: `translateX(${activeModelIndex * 100}%)` }"
            aria-hidden="true"
          ></span>
          <button
            v-for="m in models"
            :key="m.key"
            type="button"
            role="tab"
            :aria-selected="activeModel === m.key"
            :class="{ active: activeModel === m.key }"
            @click="activeModel = m.key"
          >
            {{ m.label }}
          </button>
        </div>
      </div>

      <div class="sr-top-right">
        <button type="button" class="sr-btn-ghost sm" @click="compareVisible = true">
          横向对比<span v-if="compareIds.length" class="sr-pill-count num">{{ compareIds.length }}</span>
        </button>
        <button type="button" class="sr-btn-ghost sm" @click="policyVisible = true">
          文件与名额（{{ evaluation.quota }}人）
        </button>
      </div>
    </header>

    <!-- 三套独立设计模型视图切换 -->
    <main class="sr-stage-host">
      <transition name="sr-model" mode="out-in">
        <model-roster-stage
          v-if="activeModel === 'stage'"
          key="stage"
          :evaluation="evaluation"
          :locked-ids="lockedIds"
          :compare-ids="compareIds"
          @toggle-lock="toggleLock"
          @toggle-compare="toggleCompare"
          @open-form="openDeclaration"
        />
        <model-tier-board
          v-else-if="activeModel === 'board'"
          key="board"
          :evaluation="evaluation"
          :compare-ids="compareIds"
          @toggle-compare="toggleCompare"
          @open-form="openDeclaration"
        />
        <model-criteria-matrix
          v-else
          key="matrix"
          :evaluation="evaluation"
          :compare-ids="compareIds"
          @toggle-compare="toggleCompare"
          @open-form="openDeclaration"
        />
      </transition>
    </main>

    <!-- 轻提示 -->
    <transition name="sr-toast">
      <div v-if="toastText" class="sr-toast" role="status">{{ toastText }}</div>
    </transition>

    <!-- 附件1《培育对象推荐申报表》自动生成与编辑抽屉 -->
    <declaration-drawer
      :visible="drawerVisible"
      :teacher="formTeacher"
      :program="evaluation.program"
      @close="drawerVisible = false"
    />

    <!-- 文件口径与名额配置弹窗 -->
    <policy-modal
      :visible="policyVisible"
      :program="evaluation.program"
      :quota="evaluation.quota"
      @close="policyVisible = false"
      @update-quota="updateQuota"
      @import-teachers="importTeachers"
    />

    <!-- 候选人横向对比弹窗 -->
    <compare-modal
      :visible="compareVisible"
      :teachers="compareTeachers"
      @close="compareVisible = false"
      @remove="removeCompare"
      @open-form="openFromCompare"
    />
  </div>
</template>

<script>
import './school-review.scss';
import { EVALUATION_PROGRAMS, evaluateProgram } from './engine/program-registry';
import { getDefaultTeachers, normalizeExternalTeachers } from './engine/archive-adapter';
import ModelRosterStage from './components/model-roster-stage.vue';
import ModelTierBoard from './components/model-tier-board.vue';
import ModelCriteriaMatrix from './components/model-criteria-matrix.vue';
import DeclarationDrawer from './components/declaration-drawer.vue';
import PolicyModal from './components/policy-modal.vue';
import CompareModal from './components/compare-modal.vue';

export default {
  name: 'SchoolReview',
  components: {
    ModelRosterStage,
    ModelTierBoard,
    ModelCriteriaMatrix,
    DeclarationDrawer,
    PolicyModal,
    CompareModal
  },
  data() {
    return {
      programs: EVALUATION_PROGRAMS,
      programId: EVALUATION_PROGRAMS[0].id,
      models: [
        { key: 'stage', label: '点将台' },
        { key: 'board', label: '评议榜' },
        { key: 'matrix', label: '考评矩阵' }
      ],
      activeModel: 'stage',
      teachers: getDefaultTeachers(),
      quotaMap: {},
      lockedIds: [],
      compareIds: [],
      drawerVisible: false,
      formTeacher: null,
      policyVisible: false,
      compareVisible: false,
      toastText: '',
      toastTimer: null
    };
  },
  computed: {
    activeModelIndex() {
      return Math.max(0, this.models.findIndex((m) => m.key === this.activeModel));
    },
    evaluation() {
      return evaluateProgram(this.programId, this.teachers, this.quotaMap[this.programId]);
    },
    compareTeachers() {
      return this.compareIds
        .map((id) => this.evaluation.all.find((t) => t.id === id))
        .filter(Boolean);
    }
  },
  created() {
    this.syncDefaultLocks();
  },
  methods: {
    syncDefaultLocks() {
      this.lockedIds = this.evaluation.recommended.map((t) => t.id);
    },
    onProgramChange() {
      this.compareIds = [];
      this.syncDefaultLocks();
      this.showToast(`已切换至「${this.evaluation.program.shortName}」并重新排序`);
    },
    toggleLock(id) {
      if (this.lockedIds.includes(id)) {
        this.lockedIds = this.lockedIds.filter((x) => x !== id);
        return;
      }
      if (this.lockedIds.length >= this.evaluation.quota) {
        this.lockedIds = [...this.lockedIds.slice(1), id];
        this.showToast(`名额为 ${this.evaluation.quota} 人，已自动替换席位`);
      } else {
        this.lockedIds = [...this.lockedIds, id];
      }
    },
    toggleCompare(id) {
      if (this.compareIds.includes(id)) {
        this.compareIds = this.compareIds.filter((x) => x !== id);
      } else if (this.compareIds.length >= 3) {
        this.showToast('最多支持 3 位候选人同时对比');
      } else {
        this.compareIds = [...this.compareIds, id];
      }
    },
    removeCompare(id) {
      this.compareIds = this.compareIds.filter((x) => x !== id);
    },
    openDeclaration(teacher) {
      this.formTeacher = teacher;
      this.drawerVisible = true;
    },
    openFromCompare(teacher) {
      this.compareVisible = false;
      this.openDeclaration(teacher);
    },
    updateQuota(n) {
      this.$set(this.quotaMap, this.programId, n);
      this.syncDefaultLocks();
      this.showToast(`推荐名额已调整为 ${n} 人`);
    },
    importTeachers(rawList) {
      this.teachers = normalizeExternalTeachers(rawList);
      this.compareIds = [];
      this.syncDefaultLocks();
    },
    showToast(msg) {
      this.toastText = msg;
      if (this.toastTimer) clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => {
        this.toastText = '';
      }, 2600);
    }
  }
};
</script>
