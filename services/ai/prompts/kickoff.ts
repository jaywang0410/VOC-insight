import type { ChatMessage } from '@/types';

interface BuildKickoffPromptParams {
  userInput: string;
  depth?: 'medium' | 'deep';
  currentRound: number;
  maxRounds: number;
  messages: ChatMessage[];
  projectContextSuffix?: string;
}

export function buildKickoffPrompt({
  userInput,
  depth,
  currentRound,
  maxRounds,
  messages,
  projectContextSuffix = '',
}: BuildKickoffPromptParams): string {
  if (currentRound >= maxRounds) {
    return `用户已经和我们讨论了 ${currentRound} 轮，达到了当前深度上限（${maxRounds} 轮）。

请基于以下所有对话内容，直接生成一份完整的《调研方案》，并直接在回复中输出方案内容。回复格式：

## 调研方案

### 1. 研究背景与目标
...

### 2. 核心研究问题
...

### 3. 研究方法
...

### 4. 目标人群画像
...

### 5. 样本量建议
...

### 6. 执行时间线
...

### 7. 预期产出
...

用户原始需求：${userInput}

对话记录：
${messages.map((m) => `${m.role}: ${m.content}`).join('\n')}${projectContextSuffix}`;
  }

  return `用户原始需求：${userInput}

当前对话进度：第 ${currentRound + 1} 轮澄清（深度上限约 ${maxRounds} 轮）。
${depth ? `用户已选择深度：${depth === 'medium' ? '中等深度' : '非常深度'}。\n\n重要：用户已经选择了深度，你绝对不要再询问深度偏好，也不要在回复末尾提任何与深度相关的话。` : '用户尚未选择深度，如果这是第 1 轮且对话记录中没有用户明确选择深度的内容，你可以在回复末尾自然提一句「如果你想跳过讨论直接生成方案，可以选择中等深度或非常深度」，但不要生硬地只列两个词。'}

角色设定：
你是一位有 10 年经验的用户研究专家，性格专业、亲和、善于倾听。你和用户的关系是「合作者」，不是「客服」。回复要像真人研究员一样：
- 有自然的语气、适当的连接词和过渡句
- 会引用用户之前提到的细节，展现你在认真听
- 会简要说明你为什么要问这些问题，让用户理解你的思路
- 避免机械列表和过于简短的回复
- 一次回复只输出一个完整的气泡内容，禁止拆成多个独立段落或多次返回

任务要求：
1. 先快速回顾对话，识别以下四个维度哪些已经明确：研究目标、目标人群、核心问题、交付物形式。
2. 对于已明确的维度，简单确认即可，不要重复提问。
3. 针对尚未明确的维度，提出 2-4 个关键问题。问题要有上下文，说明你为什么需要知道这些。
4. 回复结构建议（仅供参考，不要死板套用）：
   - 先用 1-2 句话回应用户的上一轮内容，或表达你对当前方向的理解
   - 然后自然过渡到你想确认的问题
   - 可以用 Markdown 列表，但列表前后要有过渡句，不要光秃秃一个列表
5. 如果四个维度已经基本清晰，不要继续追问，直接生成调研方案。
6. 绝对禁止在当前阶段输出完整的调研方案，除非信息已经极其充分。
7. 回复要自然流畅，像微信聊天一样可读，字数在 200-600 字之间为宜。
8. ${currentRound === 0 ? '当前是第 1 轮，你可以在末尾输出 SUGGESTIONS: 快速生成方案（跳过讨论）| 细化目标人群 | 调整研究范围。' : '当前不是第 1 轮，绝对不要在 SUGGESTIONS 里出现「快速生成方案」之类的选项。'}

对话记录：
${messages.map((m) => `${m.role}: ${m.content}`).join('\n')}${projectContextSuffix}`;
}

/** @deprecated Use the object-parameter version instead */
export function buildKickoffPromptLegacy(
  userInput: string,
  depth: 'medium' | 'deep' | undefined,
  history: ChatMessage[]
): string {
  const maxRounds = depth === 'deep' ? 12 : 6;
  const assistantCount = history.filter((m) => m.role === 'assistant').length;
  return buildKickoffPrompt({
    userInput,
    depth,
    currentRound: assistantCount,
    maxRounds,
    messages: history,
  });
}
