<template>
  <div ref="root" class="gh-home" :class="'gh-w-' + widthTier">
    <gh-profile-card
      class="gh-rise"
      :name="teacherName"
      :gender="teacherGender"
      :avatar="teacherAvatar"
      :fields="profileFields"
      :profile-state="profileState"
      @retry-profile="retryProfile"
      :batch="batch"
      :batch-state="st.batch"
      :radar="radar"
      :radar-state="radarState"
      :ladder="ladder"
      :ladder-state="ladderState"
      @retry-batch="loadBatch"
      @retry-radar="retryRadar"
      @retry-ladder="retryLadder"
    >
      <gh-ai-panel ref="buddyEntry" @ask="openBuddy" />
    </gh-profile-card>

    <gh-notice
      class="gh-rise"
      style="animation-delay:.14s"
      :records="records"
      :status-num="statusNum"
      :events="eventRows"
      :event-total="eventTotal"
      :status-state="st.statusNum"
      :record-state="st.records"
      :event-state="st.events"
      @retry="retryNotice"
    />

    <!-- 页脚用 div：全局 footer 选择器是布局壳页脚样式 -->
    <div class="gh-footer" role="contentinfo">
      <p class="motto">荣德励志&ensp;笃学力行</p>
      <p class="copy">© 南京市第十三中学 教师发展平台</p>
    </div>
  </div>
</template>

<script>
import '@/styles/home.scss';
import { mapGetters } from 'vuex';
import { store as authStore, mixin } from 'auth-layout-zw';
import { computedTeacher } from '@/utils/archive';
import { buildProfileSlots } from '@/constants/profile-index-bind';
import { getTeacherDataByCardId, teacherArchiveRecordPage, teacherStatusNum, teacherArchiveTaskMyTaskPage } from '@/api/archives';
import { personalProfileGetProfile, personalProfileGetDimensionStat } from '@/api/personal-profile';
import { peerCompareRecordGetLatest, peerBindList } from '@/api/peer-setting';
import { visionTeacherGoalMyList, visionTeacherGoalCurrentGoals, visionAnalysisLatest, visionCategoryGoalList } from '@/api/vision';
import { eventPageList } from '@/api/event';
import {
  pickRunningBatch, parsePeerRecord, radarSeries,
  buildLadder,
  sortEventsForHome, ANALYSIS_STATUS
} from './home-data';
import GhProfileCard from './components/gh-profile-card.vue';
import GhAiPanel from './components/gh-ai-panel.vue';
import GhNotice from './components/gh-notice.vue';

/* 区块取数页容量 */
const RECORD_PAGE_SIZE = 6;
const BATCH_PAGE_SIZE = 200;
const EVENT_PAGE_SIZE = 50;
/* 评估徽标最多取前几条已完成分析的愿景（每条 1 次 latest 请求） */
const ANALYSIS_LIMIT = 10;
/* 画像卡头部字段：取「画像指标绑定」里基础信息类槽位（骨干 / 职称 / 岗位 / 学科 / 教龄 / 任职任教 / 政治面貌），
   按配置 sortNo 顺序两列排布，最多 PROFILE_FIELD_LIMIT 项；计数类（班主任 / 获奖）留给能力值与雷达 */
const PROFILE_FIELD_TYPES = [1, 2, 3, 4, 5, 6, 10];
const PROFILE_FIELD_LIMIT = 6;
/* 宽度分档（按容器自身宽度，侧栏折叠也会改变宽度）：≥1400 xl / ≥1060 lg/ ≥760 md / 其余 sm */
const TIERS = [[1400, 'xl'], [1060, 'lg'], [760, 'md'], [0, 'sm']];

const GENDER_FIELD = 'teacher_base_xb';
const GENDER_BY_CODE = { 1: '男', 2: '女' };

export default {
  name: 'GrowthIndex',
  components: { GhProfileCard, GhAiPanel, GhNotice },
  data() {
    const newState = () => ({ loading: true, error: false });
    return {
      widthTier: 'xl',
      // 各区块取数状态
      st: {
        archive: newState(),
        bind: newState(),
        dimStat: newState(),
        peer: newState(),
        peerBindings: newState(),
        vision: newState(),
        analyses: newState(),
        goalDict: newState(),
        currentGoals: newState(),
        batch: newState(),
        records: newState(),
        statusNum: newState(),
        events: newState()
      },
      archiveData: {},
      bindList: [],
      dimStat: null,
      peer: null,
      peerBindings: [],
      visionRecords: [],
      analysesById: {},
      goalDict: [],
      currentGoals: [],
      batch: null,
      records: [],
      statusNum: null,
      events: [],
      eventTotal: 0
    };
  },
  computed: {
    ...mapGetters(['teacherIndexFieldList']),
    teacherName() {
      return this.archiveData.teacher_base_xm || this.archiveData.teacher_base_userName || authStore.getters.name || '';
    },
    teacherAvatar() {
      return mixin.showImageComputed(this.archiveData.teacher_base_headImage || authStore.getters.avatar);
    },
    profileState() {
      const { archive, bind } = this.st;
      return { loading: archive.loading || bind.loading, error: archive.error || bind.error };
    },
    teacherGender() {
      const code = String(this.archiveData[GENDER_FIELD] ?? '').trim();
      const field = this.teacherIndexFieldList.find(f => f.name === GENDER_FIELD);
      const label = field?.options?.find(option => String(option.key) === code)?.value
        || GENDER_BY_CODE[code] || code;
      return label === '男' || label === '女' ? label : '';
    },
    /* 画像槽位：按「画像指标绑定」配置（getProfile.bindList）从全量档案取值 */
    slots() {
      return buildProfileSlots(this.bindList, this.archiveData);
    },
    /* 画像卡头部两列字段 [{ label, value }] */
    profileFields() {
      return Object.values(this.slots).flat()
        .sort((left, right) => left.sortNo - right.sortNo)
        .filter((s) => PROFILE_FIELD_TYPES.includes(Number(s.bindType)) && s.text)
        .slice(0, PROFILE_FIELD_LIMIT)
        .map((s) => ({ label: s.showLabel || '—', value: s.text }));
    },
    radar() {
      return radarSeries(this.peer, this.dimStat, this.peerBindings);
    },
    /* 两路数据都无法展示时保留请求失败状态，使该区块可以独立重试。 */
    radarState() {
      const { peer, dimStat } = this.st;
      return { loading: (peer.loading || dimStat.loading) && !this.radar, error: !this.radar && (peer.error || dimStat.error) };
    },
    ladder() {
      return buildLadder(this.goalDict, this.visionRecords, this.analysesById, this.archiveData, this.teacherIndexFieldList, this.bindList, this.currentGoals);
    },
    /* 当前阶段优先取 currentGoals，接口不可用时回落到目标字典、档案与绑定字段。 */
    ladderState() {
      const { currentGoals, goalDict, archive, bind, vision } = this.st;
      return {
        loading: currentGoals.loading || goalDict.loading || archive.loading || bind.loading || vision.loading,
        error: vision.error || (currentGoals.error && goalDict.error && bind.error)
      };
    },
    eventRows() {
      return sortEventsForHome(this.events);
    }
  },
  created() {
    this.loadAll();
  },
  mounted() {
    this.ro = new ResizeObserver((entries) => {
      const w = entries[0].contentRect.width;
      this.widthTier = (TIERS.find(([min]) => w >= min) || TIERS[TIERS.length - 1])[1];
    });
    this.ro.observe(this.$refs.root);
  },
  beforeDestroy() {
    if (this.ro) this.ro.disconnect();
  },
  methods: {
    openBuddy(question) {
      const text = String(question == null ? '' : question).trim();
      this.$router.push(text
        ? { name: 'growthBuddy', params: { question: text } }
        : { name: 'growthBuddy' });
    },
    /* ---------------- 取数 ---------------- */
    loadAll() {
      this.loadArchive();
      this.loadBind();
      this.loadDimStat();
      this.loadPeer();
      this.loadPeerBindings();
      this.loadVision();
      this.loadGoalDict();
      this.loadCurrentGoals();
      this.loadBatch();
      this.loadRecords();
      this.loadStatusNum();
      this.loadEvents();
    },
    /* 通用执行器：置加载态 → 请求 → 成功回调写数据 / 失败置错误态（接口异常提示由请求拦截器统一处理） */
    run(key, request, onOk) {
      const s = this.st[key];
      s.loading = true;
      s.error = false;
      return request()
        .then((res) => onOk((res && res.data) != null ? res.data : null))
        .catch((err) => {
          s.error = true;
          console.warn(`[growth-index] ${key} 加载失败`, err);
        })
        .then(() => { s.loading = false; });
    },
    loadArchive() {
      return this.run('archive', () => getTeacherDataByCardId({ tenantId: authStore.getters.tenantId }), (data) => {
        const teacher = data && data.teacher;
        this.archiveData = teacher ? computedTeacher(teacher) : {};
      });
    },
    /* 画像指标绑定：只取 bindList（身份行 / 角色槽位口径），档案值统一用 loadArchive 的全量档案 */
    loadBind() {
      return this.run('bind', () => personalProfileGetProfile({ cardId: '' }), (data) => {
        this.bindList = (data && data.bindList) || [];
      });
    },
    /* 六维统计 → 综合发展指数 / 能力值 */
    loadDimStat() {
      return this.run('dimStat', () => personalProfileGetDimensionStat({ cardId: '' }), (data) => {
        this.dimStat = data;
      });
    },
    loadPeerBindings() {
      return this.run('peerBindings', () => peerBindList({ useScope: 1 }), (data) => {
        this.peerBindings = Array.isArray(data) ? data : [];
      });
    },
    loadPeer() {
      return this.run('peer', () => peerCompareRecordGetLatest(), (data) => {
        this.peer = parsePeerRecord(data);
      });
    },
    /* 愿景列表就绪后再逐条取最近一次成功分析，用于成长愿景的评估状态 */
    loadVision() {
      this.st.analyses.loading = true;
      return this.run('vision', () => visionTeacherGoalMyList(), (data) => {
        this.visionRecords = Array.isArray(data) ? data : [];
      }).then(this.loadAnalyses);
    },
    loadAnalyses() {
      const done = this.visionRecords.filter((r) => Number(r.analysisStatus) === ANALYSIS_STATUS.DONE).slice(0, ANALYSIS_LIMIT);
      if (!done.length) {
        this.analysesById = {};
        this.st.analyses.loading = false;
        return null;
      }
      // 单条失败不影响其余；包成 { data } 以适配 run() 的取值口径
      const request = () => Promise.all(done.map((r) => visionAnalysisLatest(r.id).catch(() => null))).then((data) => ({ data }));
      return this.run('analyses', request, (list) => {
        const map = {};
        (list || []).forEach((res, i) => {
          const a = res && res.data;
          if (a) map[done[i].id] = a;
        });
        this.analysesById = map;
      });
    },
    /* 成长目标字典（分类 / 目标 / 绑定档案字段 / 选项值）：将已选愿景关联到档案目标值 */
    loadGoalDict() {
      return this.run('goalDict', () => visionCategoryGoalList(), (data) => {
        this.goalDict = (Array.isArray(data) ? data : []).flatMap(group =>
          (group.goals || []).map(goal => ({ ...goal, categoryName: goal.categoryName || group.categoryName }))
        );
      });
    },
    /* 当前所处阶段由后端按档案达成情况计算，每个分类只返回最高已达成目标。 */
    loadCurrentGoals() {
      return this.run('currentGoals', () => visionTeacherGoalCurrentGoals(), (data) => {
        this.currentGoals = Array.isArray(data) ? data : [];
      });
    },
    loadBatch() {
      return this.run('batch', () => teacherArchiveTaskMyTaskPage({ currentPage: 1, pageSize: BATCH_PAGE_SIZE }), (data) => {
        this.batch = pickRunningBatch((data && data.rows) || []);
      });
    },
    loadRecords() {
      return this.run('records', () => teacherArchiveRecordPage({ currentPage: 1, pageSize: RECORD_PAGE_SIZE }), (data) => {
        this.records = (data && data.rows) || [];
      });
    },
    loadStatusNum() {
      return this.run('statusNum', () => teacherStatusNum(), (data) => {
        this.statusNum = data;
      });
    },
    loadEvents() {
      return this.run('events', () => eventPageList({ currentPage: 1, pageSize: EVENT_PAGE_SIZE }), (data) => {
        this.events = (data && data.records) || [];
        this.eventTotal = Number(data && data.total) || this.events.length;
      });
    },

    /* ---------------- 重试 ---------------- */
    retryProfile() {
      if (this.st.archive.error) this.loadArchive();
      if (this.st.bind.error) this.loadBind();
    },
    retryRadar() {
      if (this.st.peer.error) this.loadPeer();
      if (this.st.dimStat.error) this.loadDimStat();
    },
    retryLadder() {
      if (this.st.vision.error) this.loadVision();
      if (this.st.goalDict.error) this.loadGoalDict();
      if (this.st.currentGoals.error) this.loadCurrentGoals();
      if (this.st.archive.error) this.loadArchive();
      if (this.st.bind.error) this.loadBind();
    },
    retryNotice() {
      if (this.st.records.error) this.loadRecords();
      if (this.st.statusNum.error) this.loadStatusNum();
      if (this.st.events.error) this.loadEvents();
    }
  }
};
</script>
