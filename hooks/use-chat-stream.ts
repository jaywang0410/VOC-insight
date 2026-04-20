'use client';

import { useCallback, useRef } from 'react';
import { useChatStore } from '@/stores/chat-store';
import { useProjectStore } from '@/stores/project-store';
import { buildProjectContext } from '@/services/ai/context/project-context';
import type { ChatMessage } from '@/types';

export function useChatStream(projectId: string) {
  const { isStreaming, streamingContent, setIsStreaming, appendStreamingContent, resetStreamingContent } = useChatStore();
  const abortRef = useRef<AbortController | null>(null);

  const startStream = useCallback(async (
    messagesToSend: ChatMessage[],
    intent: string,
    agent?: string
  ): Promise<{ content: string; rawContent: string }> => {
    if (isStreaming) throw new Error('Already streaming');
    setIsStreaming(true);
    resetStreamingContent();

    abortRef.current?.abort();
    abortRef.current = new AbortController();

    try {
      const currentProject = useProjectStore.getState().getProjectById(projectId);
      const projectContext = currentProject ? buildProjectContext(currentProject) : undefined;
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: abortRef.current.signal,
        body: JSON.stringify({
          messages: messagesToSend,
          intent,
          agent,
          depth: currentProject?.depth,
          projectId,
          projectContext,
        }),
      });

      if (!res.ok) {
        const errorText = await res.text().catch(() => 'Unknown error');
        throw new Error(`API error ${res.status}: ${errorText.slice(0, 200)}`);
      }
      if (!res.body) {
        throw new Error('API returned empty response body');
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let fullContent = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');
        for (const line of lines) {
          if (line.startsWith('data:')) {
            const data = line.slice(5).trim();
            if (data === '[DONE]') continue;
            try {
              const parsed = JSON.parse(data);
              const delta = parsed.choices?.[0]?.delta?.content || '';
              fullContent += delta;
              appendStreamingContent(delta);
            } catch {
              // ignore malformed lines
            }
          }
        }
      }

      const rawContent = fullContent || streamingContent;
      const cleanedContent = rawContent.replace(/SUGGESTIONS:\s*.+/i, '').trim();

      return { content: cleanedContent, rawContent };
    } finally {
      setIsStreaming(false);
      resetStreamingContent();
      abortRef.current = null;
    }
  }, [projectId, isStreaming, streamingContent, setIsStreaming, resetStreamingContent, appendStreamingContent]);

  const abortStream = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  return { isStreaming, streamingContent, startStream, abortStream };
}
