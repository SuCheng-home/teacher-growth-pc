<template>
  <div :class="inPage ? 'buddy-chat-page' : 'buddy-chat-overlay'">
    <component
      :is="inPage ? 'ai-chat-panel' : 'ai-chat-dialog'"
      ref="chat"
      v-bind="viewProps"
      title="教师成长Buddy"
      :quick-prompts="prompts"
      :enable-voice="false"
      :files="chatFiles"
      :uploading="uploading"
      :on-upload="openPicker"
      @update:files="updateFiles"
      @close="$emit('close')"
    >
      <slot v-if="inPage" slot="navigation" name="navigation" />
    </component>
    <FileUploader ref="uploader" v-show="false" v-model="files" mode="attachment" multiple
      :show-file-list="false" :params="uploadParams" :accept="accept"
      :max-count="maxFiles" :max-size="maxSizeMB" />
  </div>
</template>

<script>
import { mixin } from 'auth-layout-zw';
import FileUploader from 'auth-zw-components/vue/FileUploader';
import AiChatPanel from '@/components/ai-chat/ai-chat-panel.vue';
import AiChatDialog from '@/components/ai-chat/ai-chat-dialog.vue';
import { ATTACHMENT_ACCEPT, MAX_FILES, MAX_FILE_SIZE } from '@/components/ai-chat/constants';
import bizEnroll from '@/utils/bizEnroll';
import mascot from '@/assets/home/ai-assistant.jpg';

export default {
  name: 'BuddyChat',
  components: { AiChatPanel, AiChatDialog, FileUploader },
  props: {
    inPage: { type: Boolean, default: false }
  },
  data() {
    return {
      files: [],
      uploader: null,
      prompts: ['我的职称还差什么？', '我的档案还缺哪些材料？', '六维分怎么算？'],
      accept: ATTACHMENT_ACCEPT,
      maxFiles: MAX_FILES,
      maxSizeMB: MAX_FILE_SIZE / 1024 / 1024,
      uploadParams: bizEnroll('teacherGrowth-ai-chat-file')
    };
  },
  computed: {
    viewProps() {
      return this.inPage
        ? { inPage: true, mascot, placeholder: '输入你想和 Buddy 讨论的问题…' }
        : { showFab: false };
    },
    chatFiles() {
      return this.files.map(file => ({
        name: file.fileName || file.name,
        url: file.url || mixin.getDownloadUrlByAttachmentKey(file.attachmentKey)
      }));
    },
    uploading() {
      return !!this.uploader?.files?.some(file => this.uploader.isUploading(file) || file.status === 'ready');
    }
  },
  mounted() {
    this.uploader = this.$refs.uploader;
  },
  methods: {
    openAsk(question) {
      if (this.inPage) {
        if (question) this.$refs.chat.ask(question);
      } else {
        this.$refs.chat.openAsk(question);
      }
    },
    openPicker() {
      this.$refs.uploader.handleTriggerClick();
    },
    updateFiles(remaining) {
      const uploaded = this.chatFiles;
      this.files = this.files.filter((file, index) => remaining.includes(uploaded[index]));
    }
  }
};
</script>

<style scoped>
.buddy-chat-page { flex: 1; min-width: 0; min-height: 0; }
.buddy-chat-overlay { display: contents; }
.buddy-chat-overlay > .aih-dialog-host { display: contents; }
</style>
