# InsightAI — AI 用户调研平台

## 一句话描述
面向消费品用研团队和创业产品经理的 AI 驱动调研工作台，将传统数周的调研流程压缩至数小时，覆盖从立项、方案设计、问卷生成、数据分析到报告输出的完整链路。

---

## 项目背景
传统用户调研存在周期长（2-4 周）、成本高（外包 agency 贵）、门槛高（非专业背景难以设计问卷和分析数据）、工具分散（方案/问卷/数据/报告散落在不同文档中）等痛点。InsightAI 的定位是"7×24 在线的首席用户研究员助理"，通过 AI 能力让非专业人员也能快速产出专业级调研方案。

---

## 我的工作内容

### 1. 产品架构设计
- 独立设计系统整体架构，输出 PRD（产品需求文档）和 ARCHITECTURE（技术架构文档）
- 定义核心数据模型：Project（项目）、Asset（资产）、ChatMessage（对话消息）
- 设计"资产驱动"的非线性工作流：项目以资产时间线组织，支持从任意节点切入

### 2. 全栈开发
- **前端**：Next.js 14 + React + TypeScript + Tailwind CSS + shadcn/ui，实现 Linear 暗色风格设计系统
- **状态管理**：Zustand + localStorage/IndexedDB 持久化
- **AI 服务层**：AI Provider 抽象接口 + Moonshot (Kimi) 实现，SSE 流式输出
- **API 路由**：`/api/chat` 流式聊天接口、`/api/analyze-file` 文件解析接口

### 3. 多 Agent 协作系统
将调研流程拆解为 6 个专业 Agent，通过 AgentRouter 按意图智能分发：
- **Intention Agent**：与用户自然对话，收集并澄清研究目标
- **Kickoff Agent**：基于对齐后的需求设计调研方案
- **Questionnaire Agent**：根据方案生成问卷题目和逻辑
- **Interview Agent**：生成访谈提纲、追问提示
- **Analysis Agent**：对上传的原始数据给出分析框架和洞察
- **Report Agent**：整合所有资产，输出最终洞察报告

### 4. Prompt 工程
- 设计 AI 主动追问机制：信息不充分时主动澄清，禁止直接输出低质量方案
- 设计轮次控制策略：中等深度最多 6 轮追问，非常深度最多 12 轮
- 设计结构化输出规范：从"强制一段话"优化为"1 句理解 + Markdown 列表提问"，提升对话体验
- 设计 Smart Actions：每条 AI 回复下方附带上下文感知的快捷操作按钮

### 5. 资产版本管理
- 设计 Asset 状态流转：draft（草稿）→ confirmed（已确认）→ deprecated（已废弃）
- 支持版本链：用户点击"基于此版再改"时自动克隆并生成新版本
- 右侧 AssetCanvas 支持 Markdown 编辑和状态确认

### 6. 文件智能分析
- 支持 7 种文件格式：txt / md / csv / json / docx / xlsx / pdf
- 服务端文件解析：mammoth（docx）、xlsx（xlsx）、pdf-parse（pdf）
- 文件上传后 AI 自动识别内容类型，给出"识别结果 + 分析大纲"，确认后深入分析

---

## AI 工具（Claude Code）的辅助作用

在开发过程中，我使用 Claude Code 作为联合开发工具，主要在以下环节提效：

| 环节 | 具体应用 |
|------|---------|
| **架构设计** | 通过自然语言描述需求，AI 辅助生成代码骨架（AI Provider 抽象层、SSE 流式 API、Zustand Store） |
| **复杂 Bug 诊断** | AI 分析跨文件调用链路，定位并修复了 pdf-parse 在 Next.js 服务端打包崩溃、AI 轮数计算错误等关键问题 |
| **Prompt 迭代** | 根据实测反馈，AI 辅助重写 Prompt 模板，优化 AI 回复结构和追问逻辑 |
| **状态管理升级** | AI 辅助设计数据迁移（migrate）策略，在新增 Asset 字段时自动兼容旧数据 |
| **代码生成** | 描述组件需求后 AI 生成基础代码，我在此基础上进行 Review、调试和业务逻辑调整 |

**核心原则**：产品架构、Agent 设计、Prompt 策略、业务逻辑决策由我主导；AI 作为高级代码生成和诊断工具，将我从重复性编码中解放出来。

---

## 项目成果

- **独立完成 30+ 核心源代码文件**，覆盖前端页面、API 路由、AI 服务、状态管理、文件解析
- **实现 6 个专业 AI Agent**，覆盖调研全流程，支持端到端闭环（需求输入 → 方案生成 → 问卷/访谈 → 数据分析 → 洞察报告）
- **设计系统完整落地**：Linear 暗色风格，支持响应式布局和统一交互规范
- **支持文件智能分析**：7 种格式自动识别和解析，历史数据可直接导入产生洞察
- **项目可完整运行**：`npm run build` 编译通过，dev 服务器稳定运行，具备实际演示能力
- **产出完整文档**：PRD（产品需求文档）、ARCHITECTURE（系统架构文档）、PROGRESS（开发进度记录）

---

## 技术栈

- **前端框架**：Next.js 14 (App Router) + React + TypeScript
- **样式方案**：Tailwind CSS + shadcn/ui
- **状态管理**：Zustand + localStorage/IndexedDB 持久化
- **AI 模型**：Moonshot AI (Kimi)，SSE 流式输出
- **文件解析**：mammoth / xlsx / pdf-parse
- **图标/字体**：Lucide React / Inter / Geist

---

## 项目亮点

1. **多 Agent 协作架构**：不是简单的单聊天机器人，而是 6 个专业 Agent 分工协作，每个有独立的 Prompt、上下文和职责边界
2. **资产驱动工作流**：项目以"资产时间线"而非线性步骤组织，支持版本管理和任意节点切入
3. **AI 主动追问机制**：信息不充分时 AI 主动澄清，而非直接输出低质量方案，保证产出专业度
4. **全本地持久化（MVP）**：无后端数据库，开箱即用，数据全部存储在浏览器本地
