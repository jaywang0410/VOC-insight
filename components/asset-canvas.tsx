'use client';

import { useState, useMemo, useEffect } from 'react';
import { useProjectStore } from '@/stores/project-store';
import { CanvasHeader } from './asset-canvas/canvas-header';
import { DataTab } from './asset-canvas/tabs/data-tab';
import { AnalysisTab } from './asset-canvas/tabs/analysis-tab';
import { PlanTab } from './asset-canvas/tabs/plan-tab';
import { ReportTab } from './asset-canvas/tabs/report-tab';
import { QuestionnaireTab } from './asset-canvas/tabs/questionnaire-tab';
import type { Asset } from '@/types';

type StageTab = 'plan' | 'questionnaire' | 'data' | 'analysis' | 'report';

function getLatestAsset(assets: Asset[], type: StageTab) {
  return assets
    .filter((a) => a.type === type)
    .sort((a, b) => b.createdAt - a.createdAt)[0];
}

export function AssetCanvas({ projectId }: { projectId: string }) {
  const project = useProjectStore((s) => s.getProjectById(projectId));
  const updateProject = useProjectStore((s) => s.updateProject);

  const [activeTab, setActiveTab] = useState<StageTab>(() => {
    const current = project?.assets?.find((a) => a.id === project?.currentAssetId);
    if (current) {
      const t = ['plan', 'questionnaire', 'data', 'analysis', 'report'].find(
        (t) => t === current.type
      );
      if (t) return t as StageTab;
    }
    return 'plan';
  });

  const [surveyResponses, setSurveyResponses] = useState<Record<string, unknown>[]>([]);
  const [loadingResponses, setLoadingResponses] = useState(false);

  // Auto-switch tab when pendingTab is set (e.g. after file upload)
  useEffect(() => {
    if (project?.pendingTab && project.pendingTab !== activeTab) {
      const tab = project.pendingTab;
      setActiveTab(tab);
      const asset = getLatestAsset(project?.assets ?? [], tab);
      updateProject(projectId, (p) => {
        const { pendingTab, ...rest } = p;
        return { ...rest, currentAssetId: asset?.id } as typeof p;
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project?.pendingTab]);

  // Auto-switch tab when a new asset is created (e.g. report generated)
  useEffect(() => {
    if (!project?.currentAssetId) return;
    const currentAsset = project.assets.find((a) => a.id === project.currentAssetId);
    if (!currentAsset) return;
    const tabForAsset = ['plan', 'questionnaire', 'data', 'analysis', 'report'].find(
      (t) => t === currentAsset.type
    ) as StageTab | undefined;
    if (tabForAsset && tabForAsset !== activeTab) {
      setActiveTab(tabForAsset);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project?.currentAssetId]);

  const tabAsset = useMemo(() => {
    const a = project?.assets ?? [];
    return getLatestAsset(a, activeTab);
  }, [activeTab, project?.assets]);

  const allResponses = useMemo(() => {
    const a = project?.assets ?? [];
    const dataAsset = getLatestAsset(a, 'data');
    if (dataAsset && typeof dataAsset.content === 'object' && dataAsset.content !== null) {
      const content = dataAsset.content as { responses?: Record<string, unknown>[] };
      return content.responses || [];
    }
    return surveyResponses;
  }, [activeTab, project?.assets, surveyResponses]);

  useEffect(() => {
    if (activeTab !== 'data' && activeTab !== 'analysis') return;
    setLoadingResponses(true);
    fetch(`/api/survey-responses?projectId=${projectId}`)
      .then((res) => res.json())
      .then((data) => {
        const apiResponses = (data.responses || []).map((r: { answers?: Record<string, unknown> }) => r.answers);
        setSurveyResponses(apiResponses);
      })
      .catch(() => setSurveyResponses([]))
      .finally(() => setLoadingResponses(false));
  }, [activeTab, projectId]);

  function handleTabChange(tab: StageTab) {
    setActiveTab(tab);
    const asset = getLatestAsset(project?.assets ?? [], tab);
    updateProject(projectId, (p) => ({
      ...p,
      currentAssetId: asset?.id,
    }));
  }

  function renderTab() {
    if (activeTab === 'data') {
      return (
        <DataTab
          projectId={projectId}
          surveyResponses={surveyResponses}
          loadingResponses={loadingResponses}
        />
      );
    }

    if (activeTab === 'analysis') {
      return <AnalysisTab projectId={projectId} responses={allResponses} />;
    }

    if (!tabAsset) {
      const labels: Record<StageTab, string> = {
        plan: '立项书',
        questionnaire: '调研问卷',
        data: '问卷结果',
        analysis: '数据分析',
        report: '洞察报告',
      };
      return (
        <div className="flex h-full flex-col items-center justify-center text-[#62666d]">
          <div className="mb-2 text-[16px] font-medium text-[#8a8f98]">
            暂无{labels[activeTab]}
          </div>
          <div className="text-[13px]">请在左侧与 AI 对话生成，或使用快捷操作创建</div>
        </div>
      );
    }

    if (tabAsset.type === 'plan' || tabAsset.type === 'interview_guide' || tabAsset.type === 'analysis' || tabAsset.type === 'report' || tabAsset.type === 'note') {
      const content = typeof tabAsset.content === 'string' ? tabAsset.content : '';
      if (tabAsset.type === 'report') {
        return <ReportTab projectId={projectId} content={content} assetId={tabAsset.id} />;
      }
      return <PlanTab projectId={projectId} content={content} assetId={tabAsset.id} />;
    }

    if (tabAsset.type === 'questionnaire') {
      return (
        <QuestionnaireTab
          projectId={projectId}
          assetId={tabAsset.id}
          content={tabAsset.content}
        />
      );
    }

    return (
      <div className="flex h-full items-center justify-center text-[#62666d]">
        <div>暂不支持该类型资产的编辑</div>
      </div>
    );
  }

  return (
    <div className="flex h-full bg-[#08090a]">
      <div className="flex flex-1 flex-col">
        <CanvasHeader
          projectId={projectId}
          activeTab={activeTab}
          onTabChange={handleTabChange}
          tabAsset={tabAsset}
        />
        <div className="flex-1 overflow-y-auto">{renderTab()}</div>
      </div>
    </div>
  );
}
