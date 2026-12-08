<template>
  <div class="vision-page" :class="{ 'vw-compact': width < 730, 'vw-small': width < 480 }">
    <header class="vw-header">
      <h1>成长愿景</h1>
      <nav v-if="goals.length" class="vw-goals" aria-label="我的发展愿景">
        <button v-for="g in goals" :key="g.id" :aria-pressed="g.id === selected.id"
          :title="g.standardName" @click="select(g.id)">{{ g.categoryName }}：{{ g.goalName }}</button>
      </nav>
      <button class="vw-button vw-primary" aria-haspopup="dialog" @click="picker = true"><i class="el-icon-plus" /> 添加愿景</button>
    </header>
    <goal-modal :visible="picker" :my-list="goals" @close="picker = false" @add-analyse="afterAdd" />
    <p v-if="listError" role="alert">愿景列表加载失败。<button class="vw-link" @click="loadGoals">重新加载</button></p>
    <p v-if="!ready && !listError" class="vw-muted" role="status">正在读取愿景…</p>
    <template v-if="ready && selected">
      <section class="vw-hero">
        <div class="vw-identity">
          <img class="vw-mark" :src="visionMark" alt="" width="62" height="62" />
          <div>
            <small>{{ selected.categoryName }}</small>
            <h2>{{ selected.goalName }}</h2>
            <p v-if="selected.standardName">{{ selected.standardName }}</p>
            <p v-if="stage && stage.currentText" class="vw-stage-line"><span>当前{{ stage.name }}</span><b>{{ stage.currentText }}</b></p>
          </div>
        </div>
        <div class="vw-actions">
          <button v-if="runningElsewhere" class="vw-button" :disabled="loading" @click="refreshStatus"><i class="el-icon-refresh" /> 刷新评估状态</button>
          <button v-else class="vw-button" :disabled="!!job || loading || !!removingGoal" @click="confirmRefresh"><i class="el-icon-refresh" /> 重新评估</button>
          <el-dropdown trigger="click" @command="confirmDelete">
            <button class="vw-button" :disabled="!!removingGoal" aria-label="愿景管理"><i class="el-icon-more" /></button>
            <el-dropdown-menu slot="dropdown"><el-dropdown-item command="delete">删除当前愿景</el-dropdown-item></el-dropdown-menu>
          </el-dropdown>
        </div>
      </section>
      <p v-if="job" class="vw-status" role="status">{{ job.text }} <span v-if="job.progress != null">{{ job.progress }}%</span></p>
      <p v-else-if="runningElsewhere" class="vw-status" role="status">该愿景正在评估，可刷新状态以查看结果。</p>
      <vision-workspace :key="selected.id" :goal="selected" :structure="structure" :detail="detail"
        :loading="loading" :error="error" :busy="!!job || runningElsewhere" :compact="width < 730" @retry="loadAnalysis()" />
    </template>
    <empty-state v-else-if="ready && !listError" @add="picker = true" />
  </div>
</template>
<script>
import {
  visionTeacherGoalMyList, visionTeacherGoalCancel, visionAnalysisLatest,
  visionAnalysisDetail, visionAnalysisStructure, visionAnalysisStart,
  visionAnalysisResult, visionCategoryGoalList
} from '@/api/vision';
import GoalModal from './components/goal-modal.vue';
import EmptyState from './components/empty-state.vue';
import VisionWorkspace from './components/vision-workspace.vue';
import visionMark from '@/assets/growth-vision.svg';
import { personalProfileGetProfile } from '@/api/personal-profile';
import { computedTeacher } from '@/utils/archive';
import { ANALYSIS_STATUS, buildLadder } from '../growth-index/home-data';
import { asObject, list } from './vision-data';

const POLL_INTERVAL = 2000;
const RESULT_STATUS = { RUNNING: 1, SUCCESS: 2, FAILED: 3 };

export default {
  name: 'GrowthVision',
  components: { GoalModal, EmptyState, VisionWorkspace },
  data() {
    return {
      visionMark,
      archive: {}, binds: [], definitions: [], stageRequest: 0,
      width: 1024,
      goals: [], ready: false, listError: false, listRequest: 0, pendingGoalId: '',
      picker: false, removingGoal: '',
      detail: null, structure: null, loading: false, error: false, requestId: 0,
      jobs: {}
    };
  },
  computed: {
    selected() {
      return this.goals.find(goal => String(goal.id) === this.pendingGoalId)
        || this.goals.find(goal => String(goal.id) === String(this.$route.query.tg))
        || this.goals[0];
    },
    stage() {
      if (!this.selected) return null;
      return buildLadder(this.definitions, [this.selected], {}, this.archive,
        this.$store.getters.teacherIndexFieldList, this.binds).find(row => row.tg === this.selected.id);
    },
    goalId() { return this.selected ? String(this.selected.id) : ''; },
    job() { return this.jobs[this.goalId]; },
    runningElsewhere() {
      return !this.job && Number(this.selected?.analysisStatus) === ANALYSIS_STATUS.RUNNING;
    }
  },
  watch: {
    goalId() {
      this.detail = this.structure = null;
      this.loadAnalysis();
    }
  },
  mounted() {
    this.width = this.$el.clientWidth;
    this.sizeObserver = new ResizeObserver(([entry]) => { this.width = entry.contentRect.width; });
    this.sizeObserver.observe(this.$el);
    this.loadGoals();
    this.loadStages();
  },
  beforeDestroy() {
    this.sizeObserver?.disconnect();
    this.requestId++;
    this.listRequest++;
    this.stageRequest++;
    Object.values(this.jobs).forEach(j => clearTimeout(j.timer));
    this.jobs = {};
  },
  methods: {
    async loadStages() {
      const seq = ++this.stageRequest;
      const [profile, dictionary] = await Promise.allSettled([
        personalProfileGetProfile({ cardId: '' }),
        visionCategoryGoalList()
      ]);
      if (seq !== this.stageRequest) return;
      if (profile.status === 'fulfilled') {
        const data = profile.value?.data;
        this.archive = computedTeacher(asObject(data?.teacherData?.teacher) || {});
        this.binds = list(data?.bindList);
      }
      if (dictionary.status === 'fulfilled') {
        this.definitions = list(dictionary.value?.data).flatMap(group =>
          list(group?.goals).map(goal => ({ ...goal, categoryName: goal.categoryName || group.categoryName })));
      }
    },
    async loadGoals() {
      const seq = ++this.listRequest;
      this.listError = false;
      try {
        const { data } = await visionTeacherGoalMyList();
        const goals = list(data).filter(goal => goal?.id != null);
        if (seq !== this.listRequest) return false;
        this.goals = goals;
        this.ready = true;
        const preferredId = this.pendingGoalId;
        if (preferredId && goals.some(goal => String(goal.id) === preferredId)) {
          await this.select(preferredId);
          if (seq === this.listRequest && this.pendingGoalId === preferredId) this.pendingGoalId = '';
        }
        return true;
      } catch {
        if (seq === this.listRequest) this.listError = true;
        return false;
      }
    },
    select(id) {
      if (String(this.$route.query.tg) !== String(id)) {
        return this.$router.replace({ query: { ...this.$route.query, tg: String(id) } });
      }
    },
    async refreshStatus() {
      const id = this.goalId;
      if (await this.loadGoals() && id === this.goalId) {
        await this.loadAnalysis({ autoStart: false });
        if (id === this.goalId && !this.runningElsewhere) this.loadStages();
      }
    },
    async loadAnalysis({ analysisId, autoStart = true } = {}) {
      const seq = ++this.requestId;
      this.error = false;
      const goal = this.selected;
      this.loading = !!goal;
      if (!goal) return;
      const isCurrent = () => seq === this.requestId && String(goal.id) === this.goalId;
      try {
        const response = await (analysisId ? visionAnalysisDetail(analysisId) : visionAnalysisLatest(goal.id));
        if (!isCurrent()) return;
        const detail = asObject(response.data);
        if (response.data != null && !detail) throw new Error('分析详情格式无效');
        const id = analysisId || detail?.id || detail?.analysisId;
        if (!id) {
          this.detail = this.structure = null;
          if (autoStart && Number(goal.analysisStatus) !== ANALYSIS_STATUS.RUNNING) this.start(goal.id);
          return;
        }
        if (!detail) throw new Error('分析详情为空');
        const result = await visionAnalysisStructure(id);
        if (!isCurrent()) return;
        const structure = asObject(result.data);
        if (!structure) throw new Error('分析结构为空');
        this.detail = { ...detail, id };
        this.structure = structure;
      } catch {
        if (isCurrent()) this.error = true;
      } finally {
        if (isCurrent()) this.loading = false;
      }
    },
    async confirmDelete() {
      const goal = this.selected;
      if (!goal) return;
      try {
        await this.$confirm('确定删除「' + goal.goalName + '」？', '删除愿景', {
          type: 'warning',
          confirmButtonText: '确定删除',
          cancelButtonText: '取消'
        });
      } catch {
        return;
      }
      await this.removeGoal();
    },
    async confirmRefresh() {
      const goal = this.selected;
      if (!goal) return;
      try {
        await this.$confirm('重新读取档案并评估「' + goal.goalName + '」？', '重新评估', {
          type: 'warning',
          confirmButtonText: '开始评估',
          cancelButtonText: '取消'
        });
      } catch {
        return;
      }
      await this.start(goal.id);
    },
    async start(id) {
      if (!id || this.jobs[id] || this.removingGoal === String(id) ||
          (String(id) === this.goalId && this.runningElsewhere)) return;
      const job = { text: '正在创建分析任务…', progress: null, timer: null };
      this.$set(this.jobs, id, job);
      try {
        const { data } = await visionAnalysisStart(id);
        if (this.jobs[id] !== job) return;
        const analysisId = data?.analysisId || data?.id;
        if (!analysisId) throw new Error('分析任务缺少编号');
        job.text = '分析任务已创建，正在排队…';
        this.poll(id, analysisId, job);
      } catch {
        if (this.jobs[id] !== job) return;
        this.$delete(this.jobs, id);
        this.$message.error('未能启动评估，请稍后重试');
        this.loadGoals();
      }
    },
    poll(id, analysisId, job) {
      job.timer = setTimeout(async () => {
        try {
          const { data } = await visionAnalysisResult(analysisId);
          if (this.jobs[id] !== job) return;
          if (!data) throw new Error('分析进度为空');
          const status = Number(data.status);
          const finished = [true, 1, '1', 'true'].includes(data.isFinished);
          job.text = data.progressText || '正在分析…';
          job.progress = data.progress ?? null;
          if (!finished && status === RESULT_STATUS.RUNNING) {
            this.poll(id, analysisId, job);
            return;
          }
          if (!finished || ![RESULT_STATUS.SUCCESS, RESULT_STATUS.FAILED].includes(status)) {
            throw new Error('无法识别分析状态');
          }
          if (status === RESULT_STATUS.FAILED) {
            this.$message.error(data.errorMsg || '分析失败，请重试');
          } else if (String(id) === this.goalId) {
            await this.loadAnalysis({ analysisId, autoStart: false });
            if (this.jobs[id] === job && String(id) === this.goalId) this.loadStages();
          }
          if (this.jobs[id] === job) {
            this.$delete(this.jobs, id);
            this.loadGoals();
          }
        } catch {
          if (this.jobs[id] !== job) return;
          this.$delete(this.jobs, id);
          this.$message.error('未能读取分析进度，请稍后刷新状态');
          this.loadGoals();
        }
      }, POLL_INTERVAL);
    },
    async afterAdd(id) {
      this.picker = false;
      this.pendingGoalId = id ? String(id) : '';
      await this.loadGoals();
    },
    async removeGoal() {
      const id = this.goalId;
      if (!id || this.removingGoal) return;
      this.removingGoal = id;
      try {
        await visionTeacherGoalCancel(id);
        if (this._isDestroyed) return;
        clearTimeout(this.jobs[id]?.timer);
        this.$delete(this.jobs, id);
        this.goals = this.goals.filter(goal => String(goal.id) !== id);
        await this.loadGoals();
        if (this.goalId && String(this.$route.query.tg) === id) await this.select(this.goalId);
      } catch {
        if (!this._isDestroyed) this.$message.error('未能删除愿景，请稍后重试');
      } finally {
        this.removingGoal = '';
      }
    }
  }
};
</script>
<style lang="scss" src="./vision.scss"></style>
