# 系统骨架设计

## 1. 模块拆分

| 模块 | 说明 |
|------|------|
| `ui` | 页面、组件、布局、设计系统 Token |
| `state` | 全局状态（Zustand），项目/会话/用户偏好 |
| `ai` | AI 服务封装，Provider 抽象，Prompt 模板，流式处理 |
| `asset` | 项目资产 CRUD，本地持久化（IndexedDB） |
| `file` | 文件上传、读取、类型识别 |
| `api` | Next.js API Routes（仅 AI 聊天路由） |

---

## 2. 目录结构

```
d:/user/insight/
├── app/
│   ├── api/chat/route.ts          # AI 流式聊天 API
│   ├── layout.tsx                 # 根布局（Sidebar + 主内容）
│   ├── page.tsx                   # 首页 Dashboard
│   ├── globals.css                # Linear 设计系统 CSS
│   └── projects/
│       └── [id]/
│           └── page.tsx           # 项目工作台
├── components/
│   ├── ui/                        # shadcn 基础组件
│   ├── sidebar.tsx                # 左侧导航
│   ├── chat-panel.tsx             # AI 对话面板
│   ├── project-card.tsx           # 项目卡片
│   ├── template-grid.tsx          # 模板选择网格
│   ├── asset-canvas.tsx           # 右侧内容画布
│   └── smart-actions.tsx          # AI 快捷按钮组
├── lib/
│   ├── utils.ts                   # cn 等工具
│   ├── prompts.ts                 # AI Prompt 模板
│   └── constants.ts               # 模板定义、状态枚举
├── stores/
│   ├── project-store.ts           # 项目状态
│   └── chat-store.ts              # 当前会话消息
├── services/
│   ├── ai/
│   │   ├── provider.ts            # AIProvider 接口
│   │   └── moonshot-provider.ts   # Kimi 实现
│   └── db/
│       └── local-db.ts            # IndexedDB 封装
├── types/
│   └── index.ts                   # 核心 TS 类型
├── public/
├── tailwind.config.ts
├── next.config.js
└── .env.local
```

---

## 3. 各模块职责

### `app/`
- `layout.tsx`：挂载 `Sidebar`，设置页面背景 `#08090a`
- `page.tsx`：渲染 Dashboard（AI 入口 + 项目列表）
- `projects/[id]/page.tsx`：渲染项目工作台（ChatPanel + AssetCanvas）
- `api/chat/route.ts`：接收 `{ messages, model, projectId }`，调用 AI Provider，返回 SSE 流

### `components/`
- `sidebar.tsx`：固定 240px，导航菜单，用户信息
- `chat-panel.tsx`：消息列表、输入框、文件上传、SmartActions
- `asset-canvas.tsx`：根据 `currentAsset` 渲染方案/数据/报告
- `template-grid.tsx`：首页模板卡片，点击后快速创建项目
- `smart-actions.tsx`：接收 `actions[]`，渲染 pill 按钮组

### `stores/`
- `project-store.ts`：项目列表 CRUD、当前项目切换、资产操作
- `chat-store.ts`：当前对话消息队列、发送中状态、追加消息

### `services/ai/`
- `provider.ts`：定义统一接口 `sendChatStream(messages)`
- `moonshot-provider.ts`：实现 Kimi API 调用，返回 `ReadableStream`

### `services/db/`
- `local-db.ts`：封装 IndexedDB，存储项目、消息、用户设置

---

## 4. 核心接口/API

### 4.1 AI Provider 接口
```ts
interface AIProvider {
  name: string;
  sendChatStream(params: {
    messages: ChatMessage[];
    temperature?: number;
  }): Promise<ReadableStream>;
}
```

### 4.2 聊天 API
```ts
// POST /api/chat
{
  "messages": [{"role": "user", "content": "..."}],
  "projectId": "uuid",
  "intent": "kickoff" | "analyze_file" | "general"
}
// 返回 SSE 流
event: message
data: {"content": "..."}
```

### 4.3 Prompt 模板函数签名
```ts
declare function buildKickoffPrompt(
  userInput: string,
  depth: 'medium' | 'deep',
  history: ChatMessage[]
): string;

declare function buildPlanPrompt(
  qaHistory: ChatMessage[]
): string;

declare function buildFileAnalysisPrompt(
  fileName: string,
  fileContent: string,
  userGoal?: string
): string;
```

---

## 5. 关键数据结构

### 5.1 Project
```ts
interface Project {
  id: string;
  name: string;
  status: 'draft' | 'active' | 'paused' | 'completed' | 'archived';
  createdAt: number;
  updatedAt: number;
  currentAssetId?: string;
  assets: Asset[];
}
```

### 5.2 Asset
```ts
type AssetType = 'chat' | 'plan' | 'questionnaire' | 'interview_guide' | 'data' | 'analysis' | 'report' | 'note';

interface Asset {
  id: string;
  type: AssetType;
  title: string;
  content: string | object;
  createdAt: number;
  updatedAt: number;
}
```

### 5.3 ChatMessage
```ts
interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  attachments?: Attachment[];
  smartActions?: SmartAction[];
}

interface Attachment {
  name: string;
  type: string;
  content: string; // 文本提取后的内容
}

interface SmartAction {
  id: string;
  label: string;
  intent: string;
  payload?: object;
}
```

### 5.4 UserSettings
```ts
interface UserSettings {
  defaultDepth: 'medium' | 'deep';
  preferredModel: 'moonshot' | 'deepseek' | 'claude';
  reportStyle: 'formal' | 'casual';
}
```

---

## 6. 主链路结构

### 6.1 创建项目链路
```
用户输入目标（首页）
  → 生成 Project（draft）
  → 跳转 /projects/{id}
  → AI 问候 + 深度选择
  → 用户选择 / 输入回答
  → AI 追问（1~n 轮）
  → 信息充分 → AI 生成 Plan Asset
  → 右侧 AssetCanvas 展示 Plan
  → SmartActions：确认 / 修改 / 生成问卷
```

### 6.2 直接分析文件链路（非线性）
```
用户上传文件（任意页面 ChatPanel）
  → FileReader 提取文本
  → 询问用户目标（如有填写则附加）
  → 调用 AI：buildFileAnalysisPrompt
  → AI 返回「识别结果 + 分析大纲」
  → SmartActions：[确认分析] [换一个角度]
  → 用户确认 → AI 返回深入分析
  → 生成 Analysis Asset → 右侧展示
```

### 6.3 首页唤醒历史项目
```
用户输入："继续猫粮包装优化项目"
  → 前端模糊匹配项目名
  → 命中 → 跳转 /projects/{id}
  → 加载该项目最后对话上下文
  → AI 回复："欢迎回来，当前方案已确认，建议下一步生成问卷。"
```

---

## 7. 权限、隔离和边界

### 7.1 数据隔离
- **MVP 阶段无多用户**：所有数据存储在浏览器本地 IndexedDB
- **项目级隔离**：每个 Project 有独立 `id`，资产不跨项目引用
- **会话级隔离**：ChatStore 随项目切换重置，历史消息从当前项目的 `chat` Asset 恢复

### 7.2 安全边界
- API Key 仅存储在服务端 `.env.local`，不暴露给前端
- 文件上传仅读取本地文本内容，不上传到远程服务器（MVP 阶段直接通过 API 传送给 AI）
- **边界标注**：MVP 阶段没有后端文件存储，大文件（>1MB）可能触发 AI API 长度限制，需要后续做分片或摘要处理

### 7.3 功能边界（不稳定/待验证）
| 边界 | 说明 |
|------|------|
| **模型切换** | 当前硬编码 Kimi，Provider 接口已预留，但切换 UI 和配置持久化 P1 再做 |
| **文件类型** | MVP 仅支持文本类文件（.txt/.md/.docx/.xlsx/.pdf 中的文本提取）。图片/音频/视频暂不处理 |
| **多人协作** | 超出 MVP 范围，当前单用户本地使用 |
| **后端数据库** | MVP 无服务端持久化，数据仅存浏览器。换设备即丢失 |
| **样本招募** | 不接入第三方样本库，问卷导出到腾讯问卷/问卷星由用户自行分发 |
| **AI 访谈** | 不实现 AI 打电话，P2 再考虑集成语音 API |

---

## 8. 未来技术架构：多 Agent 协作系统

### 8.1 设计原则
- **Agent = 独立 Prompt + 独立上下文 + 独立职责边界**
- **路由层透明**：前端只关心 `agent` 和 `intent`，不关心底层模型差异
- **状态可恢复**：每个 Agent 的执行结果必须持久化为 `Asset`，支持中断后继续

### 8.2 目录结构演进

```
services/ai/
├── provider.ts              # AIProvider 接口（不变）
├── moonshot-provider.ts     # Kimi 实现（不变）
├── agents/
│   ├── agent-router.ts      # 根据 intent/agent 分发到对应 Agent
│   ├── intention-agent.ts   # 意图识别 Agent
│   ├── kickoff-agent.ts     # 调研立项 Agent
│   ├── questionnaire-agent.ts
│   ├── interview-agent.ts
│   ├── analysis-agent.ts
│   └── report-agent.ts
├── prompts/
│   ├── intention.ts
│   ├── kickoff.ts
│   ├── questionnaire.ts
│   ├── interview.ts
│   ├── analysis.ts
│   └── report.ts
└── context/
    └── project-context.ts   # 跨 Agent 共享的上下文摘要
```

### 8.3 Agent Router 设计

```ts
// POST /api/chat
{
  "messages": [...],
  "projectId": "uuid",
  "agent": "intention" | "kickoff" | "questionnaire" | ...,
  "intent": "clarify" | "generate" | "revise"
}

// AgentRouter 伪代码
function route(request) {
  const context = loadProjectContext(request.projectId);
  const agent = resolveAgent(request.agent);
  const prompt = agent.buildPrompt(request.messages, request.intent, context);
  return provider.sendChatStream({ messages: [system(prompt), ...messages] });
}
```

### 8.4 Project Context 数据结构

```ts
interface ProjectContext {
  projectId: string;
  summary: {
    goal: string;
    targetAudience: string;
    coreQuestions: string[];
    deliverables: string[];
    constraints: string;
  };
  confirmedAssets: Array<{
    type: AssetType;
    assetId: string;
    version: number;
  }>;
  currentAgent: string;
}
```

### 8.5 人机确认点的技术实现
- 每个 Agent 生成产出后，前端将其保存为 `Asset`（状态为 `draft`）。
- 用户确认后，前端调用 `PATCH /api/projects/{id}/assets/{assetId}` 将状态改为 `confirmed`。
- `confirmed` 事件会更新 `ProjectContext`，并解锁下一个 Agent 的调用权限。

---

## 9. 未来交互技术方案：资产时间轴与可编辑画布

### 9.1 核心组件拆分

```
components/
├── asset-canvas.tsx           # 容器：左侧 Timeline + 右侧 Canvas
├── asset-timeline.tsx         # 纵向时间轴节点列表
├── asset-editors/
│   ├── plan-editor.tsx        # Markdown 方案编辑器
│   ├── questionnaire-editor.tsx
│   ├── analysis-editor.tsx
│   └── report-editor.tsx
└── version-history.tsx        # 版本对比与回滚
```

### 9.2 Asset 模型扩展

```ts
interface Asset {
  id: string;
  type: AssetType;
  title: string;
  content: string | object;
  status: 'draft' | 'confirmed' | 'deprecated';
  version: number;
  parentAssetId?: string;      // 上一版本 ID，支持版本链
  createdAt: number;
  updatedAt: number;
}
```

### 9.3 状态流转

1. AI 生成内容 → 前端创建 `Asset`（`draft`, `version=1`）
2. 用户在 Canvas 中编辑 → 自动保存为 `Asset` 的 `content`
3. 用户点击 [确认此版] → `status` 变为 `confirmed`
4. 用户点击 [基于此版再改] → 克隆当前 `Asset`，`version+1`，`status=draft`
5. 用户点击 [废弃] → `status` 变为 `deprecated`

### 9.4 编辑技术选型
- **Plan / Report**：基于 `react-markdown` + `contentEditable` 段落，或集成轻量编辑器如 `novel` / `tiptap`
- **Questionnaire**：自定义 React 组件（题目卡片 + DnD 排序），数据格式用 JSON Schema
- **Analysis**：表格用 `tanstack-table`，图表用 `recharts`

### 9.5 与 AI 的联动
- 用户在 Canvas 中的修改会实时同步到 `project-store`。
- 用户在 ChatPanel 中继续对话时，`buildPrompt` 会自动注入最新 `confirmed` 版本的 Asset 内容作为上下文。
- 支持指令："基于右侧最新的方案，帮我生成问卷" → AgentRouter 自动读取对应 Asset 内容。

---

## 10. 变更影响矩阵

| 变更 | 影响范围 |
|------|---------|
| 新增/删除 AssetType | 影响 `types/index.ts`、各 `asset-editor.tsx`、Prompt 模板 |
| 修改 ChatMessage 结构 | 影响 `chat-store.ts`、`chat-panel.tsx`、`api/chat/route.ts` |
| 替换 AI Provider | 仅影响 `services/ai/` 目录，UI 层无感知 |
| 切换持久化方案（IndexedDB → 后端 DB） | 仅影响 `services/db/local-db.ts`，Store 层无感知 |
| 新增首页模板 | 仅影响 `lib/constants.ts` 和 `template-grid.tsx` |
| 调整设计 Token | 影响 `tailwind.config.ts`、`globals.css`、所有组件 |
| 添加用户登录 | 需新增 `auth` 模块，影响 `layout.tsx` 和 `local-db.ts`（数据需绑定 userId） |
| 新增 Agent 或修改 Agent 路由 | 影响 `services/ai/agents/` 和 `api/chat/route.ts` |
| Asset 新增版本字段 | 影响 `types/index.ts`、`project-store.ts`、`asset-canvas.tsx` |

---

## 11. 待确认边界（编码前需拍板）

1. **项目名是否允许重复？** → 建议允许，通过 `id` 区分
2. **AI 追问轮数上限？** → 建议中等深度最多 6 轮，非常深度最多 12 轮
3. **文件大小上限？** → 建议 500KB（文本提取后），超限提示"文件较大，建议先精简"
4. **首页项目卡片排序规则？** → 建议按 `updatedAt` 倒序
5. **是否需要在项目工作台显示左侧资产树？** → 建议 Phase 1 先用顶部 Tab 切换资产，左侧只保留 ChatPanel
6. **多 Agent 过渡策略？** → P0 单 Agent 实现，P1 引入 AgentRouter 并逐步拆分 Prompt
7. **Canvas 编辑器第一优先级？** → 建议先做 Plan 的 Markdown inline 编辑，再做 Questionnaire 可视化编辑器
