/**
 * AI 通用会话组件常量
 * 对接「AI基础能力 / AI助手」目录下的会话管理与业务对话接口
 */

// 业务对话场景 code：创建会话时固定，组件 scene prop 由此取值
export const AI_CHAT_SCENE = {
  // 教师发展问数（分析库）
  TEACHER_DATA: 'teacher_dw'
};

// Run 执行状态：最后三种为终态
export const RUN_STATUS = {
  QUEUED: 'queued',
  RUNNING: 'running',
  CANCELLING: 'cancelling',
  SUCCEEDED: 'succeeded',
  FAILED: 'failed',
  CANCELLED: 'cancelled'
};

// 终态集合：命中后停止订阅、收尾气泡
export const RUN_FINAL_STATUSES = [
  RUN_STATUS.SUCCEEDED,
  RUN_STATUS.FAILED,
  RUN_STATUS.CANCELLED
];

// 历史消息执行状态
export const MESSAGE_STATUS = {
  QUEUED: 'queued',
  RUNNING: 'running',
  COMPLETED: 'completed',
  FAILED: 'failed',
  CANCELLED: 'cancelled'
};

// 反馈评价：点赞、点踩、取消
export const FEEDBACK_RATING = {
  LIKE: 'like',
  DISLIKE: 'dislike'
};

// 问题分类 code → 中文标签（点踩时可选，可多选）
export const FEEDBACK_CATEGORIES = {
  incorrect: '内容错误',
  irrelevant: '答非所问',
  incomplete: '内容不完整',
  other: '其他'
};

// 附件约束：最多 3 个、单个 20MB，接口支持 doc/docx/pdf/xlsx/csv/txt/md
export const MAX_FILES = 3;
export const MAX_FILE_SIZE = 20 * 1024 * 1024;
export const ATTACHMENT_ACCEPT = [
  '.doc', '.docx', '.pdf', '.xlsx', '.csv', '.txt', '.md'
];

// 会话列表 / 历史消息分页大小
export const CONVERSATION_PAGE_SIZE = 20;
export const MESSAGE_PAGE_SIZE = 50;

// 单条会话保留的最大消息数（本地视图裁剪，避免无限增长）
export const MAX_MESSAGES = 200;
