<template>
  <div class="aih-root" :class="{ 'is-inpage': inPage, 'is-bare': bare }" :style="rootStyle">
    <ai-chat-history v-if="inPage" :sessions="sessions" :current-id="currentConvId" :locked="busy || uploading || deleting"
      :loading="loadingSessions" :error="sessionsError" :more="nextOffset != null"
      @new="newSession" @select="switchSession" @remove="removeSession" @load="loadSessions"/>
    <section class="aih-content" :class="{ 'is-welcome': inPage && showWelcome }" :aria-label="title">
      <div v-if="inPage && !showWelcome" class="buddy-thread-title">
        <img :src="mascot" alt="" v-if="mascot"/>
        <strong>{{ activeTitle || title }}</strong>
      </div>
      <!-- 头部（bare 形态由宿主自绘头部与输入框，这里只保留消息区） -->
      <div v-if="!bare && !inPage" class="aih-head">
        <span class="aih-dot"></span>
        <div class="aih-hd">
          <b>{{ title }}</b>
          <small v-if="contextLabel">{{ contextLabel }}</small>
        </div>
        <div class="aih-sess-wrap">
          <button type="button" class="aih-btn" title="新建会话" @click="newSession">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 5v14M5 12h14"/></svg>
          </button>
          <button type="button" class="aih-btn" title="切换会话" @click="toggleSess">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 6h16M4 12h16M4 18h10"/></svg>
          </button>
          <div v-show="sessOpen" class="aih-sess-list">
            <div
              v-for="sess in sessions"
              :key="sess.conversation_id"
              class="aih-sess-item"
              :class="{ on: sess.conversation_id === currentConvId }"
              @click="switchSession(sess.conversation_id)"
            >
              <span class="aih-dot2"></span>
              <span class="aih-sess-t">{{ sess.title || '未命名会话' }} · {{ sess.message_count || 0 }} 条</span>
              <i class="aih-sess-del" title="删除会话" @click.stop="removeSession(sess.conversation_id)">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13"/></svg>
              </i>
            </div>
            <div v-if="!sessions.length" class="aih-sess-empty">暂无历史会话</div>
          </div>
        </div>
        <div class="aih-btns">
          <button type="button" class="aih-btn" title="清空当前对话" @click="clearCurrent">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13"/></svg>
          </button>
          <button v-if="!inPage" type="button" class="aih-btn" title="关闭" @click="$emit('close')">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M6 6l12 12M18 6L6 18"/></svg>
          </button>
        </div>
      </div>

      <!-- 消息区 -->
      <div v-show="!inPage || !showWelcome" ref="msgs" class="aih-msgs" aria-label="对话消息">
        <button v-if="historyError" type="button" class="aih-hist" @click="loadMessages(currentConvId)">消息加载失败，点击重试</button>
        <div v-if="loadingHistory" class="aih-hist">正在加载历史消息…</div>
        <template v-else-if="!bare && !inPage">
          <div v-if="!messages.length" class="aih-hist">暂无对话记录 · 可在下方提问</div>
          <div v-else class="aih-hist">当前会话 · 共 {{ messages.length }} 条</div>
        </template>

        <div
          v-for="msg in messages"
          :key="msg.id"
          class="aih-msg"
          :class="msg.role === 'user' ? 'user' : 'bot'"
        >
          <div class="aih-copy-body">
            <!-- 用户消息：纯文本 -->
            <template v-if="msg.role === 'user'">
              <div v-if="msg.text" class="aih-msg-text">{{ msg.text }}</div>
              <div v-if="msg.files && msg.files.length" class="aih-files">
                <span v-for="(f, fi) in msg.files" :key="fi" class="aih-file-chip">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M21 11.5l-8.5 8.5a6 6 0 01-8.5-8.5l8.5-8.5a4 4 0 015.7 5.7l-8.5 8.5a2 2 0 01-2.8-2.8l7.8-7.8"/></svg>
                  {{ f.name }}
                </span>
              </div>
            </template>

            <!-- 助手消息 -->
            <template v-else>
              <div v-if="msg.streaming && !msg.text" class="aih-typing"><i></i><i></i><i></i></div>
              <ai-chat-result v-else-if="msg.result" :result="msg.result" :fallback-text="msg.text" />
              <div v-else-if="msg.text" class="aih-msg-text">{{ msg.text }}<span v-if="msg.streaming" class="aih-caret"></span></div>
              <div v-if="msg.error" class="aih-err">{{ msg.error }}</div>
              <span v-if="msg.src" class="aih-src">{{ msg.src }}</span>
            </template>
          </div>
          <div v-if="(inPage && !msg.streaming) || canFeedback(msg)" class="aih-fb">
            <button v-if="inPage && !msg.streaming" type="button" class="aih-copy" :aria-label="msg.role === 'user' ? '复制提问' : '复制回答'"
              @click="copyMessage($event.currentTarget)">
              <i class="el-icon-document-copy" aria-hidden="true"></i> 复制
            </button>
            <template v-if="canFeedback(msg)">
              <button
                type="button"
                class="aih-fb-btn"
                :class="{ on: msg.feedback && msg.feedback.rating === 'like' }"
                :aria-pressed="String(!!msg.feedback && msg.feedback.rating === 'like')"
                title="有帮助"
                @click="sendFeedback(msg, 'like')"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M7 11v9M7 11l4-8a2 2 0 013 2l-1 6h5a2 2 0 012 2.3l-1.2 6A2 2 0 0118 20H7"/></svg>
              </button>
              <button
                type="button"
                class="aih-fb-btn"
                :class="{ on: msg.feedback && msg.feedback.rating === 'dislike' }"
                :aria-pressed="String(!!msg.feedback && msg.feedback.rating === 'dislike')"
                title="待改进"
                @click="sendFeedback(msg, 'dislike')"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M17 13V4M17 13l-4 8a2 2 0 01-3-2l1-6H6a2 2 0 01-2-2.3l1.2-6A2 2 0 018 4h9"/></svg>
              </button>
            </template>
          </div>
        </div>
      </div>

      <div v-if="!bare" class="aih-compose">
        <div v-if="inPage && showWelcome" class="buddy-welcome">
          <img v-if="mascot" :src="mascot" alt="教师成长Buddy"/>
          <h1>今天想聊聊哪方面的成长？</h1>
        </div>
        <quick-prompts v-if="!inPage && showQuickPrompts" :prompts="quickList" @ask="ask" />
        <div class="aih-input-box">
          <!-- 待发附件（由业务上传后回传） -->
          <div v-if="files.length" class="aih-pending">
            <span v-for="(f, fi) in files" :key="fi" class="aih-file-chip">
              {{ f.name || f.fileName }}
              <button class="aih-chip-x" type="button" :disabled="busy || uploading" :aria-label="'移除 ' + (f.name || f.fileName)" @click="removeFile(fi)">×</button>
            </span>
          </div>

          <!-- 输入行 -->
          <div class="aih-form">
            <button v-if="enableVoice" type="button" class="aih-ibtn" title="语音输入" @click="voiceInput">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/></svg>
            </button>
            <button
              v-if="enableAttachment"
              type="button"
              class="aih-ibtn"
              :title="uploading ? '正在上传附件…' : '添加附件'"
              :disabled="busy || uploading || loadingHistory"
              @click="triggerUpload"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M21 11.5l-8.5 8.5a6 6 0 01-8.5-8.5l8.5-8.5a4 4 0 015.7 5.7l-8.5 8.5a2 2 0 01-2.8-2.8l7.8-7.8"/></svg>
            </button>
            <textarea ref="input" v-model="draftText" rows="2" maxlength="4000" :placeholder="placeholder"
              aria-label="对话问题" :disabled="busy || loadingHistory" @keydown.enter="onEnter"></textarea>
            <button v-if="busy" type="button" class="aih-send is-cancel" :disabled="!canCancel" @click="cancelRun">停止生成</button>
            <button v-else type="button" class="aih-send" :disabled="!draftText.trim() || loadingHistory || uploading || historyError" @click="submitInput">
              {{ uploading ? '上传中…' : '发送' }}
            </button>
          </div>
        </div>
        <quick-prompts v-if="inPage && showQuickPrompts" :prompts="quickList" @ask="ask" />
      </div>
      <div v-if="note" class="aih-note" role="status">{{ note }}</div>
    </section>
    <slot v-if="inPage" name="navigation"></slot>
  </div>
</template>

<script>
import {
  chatConversationCreate,
  chatConversationPage,
  chatConversationGet,
  chatConversationDelete,
  chatMessagePage,
  chatMessageFeedback,
  chatAgentSubmit,
  chatRunStatus,
  chatRunCancel
} from './api'
import { observeAgentRun } from './sse'
import { genClientId, getAiChatConfig } from './config'
import AiChatResult from './ai-chat-result.vue'
import AiChatHistory from './ai-chat-history.vue'
import {
  AI_CHAT_SCENE,
  MESSAGE_STATUS,
  FEEDBACK_RATING,
  RUN_STATUS,
  RUN_FINAL_STATUSES,
  CONVERSATION_PAGE_SIZE,
  MESSAGE_PAGE_SIZE,
  MAX_MESSAGES
} from './constants'

const QuickPrompts = {
  functional: true,
  props: { prompts: { type: Array, required: true } },
  render(h, { props, listeners }) {
    return h('div', { class: 'aih-quick', attrs: { role: 'group', 'aria-label': '快捷提问' } },
      props.prompts.map((question, index) => h('button', {
        key: index,
        attrs: { type: 'button' },
        on: { click: () => listeners.ask(question) }
      }, question))
    )
  }
}

export default {
  name: 'AiChatPanel',
  components: { AiChatResult, AiChatHistory, QuickPrompts },
  props: {
    mascot: { type: String, default: '' },
    uploading: Boolean,
    // 业务场景 code
    scene: { type: String, default: AI_CHAT_SCENE.TEACHER_DATA },
    // 头部副标题（页面名 · 用户信息）
    contextLabel: { type: String, default: '' },
    // 头部主标题
    title: { type: String, default: '教师发展 AI 助手' },
    // 输入框占位文案
    placeholder: { type: String, default: '请输入你的问题…' },
    // 快捷提问；不传用默认
    quickPrompts: { type: Array, default: null },
    // 是否启用语音输入
    enableVoice: { type: Boolean, default: true },
    // 是否启用附件（点击触发业务上传）
    enableAttachment: { type: Boolean, default: true },
    // 待发送附件列表：由业务上传后回传，每项 { name, url }，支持 .sync
    files: { type: Array, default: () => [] },
    // 上传回调：点击附件按钮时调用，上传能力由业务实现（也可监听 upload 事件）
    onUpload: { type: Function, default: null },
    // 内嵌整页形态（无关闭按钮、撑满容器）
    inPage: { type: Boolean, default: false },
    // 内嵌面板高度
    height: { type: String, default: '' },
    // 打开时恢复到该会话（关闭重开恢复历史）；为空时展示新会话，不自动命中上一次会话
    initialConvId: { type: String, default: '' },
    // 只渲染消息区（无头部 / 快捷提问 / 输入行）：宿主自带输入框，经 ref 调用 ask / cancelRun / newSession，
    // 并监听 state-change 同步生成中与消息条数
    bare: { type: Boolean, default: false }
  },
  data() {
    return {
      sessions: [],
      loadingSessions: false,
      sessionsError: false,
      nextOffset: null,
      deleting: false,
      historyError: false,
      canCancel: false,
      currentConvId: '',
      messages: [],
      draftText: '',
      busy: false,
      sessOpen: false,
      loadingHistory: false,
      note: ''
    }
  },
  computed: {
    activeTitle() {
      const session = this.sessions.find(s => s.conversation_id === this.currentConvId)
      return session && session.title
    },
    showWelcome() {
      return !this.messages.length && !this.loadingHistory && !this.historyError
    },
    quickList() {
      return this.quickPrompts || []
    },
    showQuickPrompts() {
      return this.quickList.length > 0 && this.showWelcome && !this.busy
    },
    // 主题色经 CSS 变量注入组件内部，不依赖宿主全局样式
    rootStyle() {
      const theme = getAiChatConfig().theme || {}
      const vars = {
        '--aichat-primary': theme.primary || '#2f74e8',
        '--aichat-primary-dark': theme.primaryDark || '#1d6ae5',
        '--aichat-primary-soft': theme.primarySoft || '#f2f6fb'
      }
      const size = this.inPage && this.height ? { height: this.height } : {}
      return Object.assign({}, vars, size)
    }
  },
  watch: {
    // 会话切换/新建时回传宿主，供关闭弹框后重开时恢复历史会话
    currentConvId(val) {
      this.$emit('conversation-change', val)
    },
    // 生成中 / 消息条数变化回传宿主（bare 形态下宿主据此切换发送 / 取消按钮）
    busy() {
      this.emitState()
    },
    'messages.length'() {
      this.emitState()
    }
  },
  created() {
    this.agent = null
    this.activeBot = null
    this.currentRunId = ''
    this.pendingSubmission = null
    this.msgSeq = 0
    this.historyRequest = 0
    // 打字机：目标全文、已揭示长度、当前流式气泡、逐字定时器
    this.typeTarget = ''
    this.typeShown = 0
    this.typeBot = null
    this.typeTimer = null
  },
  mounted() {
    this.loadSessions()
  },
  beforeDestroy() {
    this.closeStream()
    this.clearTypeTimer()
    clearTimeout(this._noteTimer)
  },
  methods: {
    // ---------- 会话 ----------
    async loadSessions() {
      if (this.loadingSessions) return
      this.loadingSessions = true
      this.sessionsError = false
      const offset = this.nextOffset || 0
      try {
        const { data } = await chatConversationPage({ scene: this.scene, offset, limit: CONVERSATION_PAGE_SIZE })
        const items = data.items || []
        const ids = new Set(this.sessions.map(s => s.conversation_id))
        this.sessions = this.sessions.concat(items.filter(s => !ids.has(s.conversation_id)))
        this.nextOffset = data.next_offset
        if (!offset && this.initialConvId && !this.currentConvId && this.sessions.some(s => s.conversation_id === this.initialConvId)) {
          this.switchSession(this.initialConvId)
        }
      } catch {
        this.sessionsError = true
      } finally {
        this.loadingSessions = false
      }
    },
    newSession() {
      if (this.busy || this.uploading) return
      ++this.historyRequest
      this.closeStream()
      this.resetStreamState()
      this.pendingSubmission = null
      this.currentConvId = ''
      this.messages = []
      this.sessOpen = false
      this.draftText = ''
      this.$emit('update:files', [])
      this.loadingHistory = false
      this.historyError = false
      this.note = ''
      this.$nextTick(() => this.$refs.input && this.$refs.input.focus())
    },
    switchSession(convId) {
      if (!convId || this.busy || this.uploading || this.deleting) return
      if (convId === this.currentConvId) {
        if (!this.loadingHistory) this.loadMessages(convId)
        return
      }
      this.newSession()
      this.currentConvId = convId
      this.loadMessages(convId)
    },
    async removeSession(convId) {
      if (this.busy || this.uploading || this.deleting) return
      this.deleting = true
      try {
        await chatConversationDelete(convId)
        this.sessions = this.sessions.filter(s => s.conversation_id !== convId)
        if (this.currentConvId === convId) this.newSession()
      } catch {
        this.flashNote('对话删除失败，请重试')
      } finally {
        this.deleting = false
      }
    },
    clearCurrent() {
      ++this.historyRequest
      this.closeStream()
      this.resetStreamState()
      this.pendingSubmission = null
      this.messages = []
      this.loadingHistory = false
      this.historyError = false
    },
    toggleSess() {
      this.sessOpen = !this.sessOpen
    },

    // ---------- 历史消息 ----------
    async loadMessages(convId) {
      if (!convId) return
      const request = ++this.historyRequest
      this.loadingHistory = true
      this.historyError = false
      try {
        const records = []
        let after = 0
        do {
          const { data } = await chatMessagePage({ conversation_id: convId, after, limit: MESSAGE_PAGE_SIZE })
          if (request !== this.historyRequest || convId !== this.currentConvId || this._isDestroyed) return
          records.push(...(data.items || []))
          if (data.next_after == null || data.next_after <= after) break
          after = data.next_after
        } while (true)
        this.messages = records.map(m => this.normalizeMessage(m))
        this.scrollBottom()
        await this.restoreActiveRun(convId, request)
      } catch {
        if (request === this.historyRequest && convId === this.currentConvId) this.historyError = true
      } finally {
        if (request === this.historyRequest && convId === this.currentConvId) this.loadingHistory = false
      }
    },
    normalizeMessage(raw) {
      const isUser = raw.role === 'user'
      return {
        id: raw.message_id || ('m' + (++this.msgSeq)),
        role: isUser ? 'user' : 'assistant',
        text: raw.text || '',
        files: raw.files || [],
        sequence: raw.sequence,
        result: raw.result || null,
        error: raw.status === 'cancelled' ? '已取消本次回答' : (raw.error || raw.status === 'failed' ? '本条回答生成失败' : ''),
        feedback: raw.feedback || null,
        src: isUser ? '' : this.buildSrc(raw.result, raw.created_at),
        createdAt: raw.created_at || '',
        streaming: false,
        status: raw.status
      }
    },
    buildSrc(result, createdAt) {
      if (result?.is_mock) return '来源：演示数据'
      if (result?.data_updated_at) return '数据时点：' + result.data_updated_at
      if (!createdAt) return ''
      const time = new Date(createdAt)
      return Number.isNaN(time.getTime()) ? String(createdAt) : time.toLocaleString('zh-CN', { hour12: false })
    },

    // ---------- 提问与 AG-UI 流式回答 ----------
    async ask(text) {
      const question = String(text == null ? this.draftText : text).trim()
      if (!question || this.busy || this.uploading || this.loadingHistory || this.historyError || this.deleting) {
        return
      }

      this.busy = true
      const request = ++this.historyRequest
      this.draftText = question
      const files = this.files.map(file => ({
        name: file.name || file.fileName,
        url: file.url || file.attachmentKey
      }))
      let conversationId
      try {
        conversationId = await this.ensureConversation(request)
      } catch {
        if (request === this.historyRequest && !this._isDestroyed) {
          this.busy = false
          this.flashNote('会话创建失败，请稍后重试')
        }
        return
      }
      if (!conversationId || request !== this.historyRequest || this._isDestroyed) {
        return
      }

      const user = this.pushLocal({ role: 'user', text: question, files })
      const bot = this.pushLocal({ role: 'assistant', streaming: true })
      this.activeBot = bot
      this.resetTypewriter(bot)
      await this.submitMessage(conversationId, question, files, user, bot)
    },
    async ensureConversation(request) {
      if (this.currentConvId) {
        return this.currentConvId
      }
      const { data: conversation } = await chatConversationCreate({ scene: this.scene })
      if (request !== this.historyRequest || this._isDestroyed) {
        return ''
      }
      if (!conversation?.conversation_id) {
        throw new Error('缺少会话标识')
      }
      this.currentConvId = conversation.conversation_id
      this.sessions = [conversation, ...this.sessions.filter(item => item.conversation_id !== this.currentConvId)]
      return this.currentConvId
    },
    // 从会话详情恢复服务端尚未结束的执行。
    async restoreActiveRun(conversationId, request) {
      const { data } = await chatConversationGet({ conversation_id: conversationId })
      if (request !== this.historyRequest || conversationId !== this.currentConvId || this._isDestroyed) {
        return
      }
      if (!data?.active_run_id) {
        return
      }
      const last = this.messages[this.messages.length - 1]
      const activeStatuses = [RUN_STATUS.QUEUED, RUN_STATUS.RUNNING, RUN_STATUS.CANCELLING]
      const hasActiveReply = last?.role === 'assistant' && activeStatuses.includes(last.status)
      const bot = hasActiveReply ? last : this.pushLocal({ role: 'assistant', streaming: true })
      bot.streaming = true
      this.activeBot = bot
      this.busy = true
      this.resetTypewriter(bot)
      this.observeRun(conversationId, String(data.active_run_id), bot)
    },
    async submitMessage(conversationId, question, files, user, bot) {
      const campus = { delivery: 'queue' }
      if (files.length) {
        campus.files = files
      }
      // 同一个问题重试沿用 client ID，避免前一个响应丢失后重复投递。
      const key = JSON.stringify([conversationId, question, files])
      if (this.pendingSubmission?.key !== key) {
        this.pendingSubmission = {
          key,
          payload: {
            threadId: conversationId,
            runId: genClientId('request_'),
            messages: [{ id: genClientId('client_'), role: 'user', content: question }],
            tools: [],
            state: {},
            context: [],
            forwardedProps: { campus }
          }
        }
      }

      let delivery
      try {
        const { data } = await chatAgentSubmit(this.pendingSubmission.payload)
        if (!data?.run_id && !data?.message_id && !data?.delivery_status) {
          throw new Error('未收到消息投递回执')
        }
        delivery = data
      } catch (error) {
        if (this.isRunActive(conversationId, '', bot)) {
          this.messages = this.messages.filter(message => message !== user && message !== bot)
          this.resetStreamState()
          this.flashNote(error.response?.status === 409 ? '上一条还在生成中，请稍候' : '消息发送失败，请重试')
        }
        return
      }

      if (!this.isRunActive(conversationId, '', bot)) {
        return
      }
      this.pendingSubmission = null
      this.draftText = ''
      this.$emit('update:files', [])
      bot.messageId = delivery.message_id || ''
      if (!delivery.run_id) {
        bot.text = '消息已提交，等待执行'
        this.finishBot(bot, delivery.delivery_status || RUN_STATUS.QUEUED)
        this.flashNote('消息已排队，稍后可重新打开此会话查看结果')
        return
      }
      this.observeRun(conversationId, String(delivery.run_id), bot)
    },
    observeRun(conversationId, runId, bot) {
      this.currentRunId = runId
      this.canCancel = true
      const active = () => this.isRunActive(conversationId, runId, bot)
      const observer = observeAgentRun({
        conversationId,
        runId,
        onMessagesChange: (messages) => {
          if (active()) {
            this.syncAgentMessages(bot, messages)
          }
        },
        onStateChange: (state) => {
          const run = state?.campus?.run
          if (active() && run) {
            bot.status = run.status || bot.status
            this.applyResult(bot, run.result)
          }
        },
        onFinished: ({ outcome, result, state }) => {
          if (!active()) {
            return
          }
          const run = state?.campus?.run
          this.applyResult(bot, result || run?.result)
          const status = outcome === 'cancelled' ? RUN_STATUS.CANCELLED : RUN_STATUS.SUCCEEDED
          this.agent = null
          this.finishBot(bot, RUN_FINAL_STATUSES.includes(run?.status) ? run.status : status, run?.error)
        },
        onError: (error) => {
          if (active()) {
            this.recoverRun(conversationId, runId, bot, error)
          }
        }
      })
      this.agent = observer.agent
      observer.promise.catch(() => {})
    },
    isRunActive(conversationId, runId, bot) {
      return !this._isDestroyed && this.currentConvId === conversationId &&
        this.currentRunId === runId && this.activeBot === bot
    },
    async recoverRun(conversationId, runId, bot, error) {
      if (this.recoveringRun) {
        return
      }
      this.recoveringRun = bot
      try {
        const { data: run } = await chatRunStatus({ conversation_id: conversationId, run_id: runId })
        if (!this.isRunActive(conversationId, runId, bot)) {
          return
        }
        if (RUN_FINAL_STATUSES.includes(run?.status)) {
          this.applyResult(bot, run.result)
          this.finishBot(bot, run.status, run.error)
          return
        }
      } catch {
        // 保留原始流错误以显示中断状态。
      } finally {
        if (this.recoveringRun === bot) {
          this.recoveringRun = null
        }
      }
      if (this.isRunActive(conversationId, runId, bot)) {
        this.finishBot(bot, RUN_STATUS.FAILED, error)
        this.flashNote('无法继续读取回答，请重新打开此会话查看结果')
      }
    },
    syncAgentMessages(bot, messages) {
      const previousReplies = new Set(this.messages
        .filter(message => message !== bot && message.role === 'assistant')
        .map(message => message.replyId || message.id))
      const reply = messages.slice().reverse().find(message => message.role === 'assistant' &&
        !message.subagentRunId && typeof message.content === 'string' && message.content &&
        !previousReplies.has(message.id))
      if (reply) {
        bot.replyId = reply.id
        this.setReplyText(bot, reply.content)
      }
    },
    setReplyText(bot, content) {
      this.typeBot = bot
      this.typeTarget = content
      this.typeShown = Math.min(this.typeShown, content.length)
      if (content) {
        this.ensureTypeTimer()
      }
    },
    applyResult(bot, result) {
      if (!result || typeof result !== 'object') {
        return
      }
      bot.result = result
      if (typeof result.text === 'string' && result.text) {
        this.setReplyText(bot, result.text)
      }
      bot.src = this.buildSrc(result, bot.createdAt)
    },
    finishBot(bot, status, error) {
      this.flushTypewriter(bot)
      bot.streaming = false
      bot.status = status
      if (status === RUN_STATUS.FAILED || status === RUN_STATUS.CANCELLED) {
        bot.error = status === RUN_STATUS.CANCELLED ? '已取消本次回答' : '本条回答生成失败'
        if (status === RUN_STATUS.FAILED && !bot.text && !bot.result) {
          bot.text = error?.message || '未能获取回答，请重试'
        }
      }
      this.resetStreamState()
      this.closeStream()
      this.refreshActiveSession()
      if (status === RUN_STATUS.SUCCEEDED && !bot.sequence) {
        this.syncFeedbackSequence(bot)
      }
      this.scrollBottom()
    },
    resetStreamState() {
      this.activeBot = null
      this.currentRunId = ''
      this.busy = false
      this.canCancel = false
      this.recoveringRun = null
      this.resetTypewriter(null)
    },
    closeStream() {
      const agent = this.agent
      this.agent = null
      if (agent) {
        agent.abortRun()
      }
    },


    // ---------- 打字机效果 ----------
    resetTypewriter(bot) {
      this.clearTypeTimer()
      this.typeBot = bot
      this.typeTarget = ''
      this.typeShown = 0
    },
    ensureTypeTimer() {
      if (this.typeTimer) return
      this.typeTimer = setInterval(this.tickTypewriter, 28)
    },
    tickTypewriter() {
      const bot = this.typeBot
      if (!bot) {
        this.clearTypeTimer()
        return
      }
      // 已追上目标：暂停定时器，等待新的流式分片或权威结果
      if (this.typeShown >= this.typeTarget.length) {
        this.clearTypeTimer()
        return
      }
      // 每拍揭示字符数随剩余量自适应，长文本也不会拖太久
      const remaining = this.typeTarget.length - this.typeShown
      const step = Math.max(2, Math.ceil(remaining / 10))
      this.typeShown = Math.min(this.typeTarget.length, this.typeShown + step)
      bot.text = this.typeTarget.slice(0, this.typeShown)
      this.scrollBottom()
    },
    flushTypewriter(bot) {
      this.clearTypeTimer()
      if (bot && this.typeBot === bot && this.typeTarget) {
        bot.text = this.typeTarget
      }
    },
    clearTypeTimer() {
      if (this.typeTimer) {
        clearInterval(this.typeTimer)
        this.typeTimer = null
      }
    },
    async cancelRun() {
      const conversationId = this.currentConvId
      const runId = this.currentRunId
      const bot = this.activeBot
      if (!this.canCancel || !this.isRunActive(conversationId, runId, bot)) {
        return
      }
      this.canCancel = false
      try {
        const { data: run } = await chatRunCancel({ conversation_id: conversationId, run_id: runId })
        if (this.isRunActive(conversationId, runId, bot) && RUN_FINAL_STATUSES.includes(run?.status)) {
          this.applyResult(bot, run.result)
          this.finishBot(bot, run.status, run.error)
        }
      } catch {
        if (this.isRunActive(conversationId, runId, bot)) {
          this.canCancel = true
          this.flashNote('停止失败，请重试')
        }
      }
    },
    refreshActiveSession() {
      const convId = this.currentConvId
      if (!convId) return
      chatConversationGet({ conversation_id: convId }).then(({ data }) => {
        const index = this.sessions.findIndex(s => s.conversation_id === convId)
        if (index >= 0 && data) this.$set(this.sessions, index, data)
      }).catch(() => {})
    },

    // ---------- 反馈 ----------
    async syncFeedbackSequence(bot) {
      const conversationId = this.currentConvId
      const botIndex = this.messages.indexOf(bot)
      let after = Math.max(0, ...this.messages.slice(0, botIndex).map(message => Number(message.sequence) || 0))
      let foundUser = false
      try {
        do {
          const { data } = await chatMessagePage({ conversation_id: conversationId, after, limit: MESSAGE_PAGE_SIZE })
          if (conversationId !== this.currentConvId || this._isDestroyed) return
          for (const message of data.items || []) {
            if (message.role === 'assistant' &&
              ((bot.replyId && message.message_id === bot.replyId) || foundUser)) {
              bot.sequence = message.sequence
              return
            }
            if (message.role === 'user') {
              foundUser = !!bot.messageId && message.message_id === bot.messageId
            }
          }
          if (data.next_after == null || data.next_after <= after) return
          after = data.next_after
        } while (true)
      } catch {
        // 历史暂不可读时保留完整回复，再次打开会话可从历史取得 sequence。
      }
    },
    canFeedback(msg) {
      return msg.role === 'assistant' && msg.sequence &&
        (msg.status === MESSAGE_STATUS.COMPLETED || msg.status === 'succeeded' ||
          (msg.result && !msg.streaming))
    },
    sendFeedback(msg, rating) {
      if (!this.currentConvId || !msg.sequence) return
      const next = msg.feedback && msg.feedback.rating === rating ? null : rating
      const payload = {
        conversation_id: this.currentConvId,
        sequence: msg.sequence,
        rating: next === FEEDBACK_RATING.LIKE || next === FEEDBACK_RATING.DISLIKE ? next : null
      }
      chatMessageFeedback(payload).then((res) => {
        const data = (res && res.data) || {}
        msg.feedback = data.feedback || null
      }).catch(() => this.flashNote('反馈保存失败，请重试'))
    },

    // ---------- 附件（上传能力由业务提供）----------
    triggerUpload() {
      if (typeof this.onUpload === 'function') this.onUpload()
      this.$emit('upload')
    },
    removeFile(index) {
      const next = (this.files || []).slice()
      next.splice(index, 1)
      this.$emit('update:files', next)
    },

    // ---------- 语音 ----------
    voiceInput() {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition
      if (!SR) {
        this.flashNote('当前环境不支持语音输入，请用文字或附件')
        return
      }
      try {
        const rec = new SR()
        rec.lang = 'zh-CN'
        rec.interimResults = false
        rec.maxAlternatives = 1
        this.flashNote('正在聆听，请说话…')
        rec.onresult = (e) => {
          const t = e.results && e.results[0] && e.results[0][0] && e.results[0][0].transcript
          if (t) this.draftText = t
        }
        rec.onerror = () => this.flashNote('语音识别不可用，请用文字或附件')
        rec.start()
      } catch (e) {
        this.flashNote('语音识别启动失败，请用文字或附件')
      }
    },
    async copyMessage(button) {
      const body = button.closest('.aih-msg').querySelector('.aih-copy-body')
      const text = body.innerText.trim()
      if (!text) return
      try {
        await navigator.clipboard.writeText(text)
      } catch {
        // 校内 HTTP 环境使用浏览器的选区复制。复制受限时保留选区，方便手动复制。
        const range = document.createRange()
        range.selectNodeContents(body)
        const selection = window.getSelection()
        selection.removeAllRanges()
        selection.addRange(range)
        let copied = false
        try { copied = document.execCommand('copy') } catch { /* 浏览器限制剪贴板 */ }
        if (!copied) {
          this.flashNote('已选中内容，请使用系统复制功能')
          return
        }
        selection.removeAllRanges()
      }
      this.flashNote('已复制')
    },
    flashNote(text) {
      this.note = text
      clearTimeout(this._noteTimer)
      this._noteTimer = setTimeout(() => {
        this.note = ''
      }, 3600)
    },

    // ---------- 通用 ----------
    emitState() {
      this.$emit('state-change', { busy: this.busy, count: this.messages.length })
    },
    onEnter(event) {
      if (event.shiftKey || event.isComposing || event.keyCode === 229) return
      event.preventDefault()
      this.submitInput()
    },
    submitInput() {
      this.ask(this.draftText)
    },
    pushLocal(msg) {
      const record = Object.assign({
        id: 'l' + (++this.msgSeq),
        text: '',
        files: [],
        result: null,
        error: '',
        feedback: null,
        sequence: null,
        src: '',
        createdAt: '',
        messageId: '',
        replyId: '',
        streaming: false,
        status: ''
      }, msg)
      this.messages.push(record)
      if (this.messages.length > MAX_MESSAGES) {
        this.messages.splice(0, this.messages.length - MAX_MESSAGES)
      }
      this.scrollBottom()
      return record
    },
    scrollBottom() {
      this.$nextTick(() => {
        const el = this.$refs.msgs
        if (el) el.scrollTop = el.scrollHeight
      })
    }
  }
}
</script>

<style lang="scss" scoped>
// 主题色经 CSS 变量注入（见 rootStyle），带默认值兑底，不继承宿主全局样式
$brand: var(--aichat-primary, #2f74e8);
$brand-dark: var(--aichat-primary-dark, #1d6ae5);

.aih-root {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  background: #fff;
  font-family: inherit;
}
.aih-content { flex: 1; display: flex; flex-direction: column; min-height: 0; min-width: 0; overflow: hidden; }
.aih-compose { flex: none; }
.aih-send:disabled, .aih-ibtn:disabled { opacity: .52; cursor: default; }
.aih-chip-x { padding: 0 2px; }
/* bare：嵌进宿主卡片，消息区透明底、正文 14px */
.aih-root.is-bare {
  background: transparent;
}
.aih-root.is-bare .aih-msgs {
  gap: 14px;
  padding: 4px 2px 8px;
  background: transparent;
}
.aih-root.is-bare .aih-msg {
  max-width: 90%;
  font-size: 14px;
  line-height: 1.75;
}
.aih-root.is-bare .aih-msg.bot {
  padding: 2px 2px;
  background: transparent;
  border: 0;
}
.aih-root.is-bare .aih-msg.user {
  padding: 8px 14px;
  color: #1a2b4a;
  background: #eef4fe;
  border-radius: 14px 14px 4px 14px;
}
.aih-root.is-bare .ai-chat-result {
  font-size: 14px;
  color: #1a2b4a;
}
.aih-root.is-bare .aih-src {
  font-size: 12px;
}
.aih-root.is-bare .aih-err {
  font-size: 13px;
}

/* 头部 */
.aih-head {
  display: flex;
  flex-shrink: 0;
  gap: 10px;
  align-items: center;
  padding: 13px 16px;
  color: #fff;
  background: linear-gradient(135deg, $brand, $brand-dark);
}
.aih-dot {
  flex-shrink: 0;
  width: 8px;
  height: 8px;
  background: #8cb0e9;
  border-radius: 50%;
}
.aih-hd {
  flex: 1;
  min-width: 0;
}
.aih-hd b {
  display: block;
  overflow: hidden;
  font-size: 13.5px;
  font-weight: 600;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.aih-hd small {
  display: block;
  margin-top: 2px;
  overflow: hidden;
  font-size: 10px;
  line-height: 1.4;
  opacity: .82;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.aih-btns {
  display: flex;
  flex-shrink: 0;
  gap: 6px;
}
.aih-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  color: #fff;
  cursor: pointer;
  background: rgba(255, 255, 255, .15);
  border: 0;
  border-radius: 8px;

  svg {
    width: 16px;
    height: 16px;
  }
}
.aih-btn:hover {
  background: rgba(255, 255, 255, .3);
}

/* 会话下拉 */
.aih-sess-wrap {
  position: relative;
  display: flex;
  flex-shrink: 0;
  gap: 5px;
  align-items: center;
}
.aih-sess-list {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  z-index: 40;
  max-width: 320px;
  min-width: 230px;
  max-height: 300px;
  padding: 6px;
  overflow: auto;
  background: #fff;
  border: 1px solid #dfe8f5;
  border-radius: 12px;
  box-shadow: 0 14px 40px rgba(19,28,43, .2);
}
.aih-sess-item {
  display: flex;
  gap: 8px;
  align-items: center;
  padding: 9px 10px;
  font-size: 12.5px;
  color: #3b424c;
  cursor: pointer;
  border-radius: 8px;
}
.aih-sess-item:hover {
  background: #f2f6fb;
}
.aih-sess-item.on {
  font-weight: 600;
  color: $brand-dark;
  background: #e4ebf7;
}
.aih-dot2 {
  flex-shrink: 0;
  width: 7px;
  height: 7px;
  background: #cbcfd6;
  border-radius: 50%;
}
.aih-sess-item.on .aih-dot2 {
  background: $brand;
}
.aih-sess-t {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.aih-sess-del {
  display: none;
  flex-shrink: 0;
  width: 18px;
  height: 18px;
  color: #b7bbc2;
  cursor: pointer;

  svg {
    width: 14px;
    height: 14px;
  }
}
.aih-sess-item:hover .aih-sess-del {
  display: inline-flex;
}
.aih-sess-del:hover {
  color: #e05b5b;
}
.aih-sess-empty {
  padding: 12px;
  font-size: 12px;
  color: #9a9ea5;
  text-align: center;
}

/* 消息区 */
.aih-msgs {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 11px;
  min-height: 0;
  padding: 15px 16px;
  overflow-x: hidden;
  overflow-y: auto;
  background: #fafafb;
}
.aih-hist {
  flex-shrink: 0;
  padding-bottom: 2px;
  font-size: 10.5px;
  color: #989ca4;
  text-align: center;
}
.aih-msg {
  min-width: 0;
  max-width: 84%;
  padding: 10px 13px;
  font-size: 12.5px;
  line-height: 1.78;
  word-break: break-word;
  border-radius: 12px;
}
.aih-msg.bot {
  align-self: flex-start;
  color: #3b424c;
  background: #fff;
  border: 1px solid #dfe8f5;
  border-bottom-left-radius: 3px;
}
.aih-msg.user {
  align-self: flex-end;
  color: #fff;
  background: $brand-dark;
  border-bottom-right-radius: 3px;
}
.aih-msg-text {
  white-space: pre-wrap;
}
.aih-src {
  display: block;
  padding-top: 6px;
  margin-top: 7px;
  font-size: 10px;
  line-height: 1.6;
  color: #969aa2;
  border-top: 1px dashed #dfe8f5;
}
.aih-msg.user .aih-src {
  color: rgba(255, 255, 255, .75);
  border-top-color: rgba(255, 255, 255, .25);
}
.aih-err {
  margin-top: 6px;
  font-size: 11px;
  color: #e05b5b;
}

/* 打字指示 */
.aih-typing {
  display: inline-flex;
  gap: 4px;
  align-items: center;
  height: 16px;

  i {
    width: 6px;
    height: 6px;
    background: #b7bbc2;
    border-radius: 50%;
    animation: aih-blink 1.2s infinite both;
  }
  i:nth-child(2) { animation-delay: .2s; }
  i:nth-child(3) { animation-delay: .4s; }
}
@keyframes aih-blink {
  0%, 80%, 100% { opacity: .3; }
  40% { opacity: 1; }
}
.aih-caret {
  display: inline-block;
  width: 6px;
  height: 14px;
  margin-left: 2px;
  vertical-align: -2px;
  background: $brand;
  animation: aih-caret 1s steps(2) infinite;
}
@keyframes aih-caret {
  0%, 50% { opacity: 1; }
  51%, 100% { opacity: 0; }
}

/* 反馈 */
.aih-fb {
  display: flex;
  gap: 6px;
  margin-top: 8px;
}
.aih-fb-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 22px;
  padding: 0;
  color: #a7abb3;
  cursor: pointer;
  background: #fff;
  border: 1px solid #dfe8f5;
  border-radius: 6px;

  svg {
    width: 14px;
    height: 14px;
  }
}
.aih-fb-btn:hover {
  color: $brand;
  border-color: #7f9dcc;
}
.aih-fb-btn.on {
  color: #fff;
  background: $brand;
  border-color: $brand;
}

/* 附件 chip */
.aih-files {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 6px;
}
.aih-file-chip {
  display: inline-flex;
  gap: 4px;
  align-items: center;
  max-width: 100%;
  padding: 3px 8px;
  overflow: hidden;
  font-size: 11px;
  white-space: nowrap;
  text-overflow: ellipsis;
  background: #f2f6fb;
  border: 1px solid #d9dde4;
  border-radius: 10px;

  svg {
    flex-shrink: 0;
    width: 12px;
    height: 12px;
    color: $brand;
  }
}
.aih-msg.user .aih-file-chip {
  color: #fff;
  background: rgba(255, 255, 255, .16);
  border-color: rgba(255, 255, 255, .3);

  svg {
    color: #fff;
  }
}
.aih-pending {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 8px 16px 0;
  background: #fff;
}
.aih-chip-x {
  font-style: normal;
  color: #b7bbc2;
  cursor: pointer;
}
.aih-chip-x:hover {
  color: #e05b5b;
}

/* 快捷提问 */
.aih-quick {
  display: flex;
  flex-shrink: 0;
  flex-wrap: wrap;
  justify-content: flex-start;
  gap: 8px;
  padding: 11px 16px 0;
  background: #fff;

  button {
    max-width: 100%;
    padding: 5px 12px;
    font-family: inherit;
    font-size: 11.5px;
    color: $brand;
    text-align: left;
    overflow-wrap: anywhere;
    cursor: pointer;
    background: #f2f6fb;
    border: 1px solid #d9dde4;
    border-radius: 14px;
  }
  button:hover {
    background: #e4ebf7;
  }
}

/* 输入行 */
.aih-form {
  display: flex;
  flex-shrink: 0;
  gap: 9px;
  align-items: center;
  padding: 12px 16px 10px;
  background: #fff;

  textarea {
    resize: none;
    cursor: text;
    flex: 1;
    min-width: 0;
    padding: 10px 13px;
    font-family: inherit;
    font-size: 12.5px;
    color: #1a2b4a;
    outline: none;
    background: #fff;
    border: 1px solid #dfe2e6;
    border-radius: 10px;
  }
  textarea:focus {
    border-color: #7f9dcc;
  }
}
.aih-ibtn {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  padding: 0;
  color: #5a616c;
  cursor: pointer;
  background: #fff;
  border: 1px solid #dfe2e6;
  border-radius: 10px;

  svg {
    width: 18px;
    height: 18px;
  }
}
.aih-ibtn:hover {
  color: $brand-dark;
  border-color: #7f9dcc;
}
.aih-send {
  flex-shrink: 0;
  padding: 10px 20px;
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 600;
  color: #fff;
  cursor: pointer;
  background: $brand-dark;
  border: 0;
  border-radius: 10px;
}
.aih-send:hover {
  background: $brand;
}
.aih-send.is-cancel {
  background: #b7bbc2;
}
.aih-send.is-cancel:hover {
  background: #9a9ea5;
}
.aih-note {
  flex-shrink: 0;
  padding: 0 16px 12px;
  font-size: 10.5px;
  color: #9a9ea5;
  background: #fff;
}

/* 移动端适配 */
@media (max-width: 640px) {
  .aih-sess-list { right: -6px; }
  .aih-msg { max-width: 92%; }
  .aih-root:not(.is-inpage) {
    .aih-quick { padding-inline: 12px; }
    .aih-form { padding-inline: 12px; gap: 6px; }
    .aih-ibtn { width: 34px; }
    .aih-send { padding-inline: 12px; }
  }
}
/* 独立对话页沿用首页的学院蓝、淡紫背景及 Buddy 人物。 */
.aih-root.is-inpage {
  width: 100%;
  display: grid;
  grid-template-columns: clamp(210px, 19vw, 290px) minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr) auto;
  color: var(--body);
  .aih-content { grid-column: 2; grid-row: 1 / 3; position: relative; background: white; }
  .aih-content.is-welcome {
    justify-content: safe center;
    overflow-y: auto;
    background: radial-gradient(ellipse 55% 45% at 52% 38%, #f5f6ff 0%, #fff 100%);
  }
  .buddy-welcome { margin: 0 auto 24px; text-align: center; }
  .buddy-welcome img {
    display: block; width: 110px; height: 110px; margin: 0 auto 16px;
    object-fit: cover; border-radius: 34px; box-shadow: 0 6px 22px #6574be18;
  }
  .buddy-welcome h1 {
    display: block; margin: 0; font-size: clamp(21px, 2.35vw, 32px); line-height: 1.45;
    font-weight: 650; color: var(--ink); letter-spacing: .01em;
  }
  .buddy-thread-title {
    display: flex; align-items: center; gap: 10px; flex: none; padding: 12px 24px;
    border-bottom: 1px solid #eaf0f8;
    img { width: 32px; height: 32px; border-radius: 10px; }
    strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  }
  .aih-compose { width: min(750px, 100%); margin: 0 auto; padding: 16px 24px 22px; }
  .aih-input-box {
    background: white; border: 1px solid #cddbf0; border-radius: 20px;
    box-shadow: 0 6px 28px -10px #364e792e;
    &:focus-within { border-color: #7b9fe8; }
  }
  .aih-form {
    background: transparent; display: grid; grid-template-columns: 1fr auto; gap: 4px;
    padding: 10px 12px; align-items: center;
    textarea { grid-column: 1 / -1; grid-row: 1; width: 100%; padding: 4px 6px; border: 0; font-size: 15px; line-height: 1.55; }
    textarea::placeholder { color: #76869d; }
  }
  .aih-ibtn { grid-row: 2; justify-self: start; width: 34px; height: 34px; background: #f1f5fc; border: 0; }
  .aih-send { grid-row: 2; grid-column: 2; padding: 7px 18px; background: var(--primary); border-radius: 12px; font-size: 14px; }
  .aih-send:disabled { background: #edf2f8; color: #718199; opacity: 1; }
  .aih-quick {
    justify-content: center; padding: 14px 0 0; background: transparent;
    button { background: white; border-color: var(--line); color: #526681; padding: 5px 12px; font-size: 13px; }
    button:hover { color: var(--primary-deep); border-color: #a4bfe9; }
  }
  .aih-pending { background: transparent; padding: 12px 14px 0; }
  .aih-msgs { padding: 24px max(24px, calc((100% - 702px) / 2)); background: white; gap: 18px; }
  .aih-msg {
    font-family: var(--font-sans); font-size: 16px; line-height: 1.85;
    color: #29384e; word-break: normal; overflow-wrap: anywhere; user-select: text;
  }
  .aih-msgs { gap: 24px; }
  .aih-fb { align-items:center; gap:8px; }
  .aih-copy, .aih-fb-btn { color:#526783; background:transparent; border:0; border-radius:6px; }
  .aih-copy { font:inherit; font-size:13px; line-height:1.4; padding:4px 6px; }
  .aih-copy:hover, .aih-fb-btn:hover { background:#edf3fc; color:var(--primary-deep); }
  .aih-fb-btn.on { background:var(--primary); color:#fff; }
  .aih-msg.user .aih-fb { justify-content:flex-end; }
  .aih-note { min-height:1.5em; }
  .aih-form textarea { font-family:var(--font-sans); font-size:16px; }
  .aih-msg.user { background: #eaf2ff; color: var(--ink); border-radius: 16px 16px 4px 16px; }
  .aih-msg.user .aih-file-chip { background: white; color: var(--body); border-color: var(--line); svg { color: var(--primary); } }
  .aih-msg.bot { max-width: 100%; width: 100%; border: 0; padding: 0; }
  .aih-note, .aih-hist { font-size: 13px; color: #62738c; text-align: center; }
  .aih-src { font-size: 12px; }
}
@media (max-width: 700px) {
  .aih-root.is-inpage {
    grid-template-columns: minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr) auto;
    .aih-content { grid-column: 1; grid-row: 2; }
    .aih-compose { padding: 12px 14px max(16px, env(safe-area-inset-bottom)); }
    .aih-msgs { padding: 16px; }
    .buddy-thread-title { padding: 8px 16px; }
  }
}
@media (max-height: 520px) {
  .aih-root.is-inpage .buddy-welcome img { width: 54px; height: 54px; margin-bottom: 6px; }
  .aih-root.is-inpage .buddy-welcome { margin-bottom: 8px; }
}
</style>
