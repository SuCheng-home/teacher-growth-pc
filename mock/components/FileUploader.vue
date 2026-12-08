<template>
  <!-- auth-zw-components FileUploader 的 mock 替身：本地选文件，不上传，产出 { fileName, attachmentKey, name, url, size } -->
  <div class="mock-uploader">
    <input ref="input" type="file" style="display:none" :accept="accept" :multiple="multiple" @change="onChange">
    <el-button size="small" icon="el-icon-upload2" @click="handleTriggerClick">选择文件（模拟上传）</el-button>
    <ul v-if="showFileList && value && value.length" class="mock-uploader__list">
      <li v-for="(f, i) in value" :key="f.attachmentKey || i">
        <i class="el-icon-document"></i>{{ f.fileName || f.name }}
        <a @click="remove(i)">移除</a>
      </li>
    </ul>
  </div>
</template>

<script>
export default {
  name: 'MockFileUploader',
  props: {
    value: { type: Array, default: () => [] },
    accept: { type: String, default: '' },
    multiple: { type: Boolean, default: false },
    showFileList: { type: Boolean, default: true },
    maxCount: { type: Number, default: 99 },
    maxSize: { type: Number, default: 100 },
    params: { type: Object, default: () => ({}) },
    mode: { type: String, default: 'attachment' }
  },
  methods: {
    handleTriggerClick() {
      this.$refs.input.value = '';
      this.$refs.input.click();
    },
    onChange(e) {
      const picked = Array.from(e.target.files || []).map((file) => ({
        fileName: file.name,
        name: file.name,
        attachmentKey: `mock_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        url: URL.createObjectURL(file),
        size: file.size,
        status: 'success'
      }));
      const next = (this.multiple ? [...(this.value || []), ...picked] : picked).slice(0, this.maxCount);
      this.$emit('input', next);
      this.$emit('change', next);
    },
    remove(i) {
      const next = this.value.slice();
      next.splice(i, 1);
      this.$emit('input', next);
      this.$emit('change', next);
    }
  }
};
</script>

<style scoped>
.mock-uploader__list { list-style: none; margin: 8px 0 0; padding: 0; font-size: 13px; }
.mock-uploader__list li { display: flex; align-items: center; gap: 6px; line-height: 26px; }
.mock-uploader__list a { margin-left: auto; color: #ef4444; cursor: pointer; }
</style>
