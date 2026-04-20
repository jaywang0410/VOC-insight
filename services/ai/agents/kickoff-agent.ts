import { BaseAgent, type AgentRequest } from './base-agent';
import type { ChatMessage } from '@/types';
import { buildKickoffPrompt } from '@/services/ai/prompts';
import { formatProjectContextForPrompt } from '@/services/ai/context/project-context';

export class KickoffAgent extends BaseAgent {
  name = 'kickoff';

  buildMessages(request: AgentRequest): ChatMessage[] {
    const messages = request.messages;
    const lastUser = messages.filter((m) => m.role === 'user').pop();
    const userInput = lastUser?.content || '';
    const depth = request.depth;
    const maxRounds = depth === 'deep' ? 12 : 6;
    const assistantCount = messages.filter((m) => m.role === 'assistant').length;
    const currentRound = assistantCount;

    const projectContextSuffix = request.projectContext
      ? formatProjectContextForPrompt(request.projectContext)
      : '';

    const promptContent = buildKickoffPrompt({
      userInput,
      depth,
      currentRound,
      maxRounds,
      messages,
      projectContextSuffix,
    });

    const systemMsg: ChatMessage = {
      id: 'system',
      role: 'system',
      content: '你是一位资深的用户研究专家，也是用户的 AI 访谈助手。你的回复必须自然、有逻辑、像真人一样交流，避免机械格式和过度简短的表达。',
      timestamp: Date.now(),
    };

    const userMessages = [
      ...messages.slice(0, -1),
      { ...lastUser!, content: promptContent } as ChatMessage,
    ];

    return [systemMsg, ...userMessages];
  }
}
