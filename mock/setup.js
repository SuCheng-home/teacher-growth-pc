/**
 * mock 模式启动脚本：由 vite.mock.config.js 注入到 index.html，先于 src/main.js 执行
 */
import { installAiChatMock } from './ai-chat';

installAiChatMock();
window.__TEACHER_GROWTH_MOCK__ = true;
