import type { AIProvider } from '@/services/ai/provider';
import type { BaseAgent, AgentRequest } from './base-agent';

export class AgentRouter {
  private agents = new Map<string, BaseAgent>();
  private provider: AIProvider;

  constructor(provider: AIProvider) {
    this.provider = provider;
  }

  register(agent: BaseAgent) {
    this.agents.set(agent.name, agent);
  }

  resolve(request: AgentRequest): BaseAgent {
    // If an explicit agent is requested and registered, use it directly
    // This allows forcing a specific agent even when attachments are present
    if (request.agent && this.agents.has(request.agent)) {
      return this.agents.get(request.agent)!;
    }

    // Auto-detect file analysis from attachments
    const lastUser = request.messages.filter((m) => m.role === 'user').pop();
    if (lastUser?.attachments && lastUser.attachments.length > 0) {
      return this.agents.get('file_analysis') || this.agents.get('intention')!;
    }

    // Fallback based on intent for backward compatibility
    if (request.intent === 'kickoff') {
      return this.agents.get('kickoff') || this.agents.get('intention')!;
    }
    if (request.intent === 'plan' || request.intent === 'quick_plan') {
      return this.agents.get('plan') || this.agents.get('intention')!;
    }
    return this.agents.get('intention')!;
  }

  async route(request: AgentRequest): Promise<ReadableStream> {
    const agent = this.resolve(request);
    const compressedMessages = agent.preprocessMessages(request);
    const messages = agent.buildMessages({ ...request, messages: compressedMessages });
    return this.provider.sendChatStream({ messages });
  }
}
