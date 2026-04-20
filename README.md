# InsightAI — AI 用户洞察与问卷调研平台

<p align="center">
  <b>面向消费品用研团队和创业产品经理的 AI 驱动调研工作台</b>
</p>

<p align="center">
  将传统数周的调研流程压缩至数小时，覆盖从立项、方案设计、问卷生成、数据分析到报告输出的完整链路。
</p>

---

## 功能特性

- **AI 深度访谈** — 通过自然对话收集并澄清研究目标，信息不充分时主动追问
- **调研方案设计** — 基于对齐后的需求自动生成专业级调研方案
- **问卷智能生成** — 根据方案自动生成问卷题目、逻辑跳转与选项
- **多格式数据解析** — 支持 txt / md / csv / json / docx / xlsx / pdf 共 7 种文件格式
- **数据分析与可视化** — 内置 ECharts 图表，自动识别内容类型并输出分析框架
- **报告一键导出** — 支持导出 PPT 与 Word 格式的洞察报告
- **资产版本管理** — 资产驱动的工作流，支持草稿 → 确认 → 版本链演进
- **多 Agent 协作** — 6 个专业 Agent 按意图智能分发，覆盖调研全链路

---

## 技术栈

| 领域 | 技术 |
|---|---|
| 框架 | [Next.js](https://nextjs.org/) 14 + [React](https://react.dev/) 18 |
| 语言 | [TypeScript](https://www.typescriptlang.org/) |
| 样式 | [Tailwind CSS](https://tailwindcss.com/) + [shadcn/ui](https://ui.shadcn.com/) |
| 状态管理 | [Zustand](https://github.com/pmndrs/zustand) + localStorage / IndexedDB |
| 数据库 | [SQLite](https://www.sqlite.org/) (better-sqlite3) |
| 图表 | [ECharts](https://echarts.apache.org/) |
| AI 服务 | Moonshot (Kimi) SSE 流式输出 |
| E2E 测试 | [Playwright](https://playwright.dev/) |

---

## 快速开始

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 打开浏览器访问
open http://localhost:3000
```

---

## 项目架构

本项目采用 **多 Agent 协作 + 资产驱动** 的架构设计。

### 核心概念

- **Project（项目）** — 调研任务的基本单元
- **Asset（资产）** — 项目内的产出物，包括方案、问卷、数据、分析、报告 5 种类型
- **Agent（智能体）** — 覆盖调研全链路的 6 个专业角色

### Agent 协作流程

```
用户意图 → Intention Agent（澄清目标）
              ↓
        Kickoff Agent（设计方案）
              ↓
    Questionnaire Agent（生成问卷）
    Interview Agent（生成访谈提纲）
              ↓
    Analysis Agent（数据分析）
              ↓
      Report Agent（输出报告）
```

### 目录结构

```
app/              # Next.js App Router 路由与 API
components/       # React 组件（按功能域拆分：chat、asset-canvas、asset-editors...）
docs/             # 项目文档（PRD、架构设计、Agent 定义、质量指标）
e2e/              # Playwright 端到端测试
hooks/            # 自定义 React Hooks
lib/              # 工具函数与核心逻辑
  ├── ai/         # AI Prompt 与 Smart Actions
  ├── db/         # 数据库与持久化存储
  ├── export/     # 报告导出（PPT / Word）
  ├── upload/     # 文件解析与上传
  └── *.ts        # 通用工具（auth、db、errors、id、schemas、utils...）
services/         # 业务服务层
  ├── ai/         # AI Provider、Agent 实现、Prompt 模板
  └── db/         # IndexedDB 封装
stores/           # Zustand 全局状态
 tests/           # 测试夹具与 Mock 数据
types/            # TypeScript 类型定义
```

---

## 开发规范

```bash
# 代码检查
npm run lint

# 类型检查
npm run type-check

# 质量门禁（lint + type-check + build）
npm run quality:check

# E2E 测试
npm run e2e
```

---

## 相关文档

- [PRD.md](./PRD.md) — 产品需求文档
- [ARCHITECTURE.md](./ARCHITECTURE.md) — 技术架构设计
- [PROGRESS.md](./PROGRESS.md) — 开发进度追踪
- [docs/AGENTS.md](./docs/AGENTS.md) — Agent 角色定义

---

## License

[MIT](./LICENSE)
