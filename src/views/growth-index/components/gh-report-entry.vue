<template>
  <div class="gh-report-entry" :class="{ 'is-empty': !batch }">
    <span class="gh-ico"><i data-lucide="clipboard-list"></i></span>

    <div v-if="!batch" class="re-txt">
      <span class="re-label">上报我的档案</span>
      <span v-if="state.loading" class="re-name">正在读取填报批次…</span>
      <span v-else-if="state.error" class="re-name">
        填报批次加载失败
        <button type="button" class="re-link" @click="$emit('retry')">重试</button>
      </span>
      <span v-else class="re-name">
        暂无进行中的填报批次
        <button type="button" class="re-link" @click="openList">查看历史任务</button>
      </span>
    </div>

    <div v-else class="re-txt">
      <span class="re-label">上报我的档案 · 进行中</span>
      <span class="re-name">{{ batch.title }}</span>
      <span class="re-window">
        <span>填报时间</span>
        <time :datetime="startTime.replace(' ', 'T')">{{ startTime }}</time>
        <span>至 <time :datetime="endTime.replace(' ', 'T')">{{ endTime }}</time></span>
      </span>
    </div>

    <button v-show="batch" class="gh-btn sm re-act" type="button" @click="fill"><i data-lucide="pencil-line"></i>填报</button>
  </div>
</template>

<script>
import { HOME_LINKS, openExternal } from '@/constants/home-links';
import { toMinute } from '../home-data';

export default {
  name: 'GhReportEntry',
  props: {
    batch: { type: Object, default: null },
    state: { type: Object, required: true }
  },
  computed: {
    startTime() {
      return toMinute(this.batch?.teacherReportStartTime);
    },
    endTime() {
      return toMinute(this.batch?.teacherReportEndTime);
    }
  },
  methods: {
    fill() {
      if (this.batch) openExternal(HOME_LINKS.archiveTaskFill(this.batch.code));
    },
    openList() {
      openExternal(HOME_LINKS.archiveTaskList());
    }
  }
};
</script>
