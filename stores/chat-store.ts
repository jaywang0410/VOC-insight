import { create } from 'zustand';
import type { ChatMessage, SmartAction } from '@/types';

interface ChatState {
  isStreaming: boolean;
  streamingContent: string;
  setIsStreaming: (val: boolean) => void;
  appendStreamingContent: (chunk: string) => void;
  resetStreamingContent: () => void;
}

export const useChatStore = create<ChatState>((set) => ({
  isStreaming: false,
  streamingContent: '',
  setIsStreaming: (val) => set({ isStreaming: val }),
  appendStreamingContent: (chunk) =>
    set((state) => ({ streamingContent: state.streamingContent + chunk })),
  resetStreamingContent: () => set({ streamingContent: '' }),
}));
