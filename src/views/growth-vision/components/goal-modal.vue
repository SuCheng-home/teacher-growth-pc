<template>
  <el-dialog ref="dialog" :visible="visible" title="添加我的成长愿景" class="vw-goal-overlay" custom-class="vw-goal-dialog"
    width="100%" top="0" append-to-body
    :show-close="false" :close-on-click-modal="false" :close-on-press-escape="!submitting"
    @open="rememberFocus" @opened="focusTitle" @close="$emit('close')" @closed="restoreFocus" @keydown.native="trapFocus">
      <template slot="title">
        <h2 ref="title" tabindex="-1">添加我的成长愿景</h2>
        <button class="gm-close" type="button" aria-label="关闭" :disabled="submitting" @click="$emit('close')">
          <i class="el-icon-close" aria-hidden="true"></i>
        </button>
        <p>每个分类可选择一个评比标准。</p>
      </template>
      <div class="gm-body ft">
        <div class="add-area">
          <div v-if="loading" class="add-t" role="status">正在加载可选目标…</div>
          <div v-else-if="loadError" class="add-t" role="alert">可选目标加载失败。<el-button type="text" @click="loadOptions">重试</el-button></div>
          <div v-else-if="!groupList.length" class="add-t">暂无可选的目标标准</div>
          <div v-else class="add-groups">
            <div v-for="grp in groupList" :key="grp.categoryCode" class="add-g">
              <span class="add-gt">{{ grp.categoryName }}</span>
              <div class="add-chips">
                <button
                  v-for="std in grp.standards"
                  :key="std.id"
                  class="add-chip"
                  :class="{ added: isAdded(std), picked: isPicked(std) }"
                  type="button"
                  :disabled="isAdded(std) || submitting"
                  :aria-pressed="isPicked(std)"
                  :title="isAdded(std) ? '已在我的愿景中' : (isPicked(std) ? '点击取消选择' : '点击选择')"
                  @click="chipClick(std)"
                >
                  <span class="ac-h"><span class="ac-n">{{ std.goalName }}</span><i v-if="isAdded(std)">已添加</i><i v-else-if="isPicked(std)">待添加</i></span>
                  <span v-if="std.standardName" class="ac-v">{{ std.standardName }}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div slot="footer" class="gm-foot">
        <span class="cnt">{{ pendingIds.length ? '已选 ' + pendingIds.length + ' 个待添加愿景' : '尚未选择愿景' }}</span>
        <button class="gm-confirm" type="button" :disabled="submitting || !pendingIds.length" @click="handleAddAndAnalyse">{{ submitting ? '添加中…' : '添加并分析' }}</button>
      </div>
  </el-dialog>
</template>

<script>
import { visionTeacherGoalGoalOptions, visionTeacherGoalAdd } from '@/api/vision';

export default {
  name: 'GoalModal',
  props: {
    visible: { type: Boolean, default: false },
    /* 我的愿景列表（AiVisionTeacherGoal 数组）：用于标记已添加的标准 */
    myList: { type: Array, default: () => [] }
  },
  data() {
    return {
      /* 可选目标标准列表（AiVisionStandard 数组） */
      options: [],
      loading: false,
      loadError: false,
      /* 本地暂存的待添加标准 id（String）：勾选只改此集合，点「添加并分析」时才真正调新增接口 */
      pendingIds: [],
      /* 新增提交中标记：防重复点击 */
      submitting: false
    };
  },
  computed: {
    /* 按分类分组，保持接口返回的分类/目标/标准顺序 */
    groupList() {
      const map = {};
      const order = [];
      this.options.forEach(std => {
        const code = std.categoryCode || '';
        if (!map[code]) {
          map[code] = { categoryCode: code, categoryName: std.categoryName || '未分类', standards: [] };
          order.push(code);
        }
        map[code].standards.push(std);
      });
      return order.map(code => map[code]);
    }
  },
  watch: {
    visible: {
      immediate: true,
      handler(visible) {
        if (!visible) return;
        this.pendingIds = [];
        this.loadOptions();
      }
    }
  },
  methods: {
    rememberFocus() {
      this.dialogTrigger = document.activeElement;
    },
    focusTitle() {
      this.$refs.title?.focus({ preventScroll: true });
    },
    restoreFocus() {
      if (this.dialogTrigger?.isConnected) this.dialogTrigger.focus({ preventScroll: true });
    },
    trapFocus(event) {
      if (event.key !== 'Tab' || !this.visible) return;
      const dialog = this.$refs.dialog.$el.querySelector('[role="dialog"]');
      const buttons = Array.from(dialog.querySelectorAll('button:not(:disabled)'));
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      if (!first || (event.shiftKey ? event.target === first || event.target === this.$refs.title : event.target === last)) {
        event.preventDefault();
        if (first) (event.shiftKey ? last : first).focus();
      }
    },
    /* 拉取可选目标标准列表（打开弹窗时刷新，达成情况可能变化） */
    async loadOptions() {
      const request = this.optionsRequest = (this.optionsRequest || 0) + 1;
      this.loading = true;
      this.loadError = false;
      try {
        const { data } = await visionTeacherGoalGoalOptions();
        if (request === this.optionsRequest) this.options = Array.isArray(data) ? data : [];
      } catch {
        if (request !== this.optionsRequest) return;
        this.options = [];
        this.loadError = true;
      } finally {
        if (request === this.optionsRequest) this.loading = false;
      }
    },
    /* 标准对应的已选记录（按 standardId 匹配） */
    recordOf(std) {
      return this.myList.find(item => String(item.standardId) === String(std.id));
    },
    isAdded(std) {
      return !!this.recordOf(std);
    },
    /* 是否已本地勾选（待添加） */
    isPicked(std) {
      return this.pendingIds.indexOf(String(std.id)) > -1;
    },
    /* 点选：只本地勾选/取消；同一分类下单选（改选会自动取消同类其它勾选），不同分类可各选一个 */
    chipClick(std) {
      if (this.submitting || this.isAdded(std)) return;
      const id = String(std.id);
      const idx = this.pendingIds.indexOf(id);
      if (idx > -1) {
        this.pendingIds.splice(idx, 1);
        return;
      }
      /* 同一分类（categoryCode）下先移除已勾选的其它标准，保证同类单选 */
      const code = std.categoryCode || '';
      this.pendingIds = this.pendingIds.filter(pid => {
        const opt = this.options.find(o => String(o.id) === pid);
        return !opt || (opt.categoryCode || '') !== code;
      });
      this.pendingIds.push(id);
    },
    /* 添加并分析：将勾选且尚未添加的标准一次性批量提交（已添加项被过滤），取最后新增的记录 id 上抛父组件切卡并发起分析 */
    handleAddAndAnalyse() {
      if (this.submitting || !this.pendingIds.length) return;
      /* 仅取已勾选且尚未添加的标准，拼成后端批量接口需要的「目标+标准」组合数组 */
      const combos = this.options
        .filter(std => this.isPicked(std) && !this.isAdded(std))
        .map(std => ({ goalId: std.goalId, standardId: std.id }));
      if (!combos.length) { this.$emit('close'); return; }
      this.submitting = true;
      visionTeacherGoalAdd(combos).then(res => {
        this.submitting = false;
        /* 批量响应为写入后的记录数组，取最后一条的 id 作为切卡与发起分析的目标 */
        const list = (res && res.data) || [];
        const last = Array.isArray(list) ? list[list.length - 1] : list;
        this.$emit('add-analyse', last && last.id ? String(last.id) : '');
      }).catch(() => {
        this.submitting = false;
        /* 接口异常由请求拦截器提示，保留选择供重试。 */
      });
    }
  }
};
</script>

<style>
.vw-goal-overlay.el-dialog__wrapper {
  display:flex; align-items:center; justify-content:center; padding:12px;
}
.vw-goal-dialog.el-dialog {
  display:flex; flex-direction:column; max-width:680px; max-height:calc(100vh - 24px);
  max-height:calc(100dvh - 24px); margin:0;
  border-radius:16px;
}
.vw-goal-dialog .el-dialog__header { padding:20px 24px 14px; border-bottom:1px solid var(--line); }
.vw-goal-dialog h2 { margin:0 36px 0 0; font-size:20px; color:var(--ink); }
.vw-goal-dialog .el-dialog__header p { margin:4px 0 0; font-size:14px; color:var(--muted); }
.vw-goal-dialog .el-dialog__body { min-height:0; overflow:auto; padding:0; }
.vw-goal-dialog .gm-body { padding:16px 24px 2px; }
.vw-goal-dialog .add-chip { max-width:100%; }
.vw-goal-dialog .ac-v { white-space:normal; overflow-wrap:anywhere; }
.vw-goal-dialog .gm-close:disabled { opacity:.5; cursor:default; }
.vw-goal-dialog .el-dialog__footer { padding:0; border-top:1px solid var(--line); }
.vw-goal-dialog .gm-foot { padding:12px 24px; flex-wrap:wrap; }
@media (max-width: 480px) {
  .vw-goal-dialog .el-dialog__header, .vw-goal-dialog .gm-body, .vw-goal-dialog .gm-foot { padding-inline:16px; }
}
</style>
