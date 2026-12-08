<template>
  <!-- auth-zw-components RichTextEditor 的 mock 替身：纯文本框，内容按 HTML 字符串双向绑定 -->
  <el-input
    type="textarea"
    :value="value"
    :placeholder="placeholder"
    :autosize="{ minRows: Math.max(4, Math.round(minHeight / 24)) }"
    @input="(v) => $emit('input', v)"
  />
</template>

<script>
export default {
  name: 'MockRichTextEditor',
  props: {
    value: { type: String, default: '' },
    placeholder: { type: String, default: '' },
    minHeight: { type: Number, default: 200 }
  }
};
</script>
