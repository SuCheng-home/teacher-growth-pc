<template>
  <aside class="buddy-history" aria-label="对话管理">
    <div class="history-tools">
      <button type="button" class="new-chat" :disabled="locked" @click="start">
        <i class="el-icon-edit-outline" aria-hidden="true"></i> 新建对话
      </button>
      <button type="button" class="history-toggle" :aria-expanded="String(expanded)" @click="expanded = !expanded">
        <i class="el-icon-time" aria-hidden="true"></i> 历史对话
      </button>
    </div>
    <div class="history-body" :class="{ expanded }">
      <h2>历史对话</h2>
      <ul>
        <li v-for="s in sessions" :key="s.conversation_id" :class="{ selected: s.conversation_id === currentId }">
          <button class="session" type="button" :title="s.title" :disabled="locked"
            :aria-current="s.conversation_id === currentId ? 'true' : null" @click="select(s.conversation_id)">
            <i class="el-icon-chat-line-round" aria-hidden="true"></i><span>{{ s.title || '新对话' }}</span>
          </button>
          <button class="del" type="button" :disabled="locked" :aria-label="'删除对话 ' + (s.title || '')"
            @click="confirmId = s.conversation_id"><i class="el-icon-delete" aria-hidden="true"></i></button>
          <div v-if="confirmId === s.conversation_id" class="confirm">
            删除这段对话？
            <button type="button" @click="confirmId = ''">保留</button>
            <button type="button" :disabled="locked" @click="remove">删除</button>
          </div>
        </li>
      </ul>
      <p v-if="loading">正在加载…</p>
      <button v-else-if="error" type="button" class="more" @click="$emit('load')">加载失败，重试</button>
      <button v-else-if="more" type="button" class="more" @click="$emit('load')">更多历史对话</button>
      <p v-else-if="!sessions.length">暂无历史对话</p>
    </div>
  </aside>
</template>

<script>
export default {
  name: 'AiChatHistory',
  props: {
    sessions: { type: Array, required: true }, currentId: { type: String, default: '' },
    locked: Boolean, loading: Boolean, error: Boolean, more: Boolean
  },
  data() { return { expanded: false, confirmId: '' }; },
  methods: {
    start() { this.expanded = false; this.confirmId = ''; this.$emit('new'); },
    select(id) { this.expanded = false; this.confirmId = ''; this.$emit('select', id); },
    remove() { this.$emit('remove', this.confirmId); this.confirmId = ''; }
  }
};
</script>

<style scoped>
.buddy-history { min-height: 0; display: flex; flex-direction: column; background: #f5f7fc; border-right: 1px solid var(--line); padding: 24px 14px; }
.history-tools { display: flex; gap: 12px; }
.new-chat { width: 100%; justify-content: center; gap: 9px; padding: 10px 12px; border: 1px solid #d8e3f7; color: var(--primary-deep); background: white; border-radius: 10px; font-weight: 600; }
.new-chat:hover { background: #eaf2ff; }
.history-toggle { display: none; }
.history-body { min-height: 0; overflow-y: auto; }
h2 { margin: 30px 9px 9px; font-size: 13px; color: #586981; }
ul { padding: 0; margin: 0; list-style: none; }
li { display: flex; align-items: center; flex-wrap: wrap; margin: 2px 0; border-radius: 9px; }
li:hover, li:focus-within { background: #edf1f9; }
li.selected { background: #e4edfd; color: #194eaa; }
.session { flex: 1; min-width: 0; gap: 8px; padding: 10px 6px 10px 9px; text-align: left; }
.session span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.del { padding: 8px; opacity: 0; }
li:hover .del, li:focus-within .del { opacity: 1; }
.confirm { flex: 0 0 100%; padding: 5px; font-size: 12px; }
.confirm button { padding: 3px; color: var(--primary-deep); }
.more, p { padding: 8px; font-size: 13px; color: #62738c; }
button:disabled { opacity: .55; cursor: default; }
@media (hover: none) { .del { opacity: 1; } }
@media (max-width: 700px) {
  .buddy-history { padding: 8px 16px; border: 0; border-bottom: 1px solid var(--line); }
  .new-chat { width: auto; padding: 6px 12px; }
  .history-tools { justify-content: space-between; }
  .history-toggle { display: inline-flex; color: var(--body); }
  .history-body { display: none; }
  .history-body.expanded { display: block; max-height: 28vh; padding-top: 6px; }
  h2 { display: none; }
}
</style>
