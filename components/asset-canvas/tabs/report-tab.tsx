'use client';

import { useProjectStore } from '@/stores/project-store';
import { PlanEditor } from '@/components/asset-editors/plan-editor';
import { exportReportPPT } from '@/lib/export/export-ppt';

interface ReportTabProps {
  projectId: string;
  content: string;
  assetId: string;
}

export function ReportTab({ projectId, content, assetId }: ReportTabProps) {
  const updateAsset = useProjectStore((s) => s.updateAsset);
  const project = useProjectStore((s) => s.getProjectById(projectId));

  function handleExportPPT() {
    exportReportPPT(project?.name || '洞察报告', content);
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-end border-b border-white/[0.08] px-4 py-2">
        <button
          type="button"
          onClick={handleExportPPT}
          className="rounded-md bg-[#7170ff] px-3 py-1.5 text-[12px] font-medium text-white hover:bg-[#828fff]"
        >
          导出 PPT
        </button>
      </div>
      <div className="flex-1 overflow-y-auto">
        <PlanEditor
          content={content}
          onChange={(value) => updateAsset(projectId, assetId, (a) => ({ ...a, content: value }))}
        />
      </div>
    </div>
  );
}
