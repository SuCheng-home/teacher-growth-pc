<template>
  <section class="gh-panel gh-ai" aria-labelledby="gh-ai-title">
    <header class="gh-ai-brand">
      <img class="gh-buddy-mark" src="@/assets/home/ai-assistant.jpg" width="52" height="52" alt="" />
      <h2 id="gh-ai-title">教师成长Buddy</h2>
    </header>
    <form class="gh-ai-ask" @submit.prevent="submit">
      <label for="gh-ai-input" class="gh-sr">向教师成长Buddy提问</label>
      <textarea
        id="gh-ai-input"
        v-model="input"
        rows="1"
        maxlength="500"
        :placeholder="focused ? '输入你的问题…' : animatedHint"
        @focus="focusInput"
        @blur="blurInput"
        @keydown.enter="onEnter"
      ></textarea>
      <button type="submit" class="gh-send" :disabled="!input.trim()" aria-label="发送">
        <i class="el-icon-top" aria-hidden="true"></i>
      </button>
    </form>
    <button ref="entry" type="button" class="gh-chat-entry" aria-haspopup="dialog"
      aria-label="进入教师成长Buddy对话室" @click="$emit('ask', '')">
      进入对话室 <span aria-hidden="true">→</span>
    </button>
  </section>
</template>

<script>
const HINTS = ['我的下阶段职称还差什么？', '我的档案还缺哪些材料？', '我在哪方面材料缺？'];

export default {
  name: 'GhAiPanel',
  data() {
    return { input: '', focused: false, animatedHint: HINTS[0], hintIndex: 0 };
  },
  mounted() {
    this.motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.motion.addListener(this.startHints);
    this.startHints();
  },
  beforeDestroy() {
    clearTimeout(this.hintTimer);
    this.motion.removeListener(this.startHints);
  },
  methods: {
    startHints() {
      clearTimeout(this.hintTimer);
      if (this.focused || this.input || !this.motion) return;
      const hint = HINTS[this.hintIndex % HINTS.length];
      if (this.motion.matches) {
        this.animatedHint = hint;
        return;
      }
      let length = 1;
      const type = () => {
        this.animatedHint = hint.slice(0, length++);
        if (length <= hint.length) this.hintTimer = setTimeout(type, 90);
        else this.hintTimer = setTimeout(() => { this.hintIndex++; this.startHints(); }, 3200);
      };
      type();
    },
    focusInput() {
      this.focused = true;
      clearTimeout(this.hintTimer);
    },
    blurInput() {
      this.focused = false;
      this.startHints();
    },
    submit() {
      const question = this.input.trim();
      if (!question) return;
      this.$emit('ask', question);
      this.input = '';
      this.startHints();
    },
    focusEntry() {
      this.$refs.entry.focus();
    },
    // 回车发送、Shift+回车换行；输入法组字中不发送
    onEnter(e) {
      if (e.shiftKey || e.isComposing || e.keyCode === 229) return;
      e.preventDefault();
      this.submit();
    }
  }
};
</script>
