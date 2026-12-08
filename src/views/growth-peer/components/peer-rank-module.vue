<template>
  <!-- 综合分析-综合分位模块：纯展示，数据全部来自 result -->
  <div class="bench-col">
    <div class="rank-cap">综合发展对比</div>
    <template v-if="percent != null">
      <div class="rank-big num">
        <small>超过同组</small>
        {{ percent.toFixed(1) }}<span class="pct">%</span>
        <small>的教师</small>
      </div>
      <div class="rank-sub">「{{ result.groupLabel }}」组 · 共 {{ result.size }} 人</div>
      <meter class="rank-bar" :value="percent" min="0" max="100" aria-label="超过同组教师的比例"></meter>
      <div class="rank-scale num" aria-hidden="true"><span>0%</span><span>100%</span></div>
    </template>
    <div v-else class="rank-sub">{{ result.degrade ? '样本不足，暂不输出综合分位' : '暂无综合对比结果' }}</div>
  </div>
</template>

<script>
export default {
  name: 'PeerRankModule',
  props: {
    result: { type: Object, required: true }
  },
  computed: {
    percent() {
      return this.result.degrade ? null : this.result.exceededPercent;
    }
  }
};
</script>
