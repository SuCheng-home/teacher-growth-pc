import { HttpAgent } from '@ag-ui/client'
import { getAiChatConfig } from './config'
import { chatAgentRunUrl } from './api'

/**
 * 使用官方 AG-UI SDK 观察一个已存在的实际 Run。
 * SDK 负责 POST/SSE、快照恢复、JSON Patch、消息拼接与状态管理；本方法只做鉴权和回调转发。
 * @param {Object} opts 观察参数
 * @param {string} opts.conversationId 会话 ID（AG-UI threadId）
 * @param {string} opts.runId 服务端返回的实际 Run ID
 * @param {Function} opts.onMessagesChange SDK 消息快照变化回调 (messages, state)
 * @param {Function} opts.onStateChange SDK 状态快照变化回调 (state)
 * @param {Function} opts.onFinished Run 结束回调 ({ outcome, result, state })
 * @param {Function} opts.onError Run 或连接异常回调 (error)
 * @returns {{ agent: HttpAgent, promise: Promise }} 观察句柄，abortRun 仅断开 HTTP，不取消 Worker
 */
export function observeAgentRun(opts) {
  const {
    conversationId,
    runId,
    onMessagesChange,
    onStateChange,
    onFinished,
    onError
  } = opts
  const cfg = getAiChatConfig()
  const headers = {
    'X-Caller': cfg.caller || '',
    Accept: 'text/event-stream'
  }
  const token = cfg.getToken ? cfg.getToken() : ''
  if (token) {
    headers.Authorization = /^Bearer\s/i.test(token) ? token : `Bearer ${token}`
  }

  const agent = new HttpAgent({
    url: chatAgentRunUrl(),
    threadId: conversationId,
    headers
  })
  let settled = false
  const fail = (error) => {
    if (!settled) {
      settled = true
      onError(error)
    }
  }
  const subscriber = {
    // 消息快照变化时转发副本，避免面板意外修改 SDK 内部状态
    onMessagesChanged: ({ messages, state }) => {
      onMessagesChange(messages.slice(), state)
    },
    // 转发 campus 等业务状态，供面板同步 Run 与结构化结果
    onStateChanged: ({ state }) => {
      onStateChange(state)
    },
    // Run 完成时同时返回执行结果和最终状态
    onRunFinishedEvent: ({ event, outcome, state }) => {
      settled = true
      onFinished({ outcome, result: event.outcome?.result || event.result, state })
    },
    // 将服务端 Run 错误统一转换为 Error 对象
    onRunErrorEvent: ({ event }) => {
      fail(new Error(event.message || 'AI 执行失败'))
    }
  }
  // 有些连接正常关闭却不带终态事件，交给面板查询 Run 的服务端状态。
  const promise = agent.runAgent({ runId, forwardedProps: {} }, subscriber)
    .then(() => fail(new Error('AI 连接已中断')))
    .catch(fail)

  return { agent, promise }
}
