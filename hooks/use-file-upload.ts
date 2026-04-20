'use client';

import { useState, useCallback } from 'react';
import { useProjectStore } from '@/stores/project-store';
import { extractFileContent } from '@/lib/upload/file-upload';
import { generateId } from '@/lib/id';
import type { ChatMessage, Attachment } from '@/types';

export function useFileUpload(projectId: string) {
  const [uploading, setUploading] = useState(false);
  const updateProject = useProjectStore((s) => s.updateProject);

  const handleFileSelect = useCallback(
    async (file: File, onComplete?: (messages: ChatMessage[]) => void) => {
      setUploading(true);
      try {
        const attachment: Attachment = await extractFileContent(file);
        const userMsg: ChatMessage = {
          id: generateId(),
          role: 'user',
          content: `我上传了一个文件：${file.name}`,
          timestamp: Date.now(),
          attachments: [attachment],
        };

        updateProject(projectId, (p) => ({
          ...p,
          messages: [...p.messages, userMsg],
        }));

        const project = useProjectStore.getState().getProjectById(projectId);
        // messages already include userMsg after updateProject
        onComplete?.(project?.messages || []);
      } catch (err: any) {
        const errorMsg: ChatMessage = {
          id: generateId(),
          role: 'assistant',
          content: `文件上传失败：${err.message}`,
          timestamp: Date.now(),
        };
        updateProject(projectId, (p) => ({
          ...p,
          messages: [...p.messages, errorMsg],
        }));
      } finally {
        setUploading(false);
      }
    },
    [projectId, updateProject]
  );

  return { uploading, handleFileSelect };
}
