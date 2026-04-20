import type { ChatMessage } from '@/types';

export interface AIProvider {
  name: string;
  sendChatStream(params: {
    messages: ChatMessage[];
    temperature?: number;
  }): Promise<ReadableStream>;
}

export function getDefaultProvider(): AIProvider {
  const { MoonshotProvider } = require('./moonshot-provider');
  return new MoonshotProvider();
}
