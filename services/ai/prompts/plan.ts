import type { ChatMessage } from '@/types';

export function buildPlanPrompt(history: ChatMessage[], isQuickDraft = false): string {
  return `基于以下立项对话，生成一份完整的《调研方案》。
${isQuickDraft ? '\n注意：这是用户选择的「快速生成方案」模式。请在方案开头加一段说明：「这是基于初步理解的快速草案，为了调研准确性，建议后续继续讨论细化。」然后输出完整方案。' : ''}

要求：
1. 方案结构必须包含：研究背景与目标、核心研究问题、研究方法、目标人群画像、样本量建议、执行时间线、预期产出。
2. 研究方法要具体说明是定性、定量还是混合，并给出理由。
3. 样本量建议要给出具体数字区间和依据。
4. 输出为 Markdown 格式。

对话记录：
${history.map((m) => `${m.role}: ${m.content}`).join('\n')}`;
}
