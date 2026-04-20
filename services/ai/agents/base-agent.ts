import type { ChatMessage, ProjectContext } from '@/types';

export interface AgentRequest {
  messages: ChatMessage[];
  projectId?: string;
  agent: string;
  intent: string;
  depth?: 'medium' | 'deep';
  projectContext?: ProjectContext;
}

export interface AgentParams extends AgentRequest {
  maxContextChars?: number;
  maxMessageCount?: number;
}

export abstract class BaseAgent {
  abstract name: string;

  /** 上下文字符上限（中文约 4 chars/token，8000 chars ≈ 2000 tokens） */
  protected readonly DEFAULT_MAX_CONTEXT_CHARS = 8000;

  /** 消息数量上限，超过则触发 Session 重置 */
  protected readonly DEFAULT_MAX_MESSAGE_COUNT = 20;

  abstract buildMessages(request: AgentRequest): ChatMessage[];

  /**
   * 在 buildMessages 之前调用，用于压缩或重置上下文。
   * 子类可以覆盖此方法以实现自定义策略。
   */
  preprocessMessages(params: AgentParams): ChatMessage[] {
    const maxChars = params.maxContextChars ?? this.DEFAULT_MAX_CONTEXT_CHARS;
    const maxCount = params.maxMessageCount ?? this.DEFAULT_MAX_MESSAGE_COUNT;
    let messages = params.messages;

    // 1. 消息数量超限：保留系统消息 + 最近 6 轮 + 早期摘要
    if (messages.length > maxCount) {
      messages = this.compressByCount(messages, maxCount);
    }

    // 2. 上下文字符超限：对早期对话做摘要
    const totalChars = messages.reduce((sum, m) => sum + m.content.length, 0);
    if (totalChars > maxChars) {
      messages = this.compressByChars(messages, maxChars);
    }

    return messages;
  }

  /** 按消息数量压缩：保留系统和最近 N 条，中间做摘要 */
  protected compressByCount(messages: ChatMessage[], keep: number): ChatMessage[] {
    const systemMsgs = messages.filter((m) => m.role === 'system');
    const nonSystem = messages.filter((m) => m.role !== 'system');

    if (nonSystem.length <= keep) return messages;

    const recent = nonSystem.slice(-keep);
    const older = nonSystem.slice(0, -keep);

    const summaryMsg: ChatMessage = {
      id: 'context-summary',
      role: 'system',
      content: `【上下文摘要】此前对话已确认的信息：${this.summarizeMessages(older)}`,
      timestamp: Date.now(),
    };

    return [...systemMsgs, summaryMsg, ...recent];
  }

  /** 按字符数压缩：对非系统消息的早期内容做截断/摘要 */
  protected compressByChars(messages: ChatMessage[], maxChars: number): ChatMessage[] {
    const systemMsgs = messages.filter((m) => m.role === 'system');
    const nonSystem = messages.filter((m) => m.role !== 'system');

    // 优先保留最近的消息
    let charsUsed = systemMsgs.reduce((sum, m) => sum + m.content.length, 0);
    const kept: ChatMessage[] = [];

    for (let i = nonSystem.length - 1; i >= 0; i--) {
      const msg = nonSystem[i];
      if (charsUsed + msg.content.length <= maxChars) {
        kept.unshift(msg);
        charsUsed += msg.content.length;
      } else {
        // 剩余空间不足，对这条消息做截断
        const remaining = maxChars - charsUsed;
        if (remaining > 100) {
          kept.unshift({
            ...msg,
            content: msg.content.slice(0, remaining) + '\n\n...[内容过长，已截断]',
          });
        }
        break;
      }
    }

    return [...systemMsgs, ...kept];
  }

  /** 简单摘要：提取消息中的关键句（可扩展为调用 LLM 摘要） */
  protected summarizeMessages(messages: ChatMessage[]): string {
    const userMsgs = messages
      .filter((m) => m.role === 'user')
      .map((m) => m.content.slice(0, 80))
      .join('；');
    return userMsgs || '无关键信息';
  }
}
