<template>
  <transition name="sr-modal">
    <div v-if="visible" class="sr-modal-mask" @click.self="$emit('close')">
      <div class="sr-modal wide" role="dialog" aria-modal="true" aria-label="候选人横向对比">
        <header class="sr-modal-head">
          <h3>候选人横向对比（{{ teachers.length }} / 3）</h3>
          <button type="button" class="sr-icon-close" aria-label="关闭" @click="$emit('close')">×</button>
        </header>

        <div class="sr-modal-body">
          <div v-if="!teachers.length" class="sr-empty-box">
            请在列表中勾选最多 3 位教师加入对比
          </div>
          <div v-else class="sr-compare-grid" :style="{ gridTemplateColumns: `repeat(${teachers.length}, minmax(0, 1fr))` }">
            <article v-for="item in teachers" :key="item.id" class="sr-compare-col">
              <div class="sr-compare-top">
                <div class="sr-compare-id">
                  <strong>{{ item.姓名 }}</strong>
                  <span>{{ item.主教学科 }} · {{ item.最高学历 }}</span>
                </div>
                <span class="sr-badge" :class="'is-' + item.tier">
                  {{ item.rank ? `第 ${item.rank} 顺位` : item.tierTag }}
                </span>
              </div>

              <div class="sr-compare-score">
                <span>综合评定</span>
                <strong class="num">{{ item.score }}</strong>
              </div>

              <div class="sr-compare-checks">
                <div v-for="chk in item.checks" :key="chk.code" class="sr-compare-rule" :class="'st-' + chk.status">
                  <span class="sr-rule-dot">{{ chk.status === 'pass' ? '✓' : '×' }}</span>
                  <div class="sr-rule-text">
                    <b>{{ chk.label }}</b>
                    <small>{{ chk.reason }}</small>
                  </div>
                </div>
              </div>

              <div class="sr-compare-foot">
                <button type="button" class="sr-btn-primary sm" @click="$emit('open-form', item)">生成申报表</button>
                <button type="button" class="sr-btn-ghost sm" @click="$emit('remove', item.id)">移出</button>
              </div>
            </article>
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>

<script>
export default {
  name: 'CompareModal',
  props: {
    visible: { type: Boolean, default: false },
    teachers: { type: Array, default: () => [] }
  }
};
</script>
