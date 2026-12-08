/**
 * AI 通用会话模拟（src/components/ai-chat）
 * 该组件不走 auth-layout-zw，而是直接用 axios + window.fetch(SSE) 访问 https://agent.zhxiaoyuan.cn
 *   - axios：通过 axios.defaults.adapter 拦截 /ai/* 请求
 *   - SSE：通过替换 window.fetch 拦截 /ai/conversation/subscribeEvents，返回持续打开的 ReadableStream
 */
import axios from 'axios';
import { DIMENSION_STAT } from './data/portrait-peer';

const AI_HOST = 'agent.zhxiaoyuan.cn';
const enc = new TextEncoder();

let seq = 1;
let eventId = 100;
const conversations = [
  { conversation_id: 'c_100', title: '高级职称还差什么', message_count: 2, state: 'idle', active_run_id: null, created_at: '2026-11-20 09:30:00' }
];
const messages = {
  c_100: [
    { message_id: 'm_1', role: 'user', text: '我评高级职称还差什么？', files: [], sequence: 1, status: 'completed' },
    {
      message_id: 'm_2', role: 'assistant', text: '', sequence: 2, status: 'completed', feedback: null, error: null,
      result: {
        text: '根据你的档案，**高级教师职称评审**目前材料分 58/85，主要缺口：\n\n1. **指导青年教师**：缺 2 人的师徒结对记录（-8 分）\n2. **课题研究**：市级课题在研，结题或申报省级可提升（-8 分）\n3. **继续教育**：有 50 学时待确认归类\n\n建议优先补录师徒结对材料。',
        warnings: [], tables: [], charts: [], is_mock: true, data_updated_at: '2026-11-20 09:12'
      }
    }
  ]
};
const streams = {}; // conversation_id → Set<controller>

function push(convId, type, runId, data, messageId) {
  const env = { event_id: ++eventId, type, conversation_id: convId, run_id: runId, message_id: messageId || null, generation: 1, data };
  const frame = enc.encode(`data: ${JSON.stringify(env)}\n\n`);
  (streams[convId] || new Set()).forEach((c) => { try { c.enqueue(frame); } catch (e) { /* 已关闭 */ } });
}

function answerFor(question = '') {
  const dims = DIMENSION_STAT.dimensions;
  if (/六维|维度|怎么算/.test(question)) {
    return {
      text: '**六维发展指数**由教学实践、教研科研、德育工作、示范引领、管理履职、专业研修六个维度组成，各维度按档案成果「级别权重 × 时效系数」累计，再按满分 100 归一。你当前各维度得分如下：',
      warnings: [],
      tables: [{ id: 't1', title: '我的六维得分', truncated: false, columns: [{ key: 'name', label: '维度' }, { key: 'score', label: '得分' }], rows: dims.map((d) => ({ name: d.dimensionTitle, score: d.score })) }],
      charts: [{ type: 'bar', title: '六维得分', table_id: 't1', x_key: 'name', y_key: 'score' }],
      is_mock: true, data_updated_at: '2026-11-20 09:12'
    };
  }
  if (/档案|材料|缺/.test(question)) {
    return {
      text: '对照你已选的两个成长愿景，档案里还缺这些材料：\n\n- 「鼓楼区优秀青年教师」称号**证书扫描件**（市优青门槛待确认）\n- 师徒结对协议及考核记录（高级职称·指导青年教师）\n- 「信息技术应用能力提升工程 2.0」学时类别（目前未归类）\n\n另外有 1 条荣誉记录被退回：**南京市优秀班主任**，原因是缺少证书附件。',
      warnings: ['以上结论基于档案数据自动比对，最终以学校审核为准'], tables: [], charts: [], is_mock: true, data_updated_at: '2026-11-20 09:12'
    };
  }
  return {
    text: `关于「${question || '你的问题'}」：从档案看，你的**教学实践**（88 分）和**德育工作**（85 分）在同学科同教龄段中处于前列，**示范引领**（58 分）和**教研科研**（64 分）相对薄弱。\n\n建议本学期重点：承担 1 次区级以上讲座、推进市级课题结题。`,
    warnings: [], tables: [], charts: [], is_mock: true, data_updated_at: '2026-11-20 09:12'
  };
}

function runAnswer(convId, runId, messageId, question) {
  const result = answerFor(question);
  const chunks = result.text.match(/[\s\S]{1,12}/g) || [];
  let t = 300;
  setTimeout(() => push(convId, 'run_created', runId, {}, messageId), 150);
  chunks.forEach((c) => { t += 60; setTimeout(() => push(convId, 'text_delta', runId, { text: c }, messageId), t); });
  setTimeout(() => {
    push(convId, 'result', runId, result, messageId);
    const list = messages[convId] || (messages[convId] = []);
    list.push({ message_id: `m_${++seq}`, role: 'assistant', text: '', sequence: list.length + 1, status: 'completed', result, feedback: null, error: null });
    push(convId, 'done', runId, { status: 'succeeded' }, messageId);
  }, t + 200);
}

const handlers = {
  '/ai/conversation/create': () => {
    const c = { conversation_id: `c_${Date.now()}`, title: '', message_count: 0, state: 'idle', active_run_id: null };
    conversations.unshift(c);
    messages[c.conversation_id] = [];
    return c;
  },
  '/ai/conversation/list': () => ({ items: conversations, next_offset: null }),
  '/ai/conversation/getDetail': (p) => conversations.find((c) => c.conversation_id === p.conversation_id) || null,
  '/ai/conversation/updateTitle': (p, b) => { const c = conversations.find((x) => x.conversation_id === b.conversation_id); if (c) c.title = b.title; return c; },
  '/ai/conversation/delete': (p, b) => { const i = conversations.findIndex((x) => x.conversation_id === b.conversation_id); if (i > -1) conversations.splice(i, 1); return { conversation_id: b.conversation_id, deleted: true }; },
  '/ai/message/list': (p) => ({ items: messages[p.conversation_id] || [], next_after: null }),
  '/ai/message/saveFeedback': (p, b) => ({ feedback: { rating: b.rating || null, categories: b.categories || [], comment: b.comment || '' } }),
  '/ai/message/send': (p, b) => {
    const convId = b.conversation_id;
    const list = messages[convId] || (messages[convId] = []);
    const messageId = `m_${++seq}`;
    list.push({ message_id: messageId, role: 'user', text: b.user_input, files: b.files || [], sequence: list.length + 1, status: 'completed' });
    const conv = conversations.find((c) => c.conversation_id === convId);
    if (conv && !conv.title) conv.title = String(b.user_input || '').slice(0, 16);
    const runId = `r_${Date.now()}`;
    runAnswer(convId, runId, messageId, b.user_input);
    return { message_id: messageId, delivery: 'queue', delivery_status: 'accepted', run_id: runId, queue_position: 0 };
  },
  '/ai/message/withdraw': () => ({}),
  '/ai/run/getDetail': (p) => ({ run_id: p.run_id, status: 'succeeded' }),
  '/ai/run/cancel': (p, b) => ({ run_id: b.run_id, status: 'cancelled' })
};

function parse(d) {
  if (typeof d === 'string') { try { return JSON.parse(d); } catch (e) { return {}; } }
  return d || {};
}

export function installAiChatMock() {
  // 1) axios 适配器：仅接管 AI 网关域名，其它请求仍走默认适配器
  const fallback = axios.getAdapter ? axios.getAdapter(axios.defaults.adapter) : null;
  axios.defaults.adapter = (config) => {
    const full = `${config.baseURL || ''}${config.url || ''}`;
    if (!full.includes(AI_HOST)) return fallback(config);
    const path = full.replace(/^https?:\/\/[^/]+/, '').split('?')[0];
    const h = handlers[path];
    return new Promise((resolve) => setTimeout(() => {
      const data = h ? h(config.params || {}, parse(config.data)) : null;
      if (!h) console.warn('[mock] 未登记 AI 接口：', path);
      else console.info('[mock] AI', path, data);
      resolve({ data: { code: 200, success: true, msg: 'ok', data }, status: 200, statusText: 'OK', headers: {}, config, request: {} });
    }, 150));
  };

  // 2) SSE：替换 fetch，订阅流保持打开，事件由 send 推送
  const rawFetch = window.fetch.bind(window);
  window.fetch = (input, init = {}) => {
    const url = typeof input === 'string' ? input : input.url;
    if (!url.includes(AI_HOST) || !url.includes('/ai/conversation/subscribeEvents')) return rawFetch(input, init);
    const convId = new URL(url).searchParams.get('conversation_id');
    let ctrl;
    const body = new ReadableStream({
      start(c) {
        ctrl = c;
        (streams[convId] || (streams[convId] = new Set())).add(c);
        c.enqueue(enc.encode(': mock stream open\n\n'));
        if (init.signal) init.signal.addEventListener('abort', () => { streams[convId].delete(c); try { c.close(); } catch (e) { /* noop */ } });
      },
      cancel() { if (streams[convId]) streams[convId].delete(ctrl); }
    });
    return Promise.resolve(new Response(body, { status: 200, headers: { 'Content-Type': 'text/event-stream' } }));
  };
}
