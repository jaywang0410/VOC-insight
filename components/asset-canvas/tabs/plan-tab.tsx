'use client';

import { useProjectStore } from '@/stores/project-store';
import { PlanEditor } from '@/components/asset-editors/plan-editor';

interface PlanTabProps {
  projectId: string;
  content: string;
  assetId: string;
}

export function PlanTab({ projectId, content, assetId }: PlanTabProps) {
  const updateAsset = useProjectStore((s) => s.updateAsset);

  return (
    <PlanEditor
      content={content}
      onChange={(value) => updateAsset(projectId, assetId, (a) => ({ ...a, content: value }))}
    />
  );
}
