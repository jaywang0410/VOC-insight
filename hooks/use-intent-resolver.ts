'use client';

import { useCallback } from 'react';
import { useProjectStore } from '@/stores/project-store';
import type { Attachment } from '@/types';

export function useIntentResolver(projectId: string) {
  const project = useProjectStore((s) => s.getProjectById(projectId));

  return useCallback(
    (content: string, explicitIntent?: string, attachments?: Attachment[]) => {
      if (attachments && attachments.length > 0) return 'file_analysis';
      if (explicitIntent) return explicitIntent;

      const textLower = content.toLowerCase();
      if (textLower.includes('问卷')) return 'questionnaire';
      if (textLower.includes('访谈') || textLower.includes('提纲')) return 'interview';
      if (textLower.includes('分析') || textLower.includes('洞察')) return 'analysis';
      if (textLower.includes('报告')) return 'report';
      if (textLower.includes('方案')) return 'plan';
      if (project?.stage === 'kickoff') return 'kickoff';
      return 'general';
    },
    [project?.stage]
  );
}
