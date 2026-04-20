'use client';

import { useEffect, useRef } from 'react';
import { useProjectStore } from '@/stores/project-store';
import { useChatStore } from '@/stores/chat-store';

export function useAutoRespond(
  projectId: string,
  onRespond: (messages: import('@/types').ChatMessage[], intent: string) => void
) {
  const isStreaming = useChatStore((s) => s.isStreaming);
  const autoRespondedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const project = useProjectStore.getState().getProjectById(projectId);
    if (!project || isStreaming) return;

    const lastMsg = project.messages[project.messages.length - 1];
    if (lastMsg?.role === 'user' && !autoRespondedRef.current.has(lastMsg.id)) {
      autoRespondedRef.current.add(lastMsg.id);
      const hasAttachments = (lastMsg.attachments?.length || 0) > 0;

      if (lastMsg.intent) {
        onRespond(project.messages, lastMsg.intent);
      } else if (project.stage === 'kickoff' || hasAttachments) {
        onRespond(project.messages, hasAttachments ? 'file_analysis' : 'kickoff');
      }
    }
  }, [projectId, isStreaming, onRespond]);

  return { markResponded: (msgId: string) => autoRespondedRef.current.add(msgId) };
}
