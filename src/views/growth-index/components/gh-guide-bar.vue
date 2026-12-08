<template>
  <section v-if="current" class="gh-guide" aria-label="Buddy 建议">
    <div class="gh-guide-head">
      <router-link :to="current.to" class="gh-guide-source" :title="current.source">
        <i class="el-icon-document" aria-hidden="true"></i>{{ current.source }}
      </router-link>
      <button type="button" class="gh-guide-link" @click="dismiss">忽略</button>
    </div>
    <p :key="current.key">{{ current.text }}</p>
  </section>
</template>

<script>
/* 已忽略建议记在本地（按文本），同一条建议不再反复出现 */
const STORAGE_KEY = 'tg-home-guide-dismissed';
const MAX_KEEP = 200;

function loadDismissed() {
  try {
    const list = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(list) ? list : [];
  } catch (e) {
    return [];
  }
}

export default {
  name: 'GhGuideBar',
  props: {
    /* buildSuggestions() 结果：[{ key, text, source, to }] */
    guides: { type: Array, default: () => [] }
  },
  data() {
    return { dismissed: loadDismissed(), index: 0 };
  },
  computed: {
    remain() {
      return this.guides.filter((g) => this.dismissed.indexOf(g.text) < 0);
    },
    current() {
      return this.remain.length ? this.remain[this.index % this.remain.length] : null;
    }
  },
  watch: {
    guides() {
      this.index = 0;
    }
  },
  methods: {
    dismiss() {
      if (!this.current) return;
      this.dismissed = this.dismissed.concat(this.current.text).slice(-MAX_KEEP);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.dismissed));
      } catch (e) {
        // 存储不可用时仅本次生效
      }
      if (this.index >= this.remain.length) this.index = 0;
    }
  }
};
</script>
