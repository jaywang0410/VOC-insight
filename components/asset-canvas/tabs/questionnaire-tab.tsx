'use client';

import { useState } from 'react';
import { useProjectStore } from '@/stores/project-store';
import { PlanEditor } from '@/components/asset-editors/plan-editor';
import { QuestionnaireEditor, type QuestionnaireData } from '@/components/asset-editors/questionnaire-editor';

interface QuestionnaireTabProps {
  projectId: string;
  assetId: string;
  content: string | object;
}

export function QuestionnaireTab({ projectId, assetId, content }: QuestionnaireTabProps) {
  const updateAsset = useProjectStore((s) => s.updateAsset);
  const project = useProjectStore((s) => s.getProjectById(projectId));
  const asset = project?.assets.find((a) => a.id === assetId);
  const [publishing, setPublishing] = useState(false);

  function handleQuestionnaireChange(data: QuestionnaireData) {
    updateAsset(projectId, assetId, (a) => ({ ...a, content: data }));
  }

  async function handlePublishSurvey() {
    if (!asset || typeof asset.content !== 'object' || asset.content === null) return;
    const config = asset.content as QuestionnaireData;
    setPublishing(true);
    try {
      const res = await fetch('/api/publish-survey', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId, config }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '发布失败');
      const url = `${window.location.origin}/survey/${projectId}`;
      await navigator.clipboard.writeText(url);
      alert('问卷链接已复制到剪贴板：' + url);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setPublishing(false);
    }
  }

  function handlePlanChange(value: string) {
    updateAsset(projectId, assetId, (a) => ({ ...a, content: value }));
  }

  if (typeof content === 'object' && content !== null) {
    return (
      <div className="flex h-full flex-col">
        {asset?.status === 'confirmed' && (
          <div className="flex items-center justify-end border-b border-white/[0.08] px-4 py-2">
            <button
              type="button"
              onClick={handlePublishSurvey}
              disabled={publishing}
              className="rounded-md bg-[#10b981] px-3 py-1.5 text-[12px] font-medium text-white hover:bg-[#34d399] disabled:opacity-50"
            >
              {publishing ? '发布中...' : '发布问卷'}
            </button>
          </div>
        )}
        <div className="flex-1 overflow-y-auto">
          <QuestionnaireEditor data={content as QuestionnaireData} onChange={handleQuestionnaireChange} />
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-end gap-2 border-b border-white/[0.08] px-4 py-2">
        <button
          type="button"
          className="rounded-md bg-[#7170ff] px-3 py-1.5 text-[12px] font-medium text-white hover:bg-[#828fff]"
        >
          转换为可视化编辑
        </button>
      </div>
      <div className="flex-1 overflow-y-auto">
        <PlanEditor content={typeof content === 'string' ? content : ''} onChange={handlePlanChange} />
      </div>
    </div>
  );
}
