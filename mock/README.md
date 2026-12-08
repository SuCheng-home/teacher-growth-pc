# 模拟数据模式（mock）

不连后端、不登录，本地就能把所有页面跑起来，用于样式改造（jsfz 风格）和演示。
**只在 `npm run dev:mock` 时生效**，`npm run dev` / `build` / `build:test` 完全不受影响。

## 启动

```bash
# 能连内网仓库：正常装依赖
npm install
# 连不上内网仓库：跳过 3 个私有包，从公网镜像安装
npm run install:mock

npm run dev:mock        # http://localhost:8081
```

浏览器控制台里每个接口都会打印 `[mock] GET /xxx {params, body, data}`。
接口没有登记时会出现 `[mock] 未登记接口` 警告，并返回 `data: null`。

## 原理

| 真实依赖 | mock 模式下的替身 |
|---|---|
| `auth-layout-zw`（登录/鉴权/request/store/mixin） | `mock/auth-layout-zw.js`：跳过 initApp，request 转到 `mock/routes.js` |
| `auth-layout-components` 样式 | `mock/empty.css` |
| `auth-zw-components/vue/FileUploader` | `mock/components/FileUploader.vue`（本地选文件，不上传） |
| `auth-zw-components/vue/RichTextEditor` | `mock/components/RichTextEditor.vue`（文本框） |
| AI 会话（axios + SSE 访问 agent.zhxiaoyuan.cn） | `mock/ai-chat.js`：axios adapter + fetch 流式模拟 |

入口：`vite.mock.config.js`。它复用 `vite.config.js`，加上别名，并在 index.html 中先于 main.js 注入 `mock/setup.js`。

## 数据文件

| 文件 | 内容 |
|---|---|
| `data/teacher.js` | 当前教师张晓雯（高中数学 · 教龄 8 年 · 一级教师 · 专技十级 · 区优青），指标定义（按市/区/校三级），档案数据，修改记录，填报任务 |
| `data/common.js` | 字典（113701 大事件分类、113702 愿景分类）、学年、教师选择器、大事件、校级评选、提示词配置 |
| `data/portrait-peer.js` | 六维得分、画像文案、画像指标绑定、分数段类型、同辈绑定字段、同辈对比（按勾选条件数改变组规模）、全校队伍分析、维度分析设置 |
| `data/vision.js` | 愿景目标、标准、我的愿景、分析流程（启动 → 4 次轮询 → 完成）、分析结构 JSON、分析报告 |
| `routes.js` | URL → handler 路由表，覆盖 `src/api/*.js` 的全部 72 个接口 |

## 必须保持一致的约定（改数据时注意）

- 指标 `code=base`、`name=teacher_base`；字段 `name=teacher_base_zc`；`field.indexCode` 等于指标 `code`。
- `getTeacherDataByCardId.data.teacher` 以指标 `code` 为键（不带 `teacher_` 前缀）。
- 六个维度的 id 1001–1006 和标题（教学实践/教研科研/德育工作/示范引领/管理履职/专业研修）在所有接口中必须一致。教师端最多 6 维，因为前端按标题匹配。
- id 一律用字符串；`analysisStatus`、`status`、`isShow`、`isEnable` 等枚举一律用数字（前端用 `===` 严格比较）。
- `analysisStructure` 中 `judge` 取 `pass` / `pending` / `fail`。`visionReport.reportContent` 是 **JSON 字符串**，不是 HTML。
- `peerCompareRecord/getLatest.statData` 是 **JSON 字符串**。
- 业务失败时在 handler 里 `throw new Error(msg)`，替身会 reject，并用 `Message.error` 提示，和真实拦截器一致。
- 数据在内存里，增删改会立即生效，刷新页面后恢复初始状态。
