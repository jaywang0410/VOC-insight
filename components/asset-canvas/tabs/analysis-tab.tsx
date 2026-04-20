'use client';

import { useProjectStore } from '@/stores/project-store';
import { AnalysisDashboard } from '@/components/asset-editors/analysis-dashboard';
import { exportAnalysisPPT } from '@/lib/export/export-ppt';
import type { QuestionnaireData } from '@/components/asset-editors/questionnaire-editor';

interface AnalysisTabProps {
  projectId: string;
  responses: Record<string, unknown>[];
}

export function AnalysisTab({ projectId, responses }: AnalysisTabProps) {
  const project = useProjectStore((s) => s.getProjectById(projectId));
  const questionnaireAsset = project?.assets
    .filter((a) => a.type === 'questionnaire')
    .sort((a, b) => b.createdAt - a.createdAt)[0];

  const questionnaireData = (() => {
    if (questionnaireAsset && typeof questionnaireAsset.content === 'object' && questionnaireAsset.content !== null) {
      return questionnaireAsset.content as QuestionnaireData;
    }
    return null;
  })();

  function handleExportPPT() {
    if (questionnaireData && responses.length > 0) {
      exportAnalysisPPT(project?.name || '数据分析', questionnaireData, responses);
    } else {
      alert('暂无可导出的分析数据');
    }
  }

  if (!questionnaireData) {
    return (
      <div className="flex h-full flex-col items-center justify-center text-[#62666d]">
        <div className="text-[16px] font-medium text-[#8a8f98]">暂无可用问卷配置</div>
        <div className="mt-1 text-[13px]">请先确认调研问卷以进行数据分析</div>
      </div>
    );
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
        <AnalysisDashboard questionnaire={questionnaireData} responses={responses} />
      </div>
    </div>
  );
}
