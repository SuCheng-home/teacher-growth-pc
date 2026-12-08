<template>
  <transition name="sr-modal">
    <div v-if="visible" class="sr-modal-mask" @click.self="$emit('close')">
      <div class="sr-modal" role="dialog" aria-modal="true" aria-label="评选文件与名额配置">
        <header class="sr-modal-head">
          <h3>{{ program.name }}（{{ program.batch }}）</h3>
          <button type="button" class="sr-icon-close" aria-label="关闭" @click="$emit('close')">×</button>
        </header>

        <div class="sr-modal-body">
          <div class="sr-policy-meta">
            <span>文号：{{ program.docNo }}</span>
            <span>报送截止：{{ program.deadline }}</span>
            <span>名额口径：{{ program.quotaRule }}</span>
          </div>

          <div class="sr-policy-list">
            <div v-for="sec in program.noticeSections" :key="sec.title" class="sr-policy-item">
              <strong>{{ sec.title }}</strong>
              <p>{{ sec.content }}</p>
            </div>
          </div>

          <div class="sr-quota-box">
            <div class="sr-quota-row">
              <strong>本校推荐名额</strong>
              <div class="sr-quota-pills">
                <button
                  v-for="n in program.quotaMax"
                  :key="n"
                  type="button"
                  :class="{ active: localQuota === n }"
                  @click="localQuota = n"
                >
                  {{ n }} 人
                </button>
              </div>
            </div>
            <div class="sr-quota-row">
              <strong>导入本机档案 JSON</strong>
              <label class="sr-upload-btn">
                选择转换后 JSON 文件
                <input type="file" accept=".json,application/json" @change="onFileChange" />
              </label>
            </div>
            <p v-if="importMsg" class="sr-import-msg">{{ importMsg }}</p>
          </div>
        </div>

        <footer class="sr-modal-foot">
          <button type="button" class="sr-btn-ghost" @click="$emit('close')">关闭</button>
          <button type="button" class="sr-btn-primary" @click="confirmQuota">应用名额设置</button>
        </footer>
      </div>
    </div>
  </transition>
</template>

<script>
export default {
  name: 'PolicyModal',
  props: {
    visible: { type: Boolean, default: false },
    program: { type: Object, required: true },
    quota: { type: Number, default: 2 }
  },
  data() {
    return {
      localQuota: this.quota,
      importMsg: ''
    };
  },
  watch: {
    quota(val) {
      this.localQuota = val;
    },
    visible(val) {
      if (val) {
        this.localQuota = this.quota;
        this.importMsg = '';
      }
    }
  },
  methods: {
    confirmQuota() {
      this.$emit('update-quota', this.localQuota);
      this.$emit('close');
    },
    onFileChange(event) {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || ''));
          const list = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.data) ? parsed.data : null);
          if (!list || !list.length) {
            this.importMsg = '文件格式不符合教师档案列表结构';
            return;
          }
          this.$emit('import-teachers', list);
          this.importMsg = `已导入 ${list.length} 位教师档案并重新排序`;
        } catch (err) {
          this.importMsg = 'JSON 解析失败，请检查文件编码';
        }
      };
      reader.readAsText(file, 'utf-8');
    }
  }
};
</script>
