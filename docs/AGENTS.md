# InsightAI Agent 索引

本文档是 InsightAI 多 Agent 系统的索引地图，记录每个 Agent 的职责、输入、输出和触发条件。

---

## Agent 目录

| Agent | 触发条件 | 输入 | 输出 | 下游 Agent |
|-------|---------|------|------|-----------|
| `intention` | 项目创建后首条消息，或无法识别意图时 | 用户原始输入 | 结构化需求摘要 + 澄清问题 | `kickoff` |
| `kickoff` | 深度选择后，或 intention 完成且用户确认 | 需求摘要 + 对话历史 + 深度设定 | 调研方案 Markdown（或继续追问） | `plan`（直达）/ `questionnaire` / `interview` |
| `plan` | intent=`plan` 或 `quick_plan` | 全部对话记录 + ProjectContext | 完整调研方案 Markdown | `questionnaire` / `interview` |
| `questionnaire` | intent=`questionnaire` 或用户说「问卷」 | 已确认的方案 + ProjectContext | 结构化问卷 Markdown | `analysis`（数据收集后） |
| `interview` | intent=`interview` 或用户说「访谈」 | 已确认的方案 + ProjectContext | 访谈提纲 Markdown | `analysis`（数据收集后） |
| `file_analysis` | 消息含 attachments | 文件内容 + 用户目标 | 识别结果 + 分析大纲 | `analysis` |
| `analysis` | intent=`analysis` 或用户说「分析」 | 原始数据/大纲 + ProjectContext | 分析框架 + 洞察卡片 | `report` |
| `report` | intent=`report` 或用户说「报告」 | 方案 + 数据 + 分析 + ProjectContext | 研究报告 Markdown | — |

---

## Agent 详细说明

### IntentionAgent
- **职责**：与用户自然对话，收集并澄清研究目标、人群、场景、交付物
- **关键约束**：禁止直接输出完整方案；必须先澄清四个维度（目标、人群、问题、交付物）
- **上下文长度**：全量 messages，无压缩

### KickoffAgent
- **职责**：基于对齐后的需求，设计调研方案或继续追问
- **关键约束**：轮数上限（medium=6, deep=12）；超限时强制生成方案
- **上下文管理**：内部计算 currentRound，拼接对话记录作为 prompt

### PlanAgent
- **职责**：生成完整的《调研方案》Markdown
- **关键约束**：必须包含 7 个章节（背景、问题、方法、人群、样本量、时间线、产出）
- **模式**：正常模式 / `quick_plan` 快速草案模式

### QuestionnaireAgent
- **职责**：将调研方案转化为结构化问卷
- **关键约束**：10-20 题，需注明题型和选项

### InterviewAgent
- **职责**：设计深度访谈提纲
- **关键约束**：包含暖场、核心问题（按维度分组）、追问提示

### FileAnalysisAgent
- **职责**：解读用户上传的文件，给出分析大纲
- **支持格式**：.txt, .md, .csv, .json, .docx, .xlsx, .pdf
- **关键约束**：先给大纲让用户确认，不做一次性完整分析

### AnalysisAgent
- **职责**：基于数据/大纲输出分析框架和洞察
- **关键约束**：列出 3-5 个核心洞察方向，每个给出假设和验证方法

### ReportAgent
- **职责**：整合所有资产，输出最终洞察报告
- **关键约束**：包含执行摘要、背景、方法、发现、结论与建议

---

## 跨 Agent 共享上下文

所有 Agent 通过 `ProjectContext` 共享以下信息：
- `summary.goal`：研究目标
- `summary.targetAudience`：目标人群
- `summary.coreQuestions`：核心研究问题
- `summary.deliverables`：交付物形式
- `confirmedAssets`：已确认的资产列表（含内容摘要）
- `currentAgent`：当前激活的 Agent

`formatProjectContextForPrompt` 负责将 ProjectContext 格式化为 Prompt 后缀。

---

## 人机确认点

每个 Agent 生成产出后，前端将其保存为 `Asset`（status=`draft`）。
用户确认后，status 变为 `confirmed`，并解锁下游 Agent 调用权限：

```
intention → kickoff → plan ─┬→ questionnaire ─┐
                             ├→ interview ─────┤
                             └→ analysis ←─────┘
                                               ↓
                                            report
```

---

## 变更记录

| 日期 | 变更 |
|------|------|
| 2026-04-18 | 创建本文档，梳理 8 个 Agent 的职责和链路 |
