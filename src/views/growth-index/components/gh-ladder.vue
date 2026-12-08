<template>
  <div class="gh-ladder">
    <gh-state v-if="state.loading || state.error" :state="state" error-text="成长愿景加载失败" @retry="$emit('retry')" />
    <ul v-else class="gh-vision-list">
      <li v-for="axis in axes" :key="axis.key" class="gh-vision-row">
        <header>
          <h4><i :class="axis.icon" aria-hidden="true"></i>{{ axis.name }}</h4>
          <router-link v-if="axis.tg" class="gh-tone" :class="'tone-' + axis.badge.tone"
            :to="{ path: '/growth/vision', query: { tg: axis.tg } }" :aria-label="'查看' + axis.targetText + '愿景评估'">
            {{ axis.badge.label }}<i class="el-icon-arrow-right" aria-hidden="true" />
          </router-link>
          <router-link v-else class="gh-more" to="/growth/vision">设置愿景<i class="el-icon-arrow-right" aria-hidden="true" /></router-link>
        </header>
        <div class="gh-vision-path">
          <div v-if="axis.currentText" class="gh-vision-current"><small>当前</small><strong>{{ axis.currentText }}</strong></div>
          <span v-if="axis.currentText && axis.targetText && axis.currentText !== axis.targetText && (!axis.badge || axis.badge.label !== '已达成')"
            class="gh-vision-rise" aria-hidden="true"></span>
          <div v-if="axis.targetText" class="gh-vision-target"><small><i class="el-icon-s-flag" aria-hidden="true"></i>目标</small><strong>{{ axis.targetText }}</strong></div>
        </div>
      </li>
    </ul>
  </div>
</template>
<script>
import GhState from './gh-state.vue';
export default {
  name: 'GhLadder',
  components: { GhState },
  props: { axes: { type: Array, default: () => [] }, state: { type: Object, required: true } }
};
</script>
