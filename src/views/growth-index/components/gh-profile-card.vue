<template>
  <section class="gh-panel gh-profile" aria-labelledby="gh-profile-name">
    <div class="gh-profile-overview">
      <header class="gh-profile-head">
        <router-link class="gh-photo" to="/growth/portrait" title="查看我的画像">
          <span class="gh-photo-pic" aria-hidden="true">
            <img v-if="portrait" :src="portrait" alt="" @error="failedPortrait = portrait" />
            <img v-else :src="defaultPortrait" alt="" />
          </span>
          <span class="gh-photo-cap">我的画像<i data-lucide="chevron-right"></i></span>
        </router-link>
        <div class="gh-profile-id">
          <h2 id="gh-profile-name">{{ name || '我的档案' }}</h2>
          <dl v-show="fields.length" class="gh-profile-fields">
            <div v-for="(f, index) in fields" :key="f.label + index">
              <dt>{{ f.label }}</dt>
              <dd :title="f.value">{{ f.value }}</dd>
            </div>
          </dl>
          <p v-if="profileState.error" class="gh-profile-meta" role="alert">
            档案字段加载失败 <button type="button" class="gh-more" @click="$emit('retry-profile')">重试</button>
          </p>
          <p v-else-if="!fields.length" class="gh-profile-meta">{{ profileState.loading ? '正在读取档案字段…' : '档案字段尚未配置或暂无数据' }}</p>
        </div>
      </header>
      <gh-report-entry :batch="batch" :state="batchState" @retry="$emit('retry-batch')" />
    </div>
    <slot />

    <!-- 成长愿景（左）| 六维雷达（右）；较窄分档上下排列 -->
    <div v-if="ladder.length || radar || ladderState.loading || ladderState.error || radarState.loading || radarState.error" class="gh-profile-body">
      <div v-if="ladder.length || ladderState.loading || ladderState.error" class="gh-profile-ladder">
        <h3>成长愿景</h3>
        <gh-ladder :axes="ladder" :state="ladderState" @retry="$emit('retry-ladder')" />
      </div>
      <div v-if="radar || radarState.loading || radarState.error" class="gh-profile-radar">
        <h3>六维发展</h3>
        <gh-dev-radar :series="radar" :state="radarState" @retry="$emit('retry-radar')" />
      </div>
    </div>
  </section>
</template>

<script>
import GhReportEntry from './gh-report-entry.vue';
import GhDevRadar from './gh-dev-radar.vue';
import GhLadder from './gh-ladder.vue';
import defaultPortrait from '@/assets/home/teacher-default-avatar.svg';

export default {
  name: 'GhProfileCard',
  components: { GhReportEntry, GhDevRadar, GhLadder },
  props: {
    name: { type: String, default: '' },
    gender: { type: String, default: '' },
    avatar: { type: String, default: '' },
    profileState: { type: Object, required: true },
    /* 头部两列档案字段 [{ label, value }]（画像指标绑定口径） */
    fields: { type: Array, default: () => [] },
    /* 进行中的填报批次（pickRunningBatch），null 表示暂无 */
    batch: { type: Object, default: null },
    batchState: { type: Object, required: true },
    radar: { type: Object, default: null },
    radarState: { type: Object, required: true },
    ladder: { type: Array, default: () => [] },
    ladderState: { type: Object, required: true }
  },
  data() {
    return { failedPortrait: '', defaultPortrait };
  },
  computed: {
    portrait() {
      return this.avatar && this.avatar !== this.failedPortrait ? this.avatar : '';
    }
  }
};
</script>
