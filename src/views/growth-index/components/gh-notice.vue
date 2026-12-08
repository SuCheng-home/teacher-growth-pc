<template>
  <!-- 通知：「我的修改记录」（左）与「教师发展大事件」（右）分成两张卡并排，较窄分档上下排列；
       修改记录点击跳档案系统修改记录页，大事件点击看详情弹框，「全部大事件」打开右侧抽屉按状态分组 -->
  <div class="gh-notice-row">
    <section class="gh-card gh-notice" aria-labelledby="gh-record-title">
      <div class="gh-head">
        <span class="gh-ico"><i data-lucide="file-pen-line"></i></span>
        <h2 id="gh-record-title">我的修改记录</h2>
        <button v-if="statusState.error" type="button" class="gh-more" @click="$emit('retry')">重试读取状态</button>
        <template v-else-if="statusNum">
          <span class="gh-pill blue">待审 {{ statusNum.pendingNum ?? '—' }}</span>
          <span class="gh-pill red">被退回 {{ statusNum.backNum ?? '—' }}</span>
        </template>
        <button class="gh-more" type="button" @click="openRecord">全部<i data-lucide="chevron-right"></i></button>
      </div>

      <gh-state
        v-show="!recordRows.length"
        :state="recordState"
        empty-icon="file-check"
        empty-text="暂无修改记录"
        error-text="修改记录加载失败"
        @retry="$emit('retry')"
      />

      <ul v-show="recordRows.length" class="gh-notice-list">
        <li
          v-for="(n, i) in recordRows"
          :key="n.key"
          class="gh-notice-item is-record"
          :class="'st-' + n.statusCls"
          :style="{ animationDelay: 0.05 * i + 's' }"
          role="button"
          tabindex="0"
          @click="openRecord"
          @keydown.enter="openRecord"
        >
          <span class="nt" :title="n.title">{{ n.title }}</span>
          <span class="nd" :title="n.desc">{{ n.desc || '—' }}</span>
          <span class="ns">
            <el-tooltip :disabled="!n.reason" :content="'退回原因：' + n.reason" placement="top">
              <span class="gh-st" :class="n.statusCls">{{ n.statusText }}</span>
            </el-tooltip>
          </span>
          <time>{{ n.date }}</time>
        </li>
      </ul>
    </section>

    <section class="gh-card gh-notice" aria-labelledby="gh-event-title">
      <div class="gh-head">
        <span class="gh-ico event"><i data-lucide="megaphone"></i></span>
        <h2 id="gh-event-title">教师发展大事件</h2>
        <span v-show="liveCount" class="gh-pill red">进行中 {{ liveCount }}</span>
        <button v-show="events.length" class="gh-more" type="button" @click="drawer = true">全部 {{ eventTotal }}<i data-lucide="chevron-right"></i></button>
      </div>

      <gh-state
        v-show="!eventRows.length"
        :state="eventState"
        empty-icon="calendar-x"
        empty-text="暂无大事件"
        error-text="大事件加载失败"
        @retry="$emit('retry')"
      />

      <ul v-show="eventRows.length" class="gh-notice-list">
        <li
          v-for="(n, i) in eventRows"
          :key="n.key"
          class="gh-notice-item is-event"
          :class="'st-' + n.statusCls"
          :style="{ animationDelay: 0.05 * i + 's' }"
          role="button"
          tabindex="0"
          @click="openEvent(n.id)"
          @keydown.enter="openEvent(n.id)"
        >
          <span class="nt" :title="n.title">{{ n.title }}</span>
          <span class="nd" :title="n.desc">{{ n.desc || '—' }}</span>
          <span class="ns">
            <span v-if="n.statusCls !== 'done'" class="gh-pill" :class="n.statusCls === 'doing' ? 'red' : 'blue'">{{ n.statusText }}</span>
            <span v-else class="gh-st none">{{ n.statusText }}</span>
          </span>
          <time>{{ n.date }}</time>
        </li>
      </ul>
    </section>

    <gi-event-dialog :visible="detailVisible" :event-id="detailId" @close="detailVisible = false" />

    <el-drawer
      :visible.sync="drawer"
      title="教师发展大事件"
      size="440px"
      custom-class="gh-event-drawer"
      append-to-body
    >
      <div v-for="g in groups" :key="g.key" class="ged-group">
        <h4>{{ g.label }}（{{ g.list.length }}）</h4>
        <div
          v-for="e in g.list"
          :key="e.id"
          class="ged-row"
          :class="{ 'is-done': g.key === 'done' }"
          @click="openEvent(e.id)"
        >
          <span class="m">{{ e.date }}</span>
          <span class="t" :title="e.title">{{ e.title }}</span>
          <span class="c">{{ e.category }}</span>
        </div>
      </div>
    </el-drawer>
  </div>
</template>

<script>
import GhState from './gh-state.vue';
import GiEventDialog from './gi-event-dialog.vue';
import { HOME_LINKS, openExternal } from '@/constants/home-links';
import { buildNotices } from '../home-data';

/* 每张卡首页最多展示的条数 */
const MAX_ROWS = 6;

export default {
  name: 'GhNotice',
  components: { GhState, GiEventDialog },
  props: {
    /* teacherArchiveRecordPage 原始行 */
    records: { type: Array, default: () => [] },
    /* { pendingNum, passNum, backNum } */
    statusNum: { type: Object, default: null },
    statusState: { type: Object, required: true },
    /* sortEventsForHome() 结果 */
    events: { type: Array, default: () => [] },
    eventTotal: { type: Number, default: 0 },
    recordState: { type: Object, required: true },
    eventState: { type: Object, required: true }
  },
  data() {
    return { drawer: false, detailVisible: false, detailId: '' };
  },
  computed: {
    /* 两张卡各取一路：修改记录按时间倒序；大事件进行中 / 未开始在前，已结束按时间倒序 */
    recordRows() {
      return buildNotices(this.records, []).slice(0, MAX_ROWS);
    },
    eventRows() {
      return buildNotices([], this.events).slice(0, MAX_ROWS);
    },
    liveCount() {
      return this.events.filter((e) => e.stCls === 'doing').length;
    },
    groups() {
      return [
        { key: 'doing', label: '进行中' },
        { key: 'todo', label: '未开始' },
        { key: 'done', label: '已结束' }
      ]
        .map((g) => ({ ...g, list: this.events.filter((e) => e.stCls === g.key) }))
        .filter((g) => g.list.length);
    }
  },
  methods: {
    openRecord() {
      openExternal(HOME_LINKS.archiveRecord());
    },
    openEvent(id) {
      if (!id) return;
      this.detailId = id;
      this.detailVisible = true;
    }
  }
};
</script>
