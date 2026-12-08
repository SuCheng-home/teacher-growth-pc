<template>
  <figure class="gh-dev-radar">
    <div v-show="chartable" ref="chart" class="gh-dev-radar-canvas" role="img" :aria-label="ariaLabel"></div>
    <dl v-if="series && !chartable" class="gh-radar-values">
      <div v-for="d in series.dims" :key="d.name"><dt>{{ d.name }}</dt><dd>{{ d.value }}%</dd></div>
    </dl>
    <figcaption v-if="series" class="gh-radar-caption">
      <div class="gh-dev-radar-legend">
        <span><i class="solid" aria-hidden="true"></i>{{ series.mode === 'peer' ? '我的分位' : '维度得分率' }}</span>
        <span v-if="chartable && series.median"><i class="dash" aria-hidden="true"></i>50 分位参考线</span>
      </div>
      <template v-if="series.mode === 'peer'">
        <dl class="gh-peer-notes">
          <div v-for="group in series.groups" :key="group.key">
            <dt :class="'gh-peer-' + group.key">{{ group.label }}</dt>
            <dd>{{ group.names.join('、') }}</dd>
          </div>
        </dl>
        <p class="gh-peer-scope"><template v-if="series.scope">{{ series.scope }} · </template>非官方评分</p>
      </template>
    </figcaption>
    <gh-state v-else :state="state" error-text="发展数据加载失败" @retry="$emit('retry')" />
  </figure>
</template>
<script>
import * as echarts from 'echarts/core';
import { RadarChart } from 'echarts/charts';
import { TooltipComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import GhState from './gh-state.vue';

echarts.use([RadarChart, TooltipComponent, CanvasRenderer]);

const COLORS = {
  教学实践: '#245bb7', 教研科研: '#7852a9', 德育工作: '#12836a',
  示范引领: '#a15b16', 管理履职: '#aa526e', 专业研修: '#167c91'
};

export default {
  name: 'GhDevRadar',
  components: { GhState },
  props: { series: { type: Object, default: null }, state: { type: Object, required: true } },
  computed: {
    chartable() { return this.series && this.series.dims.length >= 3; },
    ariaLabel() {
      if (!this.series) return '';
      const metric = this.series.mode === 'peer' ? '组内分位' : '得分率';
      return metric + '，' + this.series.dims.map(d => d.name + ' ' + d.value + '%').join('，');
    }
  },
  watch: { series() { this.$nextTick(this.render); } },
  mounted() {
    this.ro = new ResizeObserver(() => {
      const el = this.$refs.chart;
      if (!this.chartable || !el.clientWidth) return;
      if (!this.chart) { this.render(); return; }
      this.chart.resize();
      this.chart.setOption({ radar: this.layout() });
    });
    this.ro.observe(this.$refs.chart);
    this.render();
  },
  beforeDestroy() {
    this.ro.disconnect();
    if (this.chart) this.chart.dispose();
  },
  methods: {
    layout() {
      const el = this.$refs.chart;
      const labelWidth = Math.min(78, Math.ceil(el.clientWidth * 0.19));
      return {
        radius: Math.max(20, Math.min(el.clientHeight / 2 - 44, el.clientWidth / 2 - labelWidth - 8)),
        axisNameGap: 7,
        axisName: { fontSize: 13, fontWeight: 600, lineHeight: 18, width: labelWidth, overflow: 'truncate' }
      };
    },
    render() {
      if (!this.chartable || !this.$refs.chart?.clientWidth) return;
      if (!this.chart) this.chart = echarts.init(this.$refs.chart);
      const dims = this.series.dims;
      const data = [];
      if (this.series.median) {
        data.push({
          name: '50 分位参考线', value: dims.map(() => 50), symbol: 'none',
          lineStyle: { color: '#99702e', type: 'dashed', width: 1.6 }
        });
      }
      data.push({
        name: this.series.mode === 'peer' ? '我的分位' : '维度得分率',
        value: dims.map(d => d.value), symbol: 'circle', symbolSize: 7,
        lineStyle: { color: '#2569dd', width: 2.8 },
        itemStyle: { color: '#2569dd', borderColor: '#fff', borderWidth: 1.6 },
        areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 1, 1, [
          { offset: 0, color: 'rgba(76,103,228,.36)' }, { offset: 1, color: 'rgba(29,183,166,.24)' }
        ]) }
      });
      this.chart.setOption({
        animation: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
        textStyle: { fontFamily: "'PingFang SC','Microsoft YaHei',sans-serif" },
        tooltip: {
          trigger: 'item', renderMode: 'richText', confine: true,
          formatter: point => point.name === '50 分位参考线' ? point.name
            : dims.map(d => d.name + '  ' + d.value + '%').join('\n')
        },
        radar: {
          ...this.layout(), center: ['50%', '50%'], splitNumber: 4,
          indicator: dims.map(d => ({ name: d.name + '\n' + d.value + '%', max: 100, color: COLORS[d.name] || '#395887' })),
          splitArea: { areaStyle: { color: ['#f2f6ff', '#fbfdff'] } },
          splitLine: { lineStyle: { color: '#cbd9ee' } }, axisLine: { lineStyle: { color: '#cedcf0' } }
        },
        series: [{ type: 'radar', data, animationDuration: 550 }]
      }, true);
    }
  }
};
</script>
