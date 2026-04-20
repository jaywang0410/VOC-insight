import { BaseAgent, type AgentRequest } from './base-agent';
import type { ChatMessage } from '@/types';
import { formatProjectContextForPrompt } from '@/services/ai/context/project-context';

export class InterviewAgent extends BaseAgent {
  name = 'interview';

  buildMessages(request: AgentRequest): ChatMessage[] {
    const projectContextSuffix = request.projectContext
      ? formatProjectContextForPrompt(request.projectContext)
      : '';

    const promptContent = `你是一位访谈设计专家。请基于以下已确认的调研方案，设计一份访谈提纲。${projectContextSuffix}

任务要求：
1. 提纲包含：开场暖场、核心问题（按研究维度分组）、追问提示、结束语。
2. 每个问题需注明提问目的和推荐的追问方向。
3. 输出为 Markdown 格式。

对话记录：
${request.messages.map((m) => `${m.role}: ${m.content}`).join('\n')}`;

    const systemMsg: ChatMessage = {
      id: 'system',
      role: 'system',
      content: '你是一位资深的用户研究访谈专家，擅长设计深度访谈提纲。',
      timestamp: Date.now(),
    };

    return [
      systemMsg,
      ...request.messages,
      {
        id: 'interview-trigger',
        role: 'user',
        content: promptContent,
        timestamp: Date.now(),
      },
    ];
  }
}
