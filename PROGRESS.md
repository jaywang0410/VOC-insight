# InsightAI 项目进度记录

本文件由 `/progress-tracker` skill 自动更新，记录每次会话的详尽进度、未解决问题和后续规划。

---

## Session: 2026-04-17

### Completed

- **UI 简化**：移除右侧 AssetCanvas 中的左侧「项目资产」时间轴面板（`AssetTimeline`），资产统一通过顶部 Tab 栏访问
- **修复 AI API 报错**：根因是 `chat-panel.tsx` 的 auto-respond effect 将用户在 Canvas 点击「确认此版」后插入的确认消息误当作新的用户输入，强制以 `kickoff` intent 调用 AI，导致长对话下 API 失败；修复后只对 `stage === 'kickoff'`、带附件、或显式声明 `intent` 的消息自动响应
- **数据分析确认后自动跳转报告生成**：在 `asset-canvas.tsx` 中，当用户在「数据分析」Tab 点击「确认此版」时，自动切换到「洞察报告」Tab，并向聊天队列插入 `intent: 'report'` 的消息，触发 `ReportAgent` 自动生成专业洞察报告
- **修复文件导入报错**：根因是 `pdf-parse` 依赖的 `pdfjs-dist` 在 Next.js 服务端打包时崩溃，导致 `/api/analyze-file` 500 并返回 HTML 错误页面；修复方式是在 `next.config.mjs` 中将 `pdf-parse` / `pdfjs-dist` 加入 `experimental.serverComponentsExternalPackages`
- **类型扩展**：在 `ChatMessage` 中新增可选 `intent` 字段，用于前端精确控制消息的路由意图

### Files Changed

- `components/asset-canvas.tsx`
- `components/chat-panel.tsx`
- `components/asset-timeline.tsx` (已停用，不再渲染)
- `types/index.ts`
- `next.config.mjs`
- `PROGRESS.md`

### Unresolved Issues

1. 浏览器端完整工作流实测：需验证「确认方案 → 生成问卷 → 发布/导入数据 → 数据分析 → 确认分析 → 自动生成洞察报告」的端到端闭环
2. PRD.md 第 12 节「项目规划表」已严重滞后，需要更新各模块的实际状态

### Next Steps

1. 用户在浏览器打开 `http://localhost:3000` 实测完整工作流
2. 根据实测反馈修复剩余问题
3. 更新 PRD 规划表与实际进度对齐

### Decisions

- 不再使用左侧资产时间轴，统一以顶部 Tab + 确认流转的方式管理资产
- 用户消息可携带 `intent` 字段，作为 auto-respond 和意图推断的精确信标

---

## Session: 2026-04-16 05:15

### Completed

- **Task 1: 文件上传分析链路（P0 #4）**
  - 安装并配置服务器端文件解析库：`mammoth` (docx)、`xlsx` (xlsx)、`pdf-parse` v2 (pdf)
  - 创建 `services/ai/agents/file-analysis-agent.ts`，复用现有 `buildFileAnalysisPrompt`
  - 创建 `app/api/analyze-file/route.ts`，支持 `.txt/.md/.csv/.json/.docx/.xlsx/.pdf` 的文本提取
  - 注册 `FileAnalysisAgent` 到 `AgentRouter`，并添加 attachments 自动检测路由
  - 修改 `components/chat-panel.tsx`：
    - Paperclip 按钮触发文件选择器
    - 文本文件客户端 `FileReader` 读取，二进制文件调用 `/api/analyze-file`
    - 上传时显示 loading 状态
    - 用户消息气泡渲染附件 chips
    - 有 attachments 的消息自动路由到 `file_analysis` agent
    - 自动回复 effect 检测附件并路由到 `file_analysis`
  - 修改 `app/page.tsx`：
    - 首页「导入已有大纲」改为可点击的「导入文件」按钮
    - 支持从首页直接选择文件，自动创建项目并跳转到项目页触发 AI 分析
  - 更新 `detectAssetType`，识别文件分析输出（`## 识别结果`、`## 分析大纲`）为 `analysis` asset
  - 为 `analysis` asset 添加专属 SmartActions：`确认此版` | `深入分析` | `重新生成`
  - `npm run build` 编译通过，dev 服务器持续运行在 `http://localhost:3000`

### Files Changed

- `package.json` (+ `package-lock.json`)
- `services/ai/agents/file-analysis-agent.ts` (new)
- `app/api/analyze-file/route.ts` (new)
- `app/api/chat/route.ts`
- `services/ai/agents/agent-router.ts`
- `components/chat-panel.tsx`

### Unresolved Issues

1. 浏览器端实测文件上传完整链路（txt 客户端提取、docx/pdf 服务端提取、AI 分析大纲生成、右侧 analysis asset 展示、深入分析按钮）
2. 浏览器端实测登录/注册、同步到云端、拉取合并流程

### Next Steps

1. 用户在浏览器中打开项目页，点击 Paperclip 上传文件测试端到端流程
2. 测试 Sidebar 的登录/注册弹窗和同步按钮

---

## Session: 2026-04-16 04:30

### Completed

- **Phase A 多 Agent UI 联动**：
  - 新增 `QuestionnaireAgent`、`InterviewAgent`、`AnalysisAgent`、`ReportAgent`，全部注册到 `AgentRouter`
  - `chat-panel.tsx` 扩展自动资产创建：根据 AI 输出标题关键词自动识别为 plan/questionnaire/interview_guide/analysis/report asset
  - 方案确认后，SmartActions 出现下游操作：`生成问卷`、`生成访谈提纲`、`生成研究报告`
  - `AssetCanvas` 支持所有文本类型资产（plan/questionnaire/interview/analysis/report/note）的基础编辑
  - 用户输入关键词（如「问卷」「访谈」「报告」）时，前端自动推断并路由到对应 agent
- **Phase C 增强 Agent 智能化**：
  - `ProjectContext` 自动注入 confirmed assets 内容到所有 downstream agent prompt
  - `chat-panel.tsx` 发送请求时自动构建并传递 `projectContext`
- **Phase D 系统健壮性**：
  - `project-store.ts` 增加 `migrate` 函数，为 localStorage 中的旧项目自动补全缺失的 `status/version` 字段
  - API 请求失败时，错误消息附带「重试」SmartAction，点击可直接重试上一次的请求
- 清理 `.next` 缓存并重启 dev 服务器，确认运行在 `http://localhost:3000`

### Files Changed

- `services/ai/agents/questionnaire-agent.ts`
- `services/ai/agents/interview-agent.ts`
- `services/ai/agents/analysis-agent.ts`
- `services/ai/agents/report-agent.ts`
- `app/api/chat/route.ts`
- `components/chat-panel.tsx`
- `components/asset-canvas.tsx`
- `stores/project-store.ts`
- `PROGRESS.md`

### Issues Found & Fixed

- **Bug**: 方案确认后无法继续生成下游资产（问卷/访谈提纲/报告）
- **Fix**: 新增 4 个专业 Agent 并在前端增加下游 SmartActions + 自动意图推断
- **Bug**: localStorage 旧项目缺少新字段可能导致异常
- **Fix**: Zustand persist 增加 migrate，自动补全 `status` 和 `version`
- **Bug**: API 失败时只能手动重发
- **Fix**: 错误消息增加「重试」按钮，一键重试上一次 intent

### Unresolved Issues

1. 浏览器端实测：验证多 Agent 完整链路（方案 → 确认 → 生成问卷 → 右侧编辑 → 确认问卷）
2. PRD.md 中 P0 功能已接近完成，P1 的问卷/访谈可视化编辑器按计划延后

### Next Steps

1. 用户在浏览器打开 `http://localhost:3000` 测试端到端多 Agent 链路
2. 回到 PRD.md 中继续开发后续 MVP 功能（按用户指定的优先级推进）

---

## Session: 2026-04-16 03:00

### Completed

- **Phase 1 基础层**：扩展 `types/index.ts`，新增 `AssetStatus`、`ProjectContext`，扩展 `Asset` 增加 `status/version/parentAssetId`
- **Phase 1 基础层**：扩展 `stores/project-store.ts`，新增 `updateAsset`、`setAssetStatus`、`cloneAsset`，`addAsset` 自动初始化 `status='draft'`, `version=1`
- **Phase 2 Agent 路由层**：创建 `services/ai/agents/base-agent.ts`、`agent-router.ts`、`context/project-context.ts`
- **Phase 3 核心 Agent 迁移**：创建 `intention-agent.ts`、`kickoff-agent.ts`、`plan-agent.ts`，重写 `app/api/chat/route.ts` 使用 `AgentRouter`
- **Phase 4 AssetCanvas MVP**：
  - 创建 `components/asset-timeline.tsx`：左侧资产时间轴，显示类型、状态、版本
  - 创建 `components/asset-editors/plan-editor.tsx`：简易 Markdown 编辑器
  - 重写 `components/asset-canvas.tsx`：左侧时间轴 + 右侧编辑器 + 操作工具栏（确认此版 / 基于此版再改 / 废弃）
- **Phase 5 闭环 wiring**：
  - `chat-panel.tsx` 发送请求时注入 `projectContext`
  - AI 生成方案后自动创建 draft `plan` asset
  - 点击「确认方案」时同步将对应 asset 标记为 `confirmed`
- 清理 `.next` 缓存、重新 `npm run build` 编译通过，dev 服务器确认运行在 `http://localhost:3000`

### Files Changed

- `types/index.ts`
- `stores/project-store.ts`
- `services/ai/agents/base-agent.ts`
- `services/ai/agents/agent-router.ts`
- `services/ai/agents/intention-agent.ts`
- `services/ai/agents/kickoff-agent.ts`
- `services/ai/agents/plan-agent.ts`
- `services/ai/context/project-context.ts`
- `app/api/chat/route.ts`
- `components/asset-canvas.tsx`
- `components/asset-timeline.tsx`
- `components/asset-editors/plan-editor.tsx`
- `components/chat-panel.tsx`
- `PROGRESS.md`

### Issues Found & Fixed

- **Bug**: AI 连续几轮返回高度类似的大段文字，用户体验差
- **Fix**: Prompt 从「强制一段话」改为「1 句理解 + Markdown 列表提问」的结构化格式，允许换行和列表，同时明确禁止重复之前问过的问题
- **Bug**: 快速生成方案按钮在第 2、3 轮仍然出现
- **Fix**: 修复了后端 Prompt 的轮数计算错误（`assistantCount - 1` 导致后续轮次仍被当成第 1 轮）和前端兜底过滤逻辑
- **Bug**: 右侧 AssetCanvas 只读且扫描 chat messages，无法编辑
- **Fix**: 彻底重写成资产驱动模式，支持时间轴、Markdown 编辑、状态流转（draft → confirmed → deprecated）和版本克隆
- **Bug**: 单 Agent 架构所有逻辑耦合在 API route 中
- **Fix**: 引入 AgentRouter，按 agent/intent 分发到独立 Agent，保留向后兼容的 API 契约

### Unresolved Issues

1. 浏览器端实测：验证 AgentRouter 对话流是否正常，AssetCanvas 时间轴和编辑器是否可用
2. 验证方案生成后是否自动出现在右侧时间轴且可编辑
3. 验证「确认此版」后资产状态是否变为 confirmed 并持久化
4. 后续可继续扩展：QuestionnaireAgent、InterviewAgent、AnalysisAgent、ReportAgent

### Next Steps

1. 用户在浏览器打开 `http://localhost:3000`，建议先清除 localStorage 旧数据（或新建项目）以避免旧数据结构兼容问题
2. 输入需求完成 kickoff 对话，验证 AI 回复的结构化列表格式
3. 继续对话直到生成方案，验证右侧时间轴出现「调研方案」draft 资产
4. 点击资产进入编辑器，修改内容后点击「确认此版」，刷新页面验证持久化
5. 继续对话验证 confirmed asset 是否被注入到后续 prompt 中

---

## Session: 2026-04-16 01:45

### Completed

- 彻底重写 `lib/prompts.ts`：取消死板的「一段话」限制，改为要求 AI 用结构化 Markdown 列表回复，允许分段和换行，更接近自然的人类研究员对话格式
- 修复 `buildKickoffPrompt` 的轮数计算 bug：`currentRound` 从 `assistantCount - 1` 改为 `assistantCount`，解决后续轮次仍被误判为第 1 轮的问题
- 更新 `components/chat-panel.tsx`：在 `extractSmartActions` 中增加前端兜底逻辑，当项目中已存在 assistant 消息时，强制过滤掉「快速生成方案」按钮
- 清理 `.next` 缓存、重新 `npm run build` 编译通过，并确认 dev 服务器运行在 `http://localhost:3000`

### Files Changed

- `lib/prompts.ts`
- `components/chat-panel.tsx`
- `PROGRESS.md`

### Issues Found & Fixed

- **Bug**: AI 连续几轮返回高度类似的大段文字，用户体验差
- **Fix**: Prompt 从「强制一段话」改为「1 句理解 + Markdown 列表提问」的结构化格式，允许换行和列表，同时明确禁止重复之前问过的问题
- **Bug**: 快速生成方案按钮在第 2、3 轮仍然出现
- **Fix**: 同时修复了后端 Prompt 的轮数计算错误（`assistantCount - 1` 导致后续轮次仍被当成第 1 轮）和前端兜底过滤逻辑
- **Bug**: 右侧 AssetCanvas 可能误展示澄清对话
- **Fix**: 已在前一轮改为严格 Markdown 标题匹配 `## 调研方案` / `# 调研方案`

### Unresolved Issues

1. 浏览器端实测：验证 AI 回复是否呈现结构化列表（如第二张截图的格式），且不再重复啰嗦
2. 验证快速生成方案按钮是否只在第 1 轮出现
3. 右侧 AssetCanvas 目前只读，P1 阶段升级为可编辑时间轴
4. 当前仍为单 Agent，P1 阶段按 PRD/ARCHITECTURE 演进为多 Agent

### Next Steps

1. 用户在浏览器打开 `http://localhost:3000` 发起新对话，验证 AI 第 1 轮回复的结构化列表格式
2. 继续对话 2-3 轮，确认内容不重复，且「快速生成方案」按钮不再出现
3. 多轮对齐后验证方案生成及右侧展示

---

## Session: 2026-04-16 01:10

---

## Session: 2026-04-16 00:20

### Completed
- 彻底改造 AI 交互逻辑：从"自动填鸭机"改为"先理解、再确认、后出方案"的对话模式
- 重写 `lib/prompts.ts`：新增"交互铁律"，强制 AI 在信息不充分时先提出澄清问题，禁止直接输出完整方案
- 重写 `buildKickoffPrompt`：要求 AI 用"一段话"自然表达理解+问题，避免两段相似回复
- 更新 `stores/project-store.ts`：支持传入 `firstUserMessage`，用户从首页输入后直接跳过 onboarding 进入分析
- 更新 `components/chat-panel.tsx`：
  - 自动检测最后一条用户消息并触发 AI 回复
  - 支持从 AI 回复中提取 `SUGGESTIONS: 建议1 | 建议2 | 建议3` 并渲染为快捷按钮
  - 隐藏 SUGGESTIONS 原文，只显示在按钮中
  - 输入框 placeholder 改为"你还有其他的想法可以在这里告诉我"，高度加大
  - 消息气泡增加 `whitespace-pre-wrap`，确保换行正确显示
- 更新 `app/page.tsx`：创建项目时把用户输入作为第一条消息传入
- 将多 Agent 协作架构方案和产品路线图写入 `PRD.md`（第 9、10 章）
- 将多 Agent 技术实现方案和 Asset Canvas 可编辑时间轴方案写入 `ARCHITECTURE.md`（第 8、9 章）
- `npm run build` 通过，无编译错误

### Files Changed
- `lib/prompts.ts`
- `stores/project-store.ts`
- `components/chat-panel.tsx`
- `app/page.tsx`
- `PRD.md`
- `ARCHITECTURE.md`
- `PROGRESS.md`

### Issues Found & Fixed
- **Bug**: AI 开场白时机不对，用户已输入问题后仍做自我介绍
- **Fix**: 首页创建项目时把用户输入作为 `firstUserMessage` 传入，直接触发分析
- **Bug**: AI 回复拆成两段相似的话（"我理解的现状" + "我想确认"）
- **Fix**: Prompt 强制要求"用一段话自然表达"，禁止拆成两个独立大段
- **Bug**: Suggestions 显示在正文里，交互生硬
- **Fix**: 前端自动提取 `SUGGESTIONS: ...` 并渲染为快捷按钮，原文从正文中移除

### Unresolved Issues
1. 浏览器端完整对话体验仍需实测（首页输入 → AI 理解追问 → Suggestions 点击 → 多轮对齐 → 方案生成）
2. 右侧 AssetCanvas 目前只读，P1 阶段需要升级为可编辑时间轴
3. 当前仍为单 Agent，P1 阶段按 PRD/ARCHITECTURE 中的方案演进为多 Agent

### Next Steps
1. 用户在浏览器中打开 `http://localhost:3000` 测试首页输入后的完整对话流
2. 验证 AI 是否用"一段话"自然回复，而不是两段相似内容
3. 验证 Suggestion 按钮是否正常出现且点击后可直接发送
4. 对齐需求后验证方案生成和右侧展示

---

## Session: 2026-04-15 23:30

### Completed
- 启动开发服务器并验证 `http://localhost:3000` 可访问
- `npm run build` 通过，无编译错误
- 验证 `/api/chat` SSE 流式输出正常，Moonshot API 调用成功
- 验证 Plan intent 能生成完整调研方案（含背景、问题、方法、人群、样本量、时间线、产出）
- 验证 Kickoff intent 在达到轮数上限（medium 6轮）时能自动触发生成方案
- 发现并修复关键 Bug：AI 返回 `# 调研方案` 而非 `## 调研方案`，导致 AssetCanvas 不渲染、Smart Actions 不出现、stage 不更新
- 修复文件：`components/asset-canvas.tsx`、`components/chat-panel.tsx`（2处匹配逻辑）
- 代码审查确认：项目创建、localStorage 持久化、深度选择按钮、页面路由逻辑均正常

### Files Changed
- `components/asset-canvas.tsx`
- `components/chat-panel.tsx`

### Issues Found & Fixed
- **Bug**: 方案检测硬编码匹配 `## 调研方案`，但 Moonshot 实际输出为 `# 调研方案`
- **Fix**: 将三处匹配逻辑放宽为 `includes('调研方案')`

### Unresolved Issues
1. **浏览器端完整交互仍需实测**：创建项目 -> 跳转 -> 深度选择 -> 多轮追问 -> 方案生成 -> 右侧展示
2. **Smart Actions 的复杂逻辑待优化**：`extractSmartActions` 目前用简单规则匹配，后续需要更 robust 的 intent 识别
3. **文件上传功能已延后**：按最小闭环约定，P0 阶段不做文件上传

### Next Steps
1. 用户在浏览器中打开 `http://localhost:3000`，输入项目名测试首页到项目页的跳转
2. 在项目页点击「中等深度」，验证 AI 开始主动追问
3. 回答 2-3 轮后，验证方案是否能正确渲染在右侧 AssetCanvas
4. 刷新页面验证 localStorage 持久化是否生效

---

## Session: 2026-04-15 22:00

### Completed
- 精简左侧 Sidebar：删除「我的钱包」「账户」「通知设置」「工作区设置」，仅保留「研究项目」
- 排查并修复 AI API 调用失败问题：确认 Moonshot API Key 有效性，解决 Key 混淆导致的 `Invalid Authentication` 和 `suspended due to insufficient balance` 错误
- 配置可用的 Moonshot API Key（`sk-dTcGurs6msj8Js2gnUkpRhPSujGJZ7Q1iHwxdWcG9bvFGzq1`）并验证真实 API 调用成功
- 开发服务器稳定运行在 `http://localhost:3000`
- 临时创建 `services/ai/mock-provider.ts` 供无 API 时测试（后续已切回真实 MoonshotProvider）

### Files Changed
- `components/sidebar.tsx`
- `.env.local`
- `services/ai/provider.ts`
- `services/ai/mock-provider.ts`

### Unresolved Issues
1. **AI 流式对话待完整实测**：API 已验证可用，但需用户在浏览器中完整跑通「创建项目 → 选择深度 → 多轮对话 → 生成调研方案 → 右侧 AssetCanvas 展示」的全流程
2. **Smart Actions 的复杂逻辑待优化**：`extractSmartActions` 目前用简单规则匹配，后续需要更 robust 的 intent 识别
3. **文件上传功能已延后**：按最小闭环约定，P0 阶段不做文件上传

### Next Steps
1. 明天继续实测首页视觉、创建项目、跳转项目页
2. 验证 AI 深度选择按钮和流式回复是否正常
3. 验证调研方案生成后是否正确展示在右侧 AssetCanvas
4. 修复实测中发现的 UI 或逻辑问题

### Decisions
- 使用 `sk-dTcGurs6msj8Js2gnUkpRhPSujGJZ7Q1iHwxdWcG9bvFGzq1` 作为当前开发环境的 Moonshot API Key
- 无后端数据库，先用 localStorage 持久化

---

## Session: 2026-04-15 03:20

### Completed
- 完善 PRD.md：新增「项目规划表」和「测试方案」章节
- 创建 progress-tracker skill（`.claude/skills/progress-tracker/SKILL.md`）
- 初始化 PROGRESS.md
- 确认最小闭环范围：首页 → 立项对话 → AI 生成方案 → 右侧展示
- 完成 Next.js 14 项目初始化 + shadcn/ui 安装
- 完成 Linear 暗色设计系统落地（globals.css + tailwind.config.ts）
- 完成核心数据结构定义（`types/index.ts`）
- 完成 Zustand 状态管理（`project-store.ts`、`chat-store.ts`）
- 完成 AI Provider 抽象层 + Moonshot (Kimi) 实现
- 完成 `/api/chat` SSE 流式 API
- 完成 Prompt 模板（`lib/prompts.ts`）
- 完成核心组件：Sidebar、ChatPanel、AssetCanvas、ProjectCard
- 完成页面：首页 Dashboard（`page.tsx`）、项目工作台（`projects/[id]/page.tsx`）、根布局（`layout.tsx`）
- `npm run build` 通过，无编译错误
- `npm run dev` 成功启动在 `http://localhost:3000`

### Files Changed
- `app/globals.css`
- `tailwind.config.ts`
- `types/index.ts`
- `stores/project-store.ts`
- `stores/chat-store.ts`
- `services/ai/provider.ts`
- `services/ai/moonshot-provider.ts`
- `lib/prompts.ts`
- `app/api/chat/route.ts`
- `components/sidebar.tsx`
- `components/chat-panel.tsx`
- `components/asset-canvas.tsx`
- `components/project-card.tsx`
- `app/layout.tsx`
- `app/page.tsx`
- `app/projects/[id]/page.tsx`
- `.env.local`
- `PRD.md`
- `PROGRESS.md`

### Unresolved Issues
1. **AI 流式解析待实测**：当前 SSE 解析逻辑基于 OpenAI 标准格式，但 Moonshot API 的实际 chunk 格式需要真实调用验证
2. **Smart Actions 的复杂逻辑待优化**：`extractSmartActions` 目前用简单规则匹配，后续需要更 robust 的 intent 识别
3. **文件上传功能已延后**：按最小闭环约定，P0 阶段不做文件上传

### Next Steps
1. 用户本地访问 `http://localhost:3000` 验证首页视觉和交互
2. 输入测试项目名，验证是否能跳转项目页并看到 AI 问候
3. 验证 AI 深度选择按钮是否正常工作
4. 验证 AI 是否能生成调研方案并展示在右侧
5. 修复实测中发现的问题

### Decisions
- 项目名不允许重复，系统自动加后缀 `(2)`、`(3)` 等
- 中等深度追问上限 6 轮，非常深度上限 12 轮
- 当前仅支持文本对话，文件上传延后到 P1
- 无后端数据库，先用 localStorage 持久化
