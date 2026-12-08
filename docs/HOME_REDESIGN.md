# 成长首页改版设计方案（v0.1 · 待评审）

> 项目：teacher-growth-pc（Vue 2.7 + Element UI + Vite）
> 参考样式：`AI设计/jsfz`（Vue 3 + Tailwind 原型，首页 `HomeView.vue`）
> 目标：首页布局与视觉改为 jsfz 风格；左侧栏保留并支持折叠；**全部区块接现有接口**，达到可直接上线的程度。
> 日期：2026-11-24

---

## 0. 结论先看

| 项 | 决定 |
|---|---|
| 左侧栏 | 保留，新增「展开 224px / 折叠 64px 纯图标」两态，状态记在本地 |
| 顶部导航 | **不用** jsfz 的横向 TopNav，沿用现有侧栏 + 顶栏（面包屑 + 头像），顶栏左侧加折叠按钮 |
| 首页布局 | 照搬 jsfz 的骨架：横幅 → 成长概览 → 左主栏（快捷入口 / 档案两卡 / 三联卡）+ 右栏 420px（通知位 / 待办） |
| 视觉 | 采用 jsfz 设计令牌（学院蓝 `#1d6ae5`、浅蓝底 `#eef3fb`、16px 圆角立体卡片、区块标题竖条、错峰上浮入场） |
| 积分明细 / 积分上报 | 不做页面，做成**外链跳转**（快捷入口两枚图标），地址走统一配置 |
| jsfz 中没有接口支撑的区块 | 重新设计成有接口的内容（见第 3 节「替换表」），不保留演示假数据 |
| 技术实现 | 不引入 Tailwind、不升级 Vue 3；按 jsfz 视觉手写 SCSS，组件用 Options API，与现有工程一致 |

---

## 1. 现状梳理

### 1.1 现有首页（`src/views/growth-index`）

| 区块 | 组件 | 数据来源 | 问题 |
|---|---|---|---|
| 页面抬头 | index.vue | 静态 | — |
| AI 助手面板（数字人 + 三项任职 + 快捷提问） | gi-assistant-panel | `getTeacherDataByCardId` | 体量大，与 jsfz 风格差异大 |
| 学校教师发展大事件 | gi-calendar-panel | `eventPageList` | ✅ 真实接口 |
| 上报我的档案 | gi-mid-area | `teacherArchiveTaskMyTaskPage` | ✅ 真实接口 |
| 近一年新增成果 | gi-mid-area | **常量 `YEAR_NEW_COUNT='7'`** | ❌ 假数据 |
| 我的修改记录 | gi-mid-area | `record/page` + `myStatusNum` | ✅ 真实接口 |
| 成长愿景 | gi-vision-section | `visionTeacherGoalMyList` | ✅ 真实接口 |
| 我的画像雷达 | gi-portrait-section | **常量 `DIM_VALUES / DIM_REF`** | ❌ 假数据 |
| 校级评选 | gi-eval-section | `evaluationReportList` | ✅ 真实接口 |

### 1.2 jsfz 首页结构

```
HeroBanner（校园图 + 标语）
GrowthOverview（档案完整度 / 成果总数 / 证书数量 / 发展积分 / 画像匹配度）
┌ 左主栏 ─────────────────────────────┬ 右栏 420px ─────────┐
│ QuickAccess 快捷入口（10 宫格）       │ NoticeBoard 通知公告 │
│ HonorPlaza 荣誉广场 │ TodoPanel 我的待办 │ ArchiveTimeline 档案动态 │
│ Radar 雷达 │ AiSuggestions 建议 │ Trend 趋势 │                      │
└─────────────────────────────────────┴──────────────────────┘
```

jsfz 全部是写死的演示数据，只能借它的**布局和视觉**，内容必须按本项目接口重新落位。

---

## 2. 改版后首页布局

```
┌─ 顶栏：[≡折叠]  教师发展 › 成长首页                                    头像 姓名 ─┐
│                                                                                  │
│ ① 欢迎横幅：校园图 ｜ 朱晓雯老师，下午好 · 职称 / 岗位 / 骨干称号 ｜ 立德树人 追求卓越 │
│                                                                                  │
│ ② 我的成长概览：[综合发展指数◯] [画像类型] [同辈组内位置] [档案成果] [成长愿景]   │
│                                                                                  │
│ ┌ 左主栏 ──────────────────────────────────────┐ ┌ 右栏 420px ───────────────┐ │
│ │ ③ 快捷入口（10 宫格）                          │ │ ⑥ 学校教师发展大事件      │ │
│ │                                              │ │   （占 jsfz「通知公告」位）│ │
│ │ ④ 上报我的档案（2fr） │ 我的修改记录（3fr）    │ │                            │ │
│ │                                              │ │ ⑦ 我的待办                │ │
│ │ ⑤ 发展雷达 │ 发展建议(AI) │ 成长愿景           │ │   （占 jsfz「档案动态」位）│ │
│ └──────────────────────────────────────────────┘ └────────────────────────────┘ │
│                                                                                  │
│ 页脚：荣德励志 笃学力行 · © 南京市第十三中学 教师发展平台                           │
└──────────────────────────────────────────────────────────────────────────────────┘
                                                              右下角：AI 数字人悬浮球
```

④ 的两张卡按你给的截图做（左「上报我的档案」、右「我的修改记录」）。

### 2.1 响应式

| 视口宽度（内容区） | 规则 |
|---|---|
| ≥ 1440 | 如上图；概览 5 列，快捷入口 10 列，⑤ 三列 |
| 1280 – 1439 | 右栏缩为 360px；⑤ 变两列（成长愿景换行占满） |
| < 1280 | 右栏整体下移到左主栏下方；概览 3 列；快捷入口 5 列；④ 上下堆叠 |

内容区最大宽 1560px 居中（同 jsfz）。侧栏折叠后内容区自动变宽。

---

## 3. 区块设计与数据对接（核心）

### 3.0 替换表：jsfz 区块 → 本项目落位

| jsfz 区块 | 处理 | 原因 |
|---|---|---|
| HeroBanner | **保留并增强**：加问候 + 三项任职 | 原 AI 助手面板的有效信息（任职）挪到这里 |
| 成长概览 · 档案完整度 | **改**为「综合发展指数」环形图 | 无完整度接口；六维统计接口有总分 / 满分 |
| 成长概览 · 成果总数 | **改**为「档案成果」 | 由档案数据计算 |
| 成长概览 · 证书数量 | **改**为「同辈组内位置」 | 无证书接口；同辈对标有排名 |
| 成长概览 · 发展积分 | **删**，变成快捷入口里的「积分明细」外链 | 你的要求 |
| 成长概览 · 画像匹配度 | **改**为「画像类型」 | 分数段类型接口可匹配 |
| 成长概览 · 「较上学期 ↑」 | **删** | 无历史快照接口，不造假 |
| QuickAccess | **保留**，入口换成本系统的 10 项 | — |
| HonorPlaza 荣誉广场 | **删**，位置给「上报我的档案 + 我的修改记录」 | 无全校荣誉接口；截图要求 |
| TodoPanel 我的待办 | **保留**，挪到右栏，由前端聚合真实数据 | — |
| NoticeBoard 通知公告 | **改**为「学校教师发展大事件」 | 无通知接口；大事件接口语义最近 |
| ArchiveTimeline 档案动态 | **删** | 与修改记录重复 |
| RadarChart | **保留**，接同辈组内分位 | 与 jsfz 口径（组内分位）一致 |
| AiSuggestions | **保留**，接愿景分析的建议 | — |
| TrendChart 发展趋势 | **改**为「成长愿景」卡 | 无时间序列接口（见待定项 Q5） |
| AiAssistant 浮窗 | 用现有**数字人悬浮球**替代 | 已有全局 AI 会话；首页取消助手面板后悬浮球在首页也显示 |

### 3.1 ① 欢迎横幅

| 元素 | 数据 | 说明 |
|---|---|---|
| 背景图 | 静态资源 | 暂用 jsfz 的 `campus-hero.png`，**上线前需替换为学校实拍图**（Q4） |
| 问候语 | `authStore.getters.name` + 时段 | 「朱晓雯老师，下午好」 |
| 三项任职 | `getTeacherDataByCardId` → `computedTeacher` → title / grade / honor | 取不到显示「—」 |
| 标语 | 常量 | 「立德树人 追求卓越 · 成就每一位教师的专业成长」 |

高度 136px，文字区左白右蓝渐变遮罩（同 jsfz）。

### 3.2 ② 我的成长概览（5 张数据卡，均可点击）

| 卡片 | 主值 | 副文案 | 接口 / 计算 | 点击 |
|---|---|---|---|---|
| 综合发展指数 | 环形图 + `xx 分` | `满分 100` | `personalProfile/getDimensionStat` → `totalScore / totalTopScore` 归一（与画像页 `normalizeScore` 同口径，抽成公共函数） | `/growth/portrait` |
| 画像类型 | `稳步发展型` | typeDesc（截断 1 行） | `profileScoreTypeSet/matchType(归一分)` | `/growth/portrait` |
| 同辈组内位置 | `第 3 / 18` | `超过 76% 同辈` | `peerCompareRecord/getLatest` → `statData` (JSON) → `totalRank / peerNum / totalRatio` | `/growth/peer` |
| 档案成果 | `27 项` | `待审 2 · 退回 1` | 档案数据中全部列表型指标（arrayform）记录条数之和；副文案取 `myStatusNum` | 电子档案袋（外链） |
| 成长愿景 | `2 个目标` | `1 条已完成分析` | `visionTeacherGoalMyList` | `/growth/vision` |

空态：同辈未对标 →「尚未对标 · 去对标」；愿景为 0 →「未设置 · 去设置」；接口失败 → 数值位显示「—」+ 卡片内「重试」。
数字用 count-up 动画（1.5s，`prefers-reduced-motion` 下直接显示）。

### 3.3 ③ 快捷入口（10 宫格）

| # | 入口 | 类型 | 目标 |
|---|---|---|---|
| 1 | 我的画像 | 内部路由 | `/growth/portrait` |
| 2 | 成长愿景 | 内部路由 | `/growth/vision` |
| 3 | 同辈对标 | 内部路由 | `/growth/peer` |
| 4 | 电子档案袋 | 外链（新窗口） | `{curRootUrl}teacherArchivesSchNew/myTask/list` |
| 5 | 档案填报 | 外链 | 有进行中批次 → `myTask/index?taskCode=`；无则置灰 + 提示「暂无进行中的填报批次」 |
| 6 | 修改记录 | 外链 | `{curRootUrl}teacherArchivesSchNew/myRecord` |
| 7 | 校级评选 | 站内评审工作台 | `/growth/evaluation`，限校级队伍管理权限，功能状态见 [校级评选](school-review.md) |
| 8 | **积分明细** | 外链 | **地址待定（Q1）** |
| 9 | **积分上报** | 外链 | **地址待定（Q1）** |
| 10 | AI 助手 | 动作 | `$root.$emit('ai-chat-ask', '')` 唤起全局会话 |

所有外链统一放在新建的 `src/constants/home-links.js`，**侧栏和首页共用一份配置**，避免地址散落各处（现在 side-nav 和 gi-mid-area 各写了一遍）。
图标沿用 jsfz 的彩色渐变方块 + lucide 图标，悬停上浮。

### 3.4 ④-左 上报我的档案（按截图）

| 元素 | 数据 / 规则 |
|---|---|
| 标题 + 「进行中」标签 | 有进行中批次时显示 |
| 自动同步至区档案 | 固定文案 |
| 批次名 | `myTaskPage` → 当前时间在起止区间内、开始时间最新的一条（沿用现逻辑） |
| 填报时间 | `teacherReportStartTime 至 teacherReportEndTime`（精确到分） |
| 进度条 | 已过时间 ÷ 总时长 |
| 距截止还有 N 天 | 向上取整；**≤ 7 天变红**，> 7 天橙色；当天显示「今天截止」 |
| 填报按钮 | 外链 `myTask/index?taskCode=` |
| 空态 | 「暂无进行中的档案填报批次」+「查看历史任务」外链 |

### 3.5 ④-右 我的修改记录（按截图）

| 元素 | 数据 / 规则 |
|---|---|
| 标题角标 | `待审 n`（蓝）、`被退回 n`（红）← `myStatusNum` |
| 表格 | `record/page` pageSize=4；列：模块名称（蓝字可点）/ 申请时间 / 修改值 / 状态 |
| 模块名称点击 | 外链修改记录页 |
| 修改值 | 沿用现逻辑：`【修改】一条记录` 等 |
| 状态 | **截图里是「上报成功」（绿），现代码映射是 待审批 / 通过 / 退回 / 无需审批，需确认（Q3）**；退回状态悬停显示退回原因 |
| 更多 › | 外链修改记录页 |

### 3.6 ⑤ 三联卡

**发展雷达**（左）
- 首选：`peerCompareRecord/getLatest` → `statData.dimensions[].ratio`（组内分位 0–100），与 jsfz「组内分位」口径一致；副标题显示可比组人数。
- 兜底（教师从未做过同辈对标）：`getDimensionStat` 的 `score/topScore` 得分率，标题注明「得分率」。
- 两者都没有：空态「去同辈对标」。
- 用 ECharts（项目已装 v6）按需引入 RadarChart，替换现在手写的 canvas。
- 右上角「组内分位 · 详情」→ `/growth/peer`。

**发展建议（基于 AI 分析）**（中）
- 取数链：`myList` → 取最近一条 `analysisStatus=3` 的愿景 → `visionAnalysis/latest` → `analysisStructure` → 按「满分 − 得分」差距排序取前 3 条 `suggestion`。
- 每条「去查看 →」跳 `/growth/vision`（带愿景 id）。
- 兜底：无已完成分析时用同辈 `weakDimensions` 生成「建议关注：教研科研」；再没有则显示「设置成长愿景，获取 AI 发展建议」按钮。
- 这条链有 3 次串行请求，**放在首屏之后懒加载**，不拖慢首屏。

**成长愿景**（右，替换 jsfz「发展趋势」）
- 复用现 gi-vision-section 的数据逻辑（`myList` 按目标归并），改成 jsfz 卡片样式：每行「当前任职 → 目标」+ 分析状态小标签。
- 最多显示 3 行，超出「查看全部」→ `/growth/vision`。

### 3.7 ⑥ 学校教师发展大事件（右栏上）

- `eventPageList` pageSize=50，首页显示 6 条：**进行中 → 未开始（按开始时间近到远）→ 已结束（最近的）**。
- 行样式同 jsfz 通知公告：状态标签（进行中=红底「进行中」、未开始=蓝、已结束=灰点）+ 标题 + `MM-DD`。
- 点击标题 → 复用现有 `gi-event-dialog` 详情弹框。
- 「查看更多」→ 右侧抽屉（el-drawer）展示全部大事件时间线（复用现 gi-calendar-panel 的列表逻辑）。

### 3.8 ⑦ 我的待办（右栏下，前端聚合）

| 来源 | 待办文案 | 截止 | 去处理 |
|---|---|---|---|
| 进行中的填报批次 | 完善档案材料 · {批次名} | 批次结束时间 | 外链填报 |
| `myStatusNum.backNum > 0` | 有 n 条档案修改被退回 | — | 外链修改记录 |
| 评选活动 `status=1 申报中` | 评选申报 · {活动名} | `endTime` | 外链活动申报页 |
| 愿景 `analysisStatus` 1 / 4 | 成长愿景待分析 / 分析失败 | — | `/growth/vision` |

- 按截止时间升序，无截止的排后；最多 4 条，标题旁红色数量角标为总数。
- 截止 ≤ 3 天的标红。
- 全部为空：「暂无待办，继续保持」。
- 这些数据和 ④、②、③ 共用同一份请求结果，不重复调用（见 4.2）。

---

## 4. 技术方案

### 4.1 文件改动清单

| 文件 | 动作 |
|---|---|
| `src/views/growth-index/index.vue` | 重写：新布局容器 + 统一取数 |
| `src/views/growth-index/home-data.js` | 新建：首页取数与派生计算（纯函数，便于单测） |
| `src/views/growth-index/components/gh-*.vue` | 新建 10 个：hero / overview / stat-card / quick-entry / report-batch / record-table / radar / suggest / vision / event-board / todo |
| `src/views/growth-index/components/gi-event-dialog.vue` | 保留复用 |
| `gi-assistant-panel / gi-calendar-panel / gi-mid-area / gi-vision-section / gi-portrait-section / gi-eval-section` | 删除（逻辑迁入新组件） |
| `src/constants/growth-index.js` | 删除 `YEAR_NEW_COUNT / DIM_*` 等演示常量 |
| `src/constants/home-links.js` | 新建：外链统一配置（含积分两项） |
| `src/styles/home.scss` | 新建：jsfz 令牌 + 首页样式（`.gh-` 前缀），在 index.vue 引入 |
| `src/styles/global.scss` | 删除旧首页样式（约 160 行）；侧栏加折叠态样式 |
| `src/components/layout/side-nav.vue / top-bar.vue / growth-layout.vue` | 侧栏折叠（见第 5 节） |
| `src/App.vue` | 去掉「首页不显示悬浮球」的判断 |
| `src/assets/home/campus-hero.png` | 新增横幅图（暂用 jsfz 素材） |
| `src/utils/score.js`（或新 util） | 抽出 `normalizeScore`，画像页与首页共用 |

> 关于 CONTRACT.md §7「样式全部集中到 global.scss」：首页样式独立成 `home.scss`（非 scoped、统一 `.gh-` 前缀），这样整块可替换、不污染其他页。需要同步更新 CONTRACT.md。

### 4.2 取数编排

容器 `index.vue` 一次性并行发起，结果通过 props 分发：

| 请求 | 用于 |
|---|---|
| `getTeacherDataByCardId` | ① 任职、② 档案成果 |
| `personalProfile/getDimensionStat` | ② 指数、⑤ 雷达兜底 |
| `profileScoreTypeSet/matchType` | ② 画像类型（依赖上一条） |
| `peerCompareRecord/getLatest` | ② 组内位置、⑤ 雷达、⑤ 建议兜底 |
| `visionTeacherGoalMyList` | ② 愿景、⑤ 建议、⑤ 愿景卡、⑦ 待办 |
| `teacherArchive/task/myTaskPage` | ③ 填报入口、④ 批次卡、⑦ 待办 |
| `teacherIndex/record/page` | ④ 修改记录 |
| `teacherIndex/record/myStatusNum` | ② 副文案、④ 角标、⑦ 待办 |
| `assessment/project/reportList` | ⑦ 待办 |
| `aiAnalysis/event/pageList` | ⑥ 大事件 |
| （懒加载）`visionAnalysis/latest` → `analysisStructure` | ⑤ 建议 |

- 每个区块**独立的** loading（骨架屏）/ 空态 / 失败重试，一个接口挂掉不影响其他区块。
- 首屏 10 个并行请求；建议链路在首屏渲染后再发。

### 4.3 视觉令牌（来自 jsfz `style.css`）

| 令牌 | 值 |
|---|---|
| 主色 / 深主色 | `#1d6ae5` / `#0f3f9e` |
| 页面底色 | `#eef3fb` |
| 正文 / 次要文字 | `#1a2b4a` / `#64748f` |
| 边框 / 浅底 | `#dfe8f5` / `#f3f7fd` |
| 强调 / 危险 / 成功 | `#f59e0b` / `#ef4444` / `#10b981` |
| 卡片 | 白底、1px 边框、16px 圆角、双层柔和阴影，悬停上浮 4px |
| 区块标题 | 16px 粗体，左侧 4px 渐变蓝竖条 |
| 字体 | Noto Sans SC → PingFang SC → Microsoft YaHei |
| 动效 | 区块错峰上浮入场 0.7s；减少动效偏好下关闭 |

### 4.4 注意事项（踩坑点）

1. **Lucide 图标与 v-if 冲突**：项目用 MutationObserver 把 `<i data-lucide>` 替换成 `<svg>`，Vue 虚拟 DOM 不知情，`v-if` 切换分支会出现图标残留或列表被吞（gi-vision-section 已有注释）。新组件里**带图标的分支一律用 v-show**，或给图标外包一层带 key 的 `<span>`。
2. **时间解析**：统一用 `replace(/-/g,'/')` 后再 `new Date`（Safari 兼容），抽到 `utils/format.js`。
3. **ECharts**：按需引入 + ResizeObserver 自适应（侧栏折叠会改变宽度，必须监听）。

---

## 5. 左侧栏折叠

| 项 | 规格 |
|---|---|
| 两态 | 展开 224px（现状）/ 折叠 64px（纯图标） |
| 切换入口 | 顶栏面包屑左侧图标按钮（`panel-left-close` / `panel-left-open`） |
| 记忆 | `localStorage['tg-sidebar-collapsed']` |
| 默认 | 无记忆时：视口 < 1366 默认折叠，否则展开 |
| 折叠态 Logo | 只显示方形图标；隐藏平台名称、底部校园图 |
| 折叠态菜单 | 分组标题隐藏，各组子菜单图标平铺，组与组之间加细分隔线；悬停 `el-tooltip`（右侧）显示菜单名；当前路由图标高亮 |
| 外链菜单 | 折叠态同样新窗口打开 |
| 过渡 | 宽度与 `.workspace` 左边距 0.2s 同步过渡 |
| 实现 | 状态放 Vuex `app.sidebarCollapsed`（新增小模块），layout 根节点加 `.is-collapsed` 类，样式全部挂在这个类下 |

---

## 6. 运行与联调

开发环境使用学校测试平台登录。安装项目依赖后运行 `npm run dev`，测试和生产构建分别使用 `npm run build:test` 和 `npm run build`。业务请求经学校平台鉴权，私有组件从项目配置的 npm 源安装。

---

## 7. 实施阶段与验收

| 阶段 | 内容 | 验收标准 |
|---|---|---|
| P1 外壳 | 侧栏折叠 + 顶栏按钮 + 主题令牌 | 两态切换流畅、刷新后保持；所有已有页面在两态下布局不错乱 |
| P2 首页 | 7 个区块 + 取数编排 | 所有区块数据来自接口（无常量假数据）；每块独立加载 / 空态 / 失败重试；三档宽度下布局正确 |
| P3 主题 | 按 Q2 结论处理全站配色 | 其他页面视觉回归检查通过 |
| P4 上线准备 | 第 6 节运行方式 + 测试环境联调 | 正式环境登录 → 首页 → 各外链跳转全通 |

---

## 8. 待你确认的问题

| # | 问题 | 我的建议 |
|---|---|---|
| **Q1** | 「积分明细」「积分上报」跳到哪个系统的什么地址？是否要带参数（taskCode / 学年等）？ | 给地址后填进 `home-links.js`，未给之前图标置灰 |
| **Q2** | 配色范围：只改首页，还是全站换成 jsfz 学院蓝？ | **建议全站换**。侧栏 / 顶栏是所有页面共用的，只改首页会出现「首页蓝、其他页绿」。现有样式大多已走 CSS 变量（约 240 处），换令牌即可；另有约 53 处写死的绿色色值和 Element 主色需要逐个替换，再对每个页面做一遍视觉回归 |
| **Q3** | 修改记录「状态」文案：截图是「上报成功」，现代码是「待审批 / 通过 / 退回 / 无需审批」，以哪个为准？`approvalStatus` 完整枚举是什么？ | 以档案系统修改记录页的口径为准 |
| **Q4** | 横幅图有没有学校实拍图？ | 先用 jsfz 的图，上线前替换 |
| **Q5** | jsfz 的「发展趋势」没有接口支撑，我改成了「成长愿景」卡。是否还想要趋势图？ | 如果要，可以按档案里各类成果的时间字段统计「近 6 学年新增成果数」，前端可算，但每个指标的时间字段需要配置映射，建议放二期 |
| **Q6** | 「档案成果」数的口径：所有列表型档案记录条数之和，可以吗？ | 可以先这样，后续若档案系统有「成果数」接口再替换 |
| **Q7** | 有没有真正的「通知公告」接口？ | 没有就用大事件占位（本方案默认） |
| **Q8** | 首页原有的大块「AI 助手面板」（数字人 + 快捷提问）确定去掉、只保留右下角悬浮球吗？ | 建议去掉，与 jsfz 一致，首页更紧凑 |

---

## 9. v1 实施记录（2026-11-24）

按本方案「我的建议」一栏落地，待定项的临时处理如下，确认后再改：

| # | 本版处理 | 需要你给 / 改的地方 |
|---|---|---|
| Q1 积分外链 | 占位路径 `teacherPoints/myDetail`、`teacherPoints/report` | `src/constants/home-links.js` 顶部两个常量；置空则首页入口置灰「暂未开放」 |
| Q2 配色 | **全站**换成学院蓝：`:root` 令牌 + Element 主色 + AI 会话主题 + 全部写死的绿色系色值（脚本按色相旋转，保留明暗层次） | CSS 变量名 `--green` 等未改名（240 处引用），值已是蓝色 |
| Q3 修改记录状态 | 沿用原口径：待审批（蓝）/ 通过（绿）/ 退回（红，悬停看原因）/ 无需审批（灰） | 若要显示「上报成功」，改 `home-data.js` 的 `APPROVAL_STATUS` |
| Q4 横幅图 | jsfz 素材裁切压缩（83KB） | 同名覆盖 `src/assets/home/campus-hero.jpg` |
| Q5 趋势图 | 未做，位置给「成长愿景」 | — |
| Q6 档案成果口径 | 卡片改名「档案记录」= 所有列表型档案记录条数之和（含班主任、继续教育，不全是成果） | — |
| Q7 通知公告 | 用大事件 | — |
| Q8 AI 面板 | 已去掉；右下角数字人悬浮球全站显示，快捷入口「AI 助手」同样唤起 | — |

实现与方案的差异：

- 发展建议直接取 `visionAnalysis/latest` 返回的 `fixPath`，不再调 `analysisStructure`（少一层请求）
- 宽度分档按**容器宽度**（ResizeObserver）而非视口：≥1400 xl / ≥1180 lg / ≥1000 ml / ≥760 md / sm，侧栏折叠时自动换档
- 卡片头统一用截图样式（浅底图标块 + 18px 粗标题），没用 jsfz 的竖条标题
- 字号沿用站点约定，正文不小于 14px（jsfz 原型里 11–12px 的说明文字都放大到了 14px）
- 横幅三项任职改为按「画像指标绑定」口径（`getProfile.bindList` + `buildProfileSlots`）取值；旧首页这三项一直显示「—」（读的字段名不存在）

新增 / 删除文件见 git status；旧首页 6 个 gi-* 组件、`constants/growth-index.js`、global.scss 中约 200 行旧首页样式已删除。

---

## 10. v2 改版（2026-11-24）：参考改为 jsfz「发展指数」页

> v1 误以 jsfz 首页（HomeView）为参考；v2 改以 jsfz `DevelopmentIndexView`（发展指数页）为参考重做。第 2、3 节的布局与区块设计作废，以本节为准；第 4.4、5、6 节仍有效。

### 10.1 布局

```
成长首页 ● 数据拉取于 MM-DD HH:mm ⟳                          [积分明细 ↗][积分上报 ↗]
┌ 档案画像卡（1.6fr）────────────────────────────┐ ┌ AI 小助手（1fr）──────────┐
│ 头像 姓名 [画像类型]  学科·教龄·职称·岗位   角色  [我的画像] │ │ 朱晓雯老师，想看看哪方面？   │
│ 综合发展指数 68 分 [组内前 50%]       六维雷达          │ │ [提问框][分析维度▾][评审场景▾]│
│ [组内排名 | 档案记录 | 成长愿景]       （我的分位/组内中位）│ │ 快速评估：我的成长愿景逐条    │
│ 成长阶梯：职称 / 岗位 / 骨干称号 台阶 + 评估徽标           │ │   一级教师   [1 项待确认] › │
└────────────────────────────────────────────────┘ └──────────────────────────┘
✦ AI 建议条：愿景分析的补齐路径轮播                         [忽略][去处理]
┌ 上报我的档案（2fr）┐ ┌ 我的修改记录（3fr）──────────────┐
┌ 教师发展大事件（3fr）──────────┐ ┌ 我的待办（2fr）──────┐
```

### 10.2 jsfz 区块 → 本系统数据

| jsfz 发展指数页 | 本系统 | 数据来源 |
|---|---|---|
| 时间范围 / 学科线切换 | **不做**（接口不支持按时段、按线统计）；位置放积分明细 / 积分上报外链 | `home-links.js` |
| 发展指数 98.3 分 | 综合发展指数（0~100） | `getDimensionStat` 总分 ÷ 满分 |
| 组内前 35.3% | 组内前 X% | `peerCompareRecord/getLatest` → `100 − totalRatio` |
| 组内排名 / 成果记录 / 成长速度 | 组内排名 / 档案记录 / 成长愿景（成长速度无数据，不做） | 同辈对标 / 档案 / `myList` |
| 学科线·主线 标签 | 画像类型（稳步发展型等） | `profileScoreTypeSet/matchType` |
| 雷达：我的分位 + 组内中位 | 同（未对标时回落六维得分率，不画中位线） | 同辈对标 `dimensions[].ratio` |
| 成长阶梯 | 按**愿景分类**动态生成轴（职称 / 岗位 / 骨干称号…）；台阶 = 分类绑定档案字段的选项；当前级 = 档案值；虚线 = 已选愿景目标 | `visionStandard/goalOptions` + 档案 + 指标字段定义 |
| 阶梯右侧徽标（差 2 项 / 可申报 / 1 项待确认） | 同口径，取该分类已选愿景的最近评估；未选愿景显示「设为愿景」 | `visionAnalysis/latest` 的 gateFailCount / gatePendingCount / conclusion |
| AI 小助手提问 + 分析维度 / 评审场景 | 提问交给全局 AI 会话弹窗（不在卡片内自建对话） | `$root.$emit('ai-chat-ask')` |
| 快速评估列表 | 我的成长愿景逐条（目标 + 依据标准 + 评估徽标），点击进入成长愿景并定位该条 | `myList` + `latest`；成长愿景页新增 `?tg=` 定位 |
| AI 建议条（忽略 / 加入计划） | 忽略（本地记住）/ 去处理（进入对应愿景）；无「加入计划」接口 | `latest.fixPath` |
| 积分明细表 | **不做**，改外链 | — |
| （截图）上报我的档案 + 我的修改记录 | 保留 | 原接口 |
| —— | 教师发展大事件 + 我的待办 保留（后台「发展大事件管理」的教师端出口） | 原接口 |

### 10.3 新增依赖 / 需确认

| # | 事项 |
|---|---|
| Q9 | 成长阶梯调用 `visionStandard/goalOptions`（成长目标字典，含绑定字段与选项值）。**需确认教师账号有该接口读取权限**；无权限时阶梯显示「成长目标加载失败」，其余区块不受影响 |
| Q10 | 阶梯台阶顺序取档案字段选项的配置顺序；「未定级 / 暂无称号 / 无」开头的选项不作为台阶 |
| Q11 | AI 会话走 agent 后端，本地模拟数据下不会回答（v1 起即如此） |

### 10.4 文件

- 新增：`gh-profile-card / gh-dev-radar / gh-ladder / gh-ai-panel / gh-chip-menu / gh-guide-bar.vue`，`src/assets/home/ai-assistant.jpg`（11KB）
- 删除：`gh-hero / gh-overview / gh-quick-entry / gh-suggest / gh-vision / gh-radar.vue`，横幅图 `campus-hero.jpg`
- 修改：`growth-vision/index.vue` 支持 `?tg=` 定位到指定愿景

---

## 11. v3 调整（2026-11-25）：球员卡 + 成长 buddy + 工具条瘦身

### 11.1 改动清单

| # | 位置 | 改动 |
|---|---|---|
| 1 | 布局壳 `layout/side-nav.vue` + `global.scss` | 侧栏重做：品牌区改为「Logo + 校名 / 平台名」两行（原独立 `.platform-name` 行合并进来）；分组标题降为 12px 淡色标签；菜单项改圆角胶囊 + 淡蓝选中底 + 左侧 3px 竖条（原为整块实心蓝底 + 圆点）；**删除左下角校园图片块**（`.sidebar-bottom` / `.school-photo`） |
| 2 | `gh-profile-card.vue` | 左半边改为球员卡（NBA2K）式：大号综合指数 + 组内分位胶囊；下方六维**能力值列表**（维度名 / 分档进度条 / 数值，色阶与「我的画像」球员卡一致）；三项计数（组内排名 / 档案记录 / 成长愿景）压成一行虚线分隔条；**删除「班主任 · 是」角色胶囊**，「我的画像」按钮保留；雷达不动 |
| 3 | `gh-ladder.vue` | 无阶梯时的空态补「添加成长愿景」按钮，跳 `/growth/vision` |
| 4 | `gh-ai-panel.vue` | 「AI 小助手」改名「教师成长 buddy」；**删除「××老师，想看看哪方面？」问候语**；快速评估重做为愿景卡（目标 + 依据标准 + 评估徽标 + 门槛逐条比对：左条件 / 右本人档案情况，pass 绿勾 / pending 虚线橙圈 / fail 红叉），**不提供补录**，卡底「查看详情」跳成长愿景 |
| 5 | `index.vue` + `gh-report-entry.vue` | 工具条去掉「积分明细 / 积分上报」两个外链接；「上报我的档案」由整张卡片改为**工具条右侧紧凑入口**（批次名 + 距截止天数 + 时间进度 + 填报），「我的修改记录」独占一行 |
| 6 | 全站 | 去掉所有英文眉标（`.eyebrow` / `.dlg-eyebrow` / `.sec-eyebrow`，含 TEACHER DEVELOPMENT PORTRAIT REPORT、PEER BENCHMARK REPORT、admin 各页与各弹窗）；**删除右下角数字人悬浮球** `ai-dh-fab`（`components/ai-dh-fab.vue` 与 `utils/digital-human.js` 文件保留但已无引用） |

### 11.2 新增数据请求

快速评估卡的门槛逐条比对需要 `visionAnalysis/gateList`：`index.vue` 在拿到 `visionAnalysis/latest` 汇总后，对**最多 3 条**已完成分析的愿景各取一次 gateList（`GATE_LIMIT`），单条失败不影响其余；三态由 `evalState`（`myList` / `latest` / `gateList` 合并）驱动。

### 11.3 待确认

| # | 事项 |
|---|---|
| Q12 | `gateList` 的 `judge` 字段接口文档写的是数字（1 符合 / 2 待确认 / 3 不符合），本地 mock 是字符串（pass / pending / fail）；`home-data.judgeKey()` 两种都兼容 |
| Q13 | 管理端「我的画像设置」里仍有「报告英文眉题」配置项（`reportEyebrow`），教师端已不再展示；是否一并从该页表单与保存接口下掉，待确认 |

## 12. v4 调整（2026-11-25）：删工具条 + 证件照头部 + 侧栏层级

| # | 文件 | 改动 |
|---|---|---|
| 1 | `index.vue` | **删除整条工具条**（「成长首页」标题、Mock 标记、数据拉取时点）与画像卡底部三项计数（组内排名 / 档案记录 / 成长愿景）；「上报我的档案」入口挪到成长建议条右侧同一行（`.gh-row-guide`）。`pulledAt` 精确到秒 |
| 2 | `gh-profile-card.vue` | 头部改为档案「个人信息」页样式：左侧 3:4 证件照块（取登录用户头像，无头像回落姓氏字块，底部「我的画像 ›」整块可点）；右侧姓名 + 类型标签 + **两列「标签 值」字段**（画像指标绑定里 bindType 1/2/3/4/5/6/10 的槽位，按 sortNo 最多 6 项，替代原一行 metaLine）；原「我的画像」按钮位置改为「数据分析基于 YYYY-MM-DD HH:mm:ss」+「重新拉取并分析」（触发 `loadAll`，加载中图标旋转） |
| 3 | `home.scss` | 头部三栏 grid；`gh-w-lg` 及以下（容器 < 1400px）数据时点落到字段下方一行（左时间右按钮，虚线分隔），`gh-w-sm` 字段单列 |
| 4 | `gh-ai-panel.vue` | 「教师成长 buddy」→「教师成长Buddy」，去掉星星图标；形象改为底边贴提问框、露出到领带（146×104，四边渐隐）；**快速评估卡头**改为浅蓝通栏：图标 | 目标名 + 评审标准两行 | 徽标，左右内边距与条件行一致 |
| 5 | `side-nav.vue` + `global.scss` | 一级菜单（分组）加图标、15px 深色加粗、44px 行高；二级菜单 14px 灰色、缩进挂在左侧细引导线上，选中竖条压在引导线上 |

### 11.4 补充调整（2026-11-25 下午）

- 画像卡去掉画像类型标签（「教学见长型」），同时删掉只为它服务的 `profileScoreTypeSet/matchType` 请求
- 「数据分析基于 … / 重新拉取并分析」移到姓名同一行右侧，各宽度档都不再单独占一块
- 综合发展指数去掉「六维加权 · 满分 100」小字
- 首页内容区收窄：`main.wide` 由最大 1560px、左右 20px 改为最大 1440px、左右 40px 留白
- 成长建议从独立横条挪进「教师成长Buddy」标题下（`gh-guide-bar.vue` 改为紧凑提示：两行文字 + 去处理 / 忽略 / 换一条）
- 恢复顶部工具条：「成长首页」标题 + 右侧「上报我的档案」紧凑入口
- 新增默认插画证件照 `src/assets/home/teacher-avatar.svg`：教师未上传头像或头像加载失败时画像卡使用；mock 模式的演示头像也换成这张
- Buddy 建议只显示一行短句（超长省略，完整文本在 title），操作只保留「忽略」；同辈弱项文案改为「建议补齐「XX」成果材料～」

## 13. v5 调整（2026-11-25 晚）

| # | 文件 | 改动 |
|---|------|------|
| 1 | `home.scss` | 画像卡档案字段改四列网格（`auto 1fr auto 1fr`，字段项 `display:contents`）：标签左对齐，首字与姓名左缘对齐，同列值左缘对齐，标签列宽取本列最长标签（上限 8em） |
| 2 | `gh-ladder.vue` + `home.scss` | 去掉目标台阶呼吸光、旗标常驻上下浮动；改为只有「当前 → 愿景」一段循环动画（4s 周期）：光点从当前台阶踏面走到目标台阶，途经台阶逐级点亮，到达时旗标跳一下；尚未获评时只有逐级点亮。周期常量 JS（WAVE_CYCLE）与 scss（gh-run / gh-wave）需保持一致 |
| 3 | `gh-ai-panel.vue` + `home.scss` | 「教师成长 Buddy」→「教师成长Buddy」；形象改为钉在 hero 右上角、头发顶贴卡片上沿（146×146，顶边不渐隐），对话态不再改变尺寸位置 |
| 4 | `gh-notice.vue` + `home.scss` | 通知拆成两张卡并排：左「我的修改记录」（待审 / 被退回 / 全部），右「教师发展大事件」（进行中数 / 全部 N 打开抽屉）；去掉页签与类型列，每卡最多 6 条；`gh-w-sm` 上下排列，`lg/md` 隐藏说明列 |
