<template>
  <!-- 输入框下方的胶囊下拉（分析维度 / 评审场景），选中即向 AI 小助手发问 -->
  <el-dropdown trigger="click" placement="bottom-start" :disabled="!items.length" @command="(v) => $emit('select', v)" @visible-change="open = $event">
    <button type="button" class="gh-chip" :class="{ on: open }" :disabled="!items.length" aria-haspopup="menu">
      <i :data-lucide="icon"></i>{{ label }}
      <span class="caret" :class="{ up: open }" aria-hidden="true"><i data-lucide="chevron-down"></i></span>
    </button>
    <el-dropdown-menu slot="dropdown" class="gh-chip-dropdown">
      <el-dropdown-item v-for="it in items" :key="it.value" :command="it.value">
        <span class="gcd-row">
          <span v-if="it.color" class="dot" :style="{ background: it.color }" aria-hidden="true"></span>
          <span class="lb">{{ it.label }}</span>
          <span v-if="it.hint" class="ht">{{ it.hint }}</span>
        </span>
      </el-dropdown-item>
    </el-dropdown-menu>
  </el-dropdown>
</template>

<script>
export default {
  name: 'GhChipMenu',
  props: {
    label: { type: String, required: true },
    icon: { type: String, default: 'layout-grid' },
    /* [{ value, label, hint, color }] */
    items: { type: Array, default: () => [] }
  },
  data() {
    return { open: false };
  }
};
</script>
