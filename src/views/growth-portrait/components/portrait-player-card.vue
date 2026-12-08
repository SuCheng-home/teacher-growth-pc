<template>
  <section id="sec-card">
    <div class="player-card">
      <div class="pc-top">
        <div class="pc-avatar">
          <img v-if="teacherAvatar" class="pc-avatar-img" :src="teacherAvatar" :onerror="avatarLoadError" alt="">
          <span v-else>{{ teacherName ? teacherName.charAt(0) : '—' }}</span>
        </div>
        <div class="pc-id">
          <h2>
            {{ teacherName }}
            <span v-if="subject" class="pos">{{ subject }}</span>
          </h2>
          <div v-if="meta" class="meta">{{ meta }}</div>
        </div>
        <div class="pc-ovr">
          <div class="n">{{ overallIndex ?? '—' }}</div>
          <div class="l">综合发展指数</div>
          <div v-if="typeTag" class="tag">{{ typeTag }}</div>
        </div>
      </div>
      <div v-if="badgeList.length" class="pc-badges">
        <span v-for="(item, index) in badgeList" :key="item.showLabel + item.text + index" class="badge">
          <i data-lucide="award"></i>{{ item.text }}
        </span>
      </div>
      <div v-if="attrs.length" class="pc-attrs">
        <div v-for="(item, index) in attrs" :key="item.name + index" class="attr">
          <span class="an">{{ item.name }}</span>
          <div class="ab">
            <i v-if="item.score != null" :class="'v-' + tierOf(item.score)" :style="{ width: item.score + '%' }"></i>
          </div>
          <span class="av">{{ item.score ?? '—' }}</span>
        </div>
      </div>
      <p v-if="!loading && (statError || profileError)" class="pc-message" role="alert">
        {{ statError ? '画像统计加载失败' : '画像档案加载失败' }}
        <button type="button" class="pc-retry" @click="$emit('retry')">重试</button>
      </p>
      <p v-else-if="!loading && overallIndex == null && !hasDimensionScores" class="pc-message">
        暂无画像统计数据
      </p>
    </div>
  </section>
</template>

<script>
import { mixin } from 'auth-layout-zw';
import { scoreTier } from '@/constants/growth-portrait';

function normalizeScore(score, topScore) {
  if (
    (typeof score !== 'number' && (typeof score !== 'string' || !score.trim()))
    || (typeof topScore !== 'number' && (typeof topScore !== 'string' || !topScore.trim()))
  ) {
    return null;
  }
  const value = Number(score);
  const total = Number(topScore);
  return Number.isFinite(value) && Number.isFinite(total) && total > 0
    ? Math.round(Math.min(100, Math.max(0, value * 100 / total)))
    : null;
}

export default {
  name: 'PortraitPlayerCard',
  props: {
    teacherName: { type: String, default: '' },
    teacherAvatar: { type: String, default: '' },
    profileSlots: { type: Object, default: () => ({}) },
    dimStat: { type: Object, default: null },
    statError: { type: Boolean, default: false },
    profileError: { type: Boolean, default: false },
    loading: { type: Boolean, default: false }
  },
  computed: {
    avatarLoadError() {
      return mixin.avatarLoadError;
    },
    attrs() {
      const dimensions = this.dimStat?.dimensions;
      return Array.isArray(dimensions) ? dimensions.map(item => ({
        name: item.dimensionTitle,
        score: normalizeScore(item.score, item.topScore)
      })) : [];
    },
    hasDimensionScores() {
      return this.attrs.some(item => item.score != null);
    },
    overallIndex() {
      return normalizeScore(this.dimStat?.totalScore, this.dimStat?.totalTopScore);
    },
    typeTag() {
      return this.dimStat?.scoreType?.typeName || '';
    },
    subject() {
      const subject = Object.values(this.profileSlots).flat().find(item => Number(item.bindType) === 4);
      return this.profileSlots.pos?.[0]?.text || subject?.text || '';
    },
    meta() {
      return (this.profileSlots.meta || []).map(item => item.text).join(' · ');
    },
    badgeList() {
      return this.profileSlots.badges || [];
    }
  },
  methods: {
    tierOf: scoreTier
  }
};
</script>

<style scoped>
.pc-avatar-img { width: 100%; height: 100%; border-radius: inherit; object-fit: cover; }
.pc-avatar > span { margin: 0; color: inherit; font: inherit; }
.pc-message { margin: 16px 0 0; color: #c9d4e6; position: relative; }
.pc-retry { color: inherit; background: transparent; border: 0; text-decoration: underline; cursor: pointer; }
</style>
