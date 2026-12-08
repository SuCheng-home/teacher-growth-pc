<template>
  <ul class="vw-record-list">
    <li v-for="(row, i) in displayRows" :key="i">
      <div v-if="row.title" class="vw-record-name">
        <i class="el-icon-document" aria-hidden="true" />
        <div><small>{{ row.title.key }}</small><strong>{{ row.title.value }}</strong></div>
      </div>
      <dl v-if="row.fields.length" class="vw-record-fields">
        <div v-for="field in row.fields" :key="field.key">
          <dt>{{ field.key }}</dt><dd>{{ field.value }}</dd>
        </div>
      </dl>
    </li>
  </ul>
</template>
<script>
export default {
  props: { rows: { type: Array, required: true } },
  computed: {
    displayRows() {
      return this.rows.map(row => {
        const title = row.find(field => /名称$|^(论文|项目|荣誉|课题|标题)$/.test(field.key));
        return { title, fields: title ? row.filter(field => field !== title) : row };
      });
    }
  }
};
</script>
