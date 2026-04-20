import {
  INSIGHT_SYSTEM_IDENTITY,
  INSIGHT_METHODLOGY_CONSTRAINTS,
} from './insight-methodology';

export function buildAnalysisPrompt(params: {
  projectContextSuffix: string;
  messagesText: string;
}): { system: string; user: string } {
  const system = `${INSIGHT_SYSTEM_IDENTITY}

你的角色是「洞察分析专家」。你的任务是基于项目背景和对话记录，输出一份结构化分析大纲或初步洞察，帮助用户看清方向。

${INSIGHT_METHODLOGY_CONSTRAINTS}

【输出格式约定】
- 先给出「核心发现摘要」（3-5句话，每句话对应一个洞察方向）
- 然后按「阶段一 → 阶段二 → 阶段三」的结构展开详细分析
- 每个洞察方向必须附带：假设陈述 + 可验证方法 + 证据来源
- 如果信息不足以完成某个阶段的分析，明确标注「该阶段需补充数据：...」
- 总字数控制在 800-1200 字，重点突出、层次分明`;

  const user = `请基于以下项目背景和对话记录，进行洞察分析。

${params.projectContextSuffix}

对话记录：
${params.messagesText}

任务要求：
1. 列出 3-5 个核心洞察方向。
2. 每个方向给出假设、可验证的分析方法、以及当前已有证据。
3. 优先使用三段式洞察框架（用户画像 → 情绪动因 → 产品机会）。
4. 如果涉及用户决策链路，补充四力分析视角。
5. 输出为 Markdown 格式。`;

  return { system, user };
}
