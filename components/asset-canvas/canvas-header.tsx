'use client';

import { useProjectStore } from '@/stores/project-store';
import type { Asset } from '@/types';

type StageTab = 'plan' | 'questionnaire' | 'data' | 'analysis' | 'report';

const tabs: { key: StageTab; label: string }[] = [
  { key: 'plan', label: '立项书' },
  { key: 'questionnaire', label: '调研问卷' },
  { key: 'data', label: '问卷结果' },
  { key: 'analysis', label: '数据分析' },
  { key: 'report', label: '洞察报告' },
];

function getLatestAsset(assets: Asset[], type: StageTab) {
  return assets
    .filter((a) => a.type === type)
    .sort((a, b) => b.createdAt - a.createdAt)[0];
}

interface CanvasHeaderProps {
  projectId: string;
  activeTab: StageTab;
  onTabChange: (tab: StageTab) => void;
  tabAsset?: Asset;
}

export function CanvasHeader({ projectId, activeTab, onTabChange, tabAsset }: CanvasHeaderProps) {
  const project = useProjectStore((s) => s.getProjectById(projectId));
  const updateProject = useProjectStore((s) => s.updateProject);
  const setAssetStatus = useProjectStore((s) => s.setAssetStatus);
  const cloneAsset = useProjectStore((s) => s.cloneAsset);
  const assets = project?.assets || [];

  const showToolbar = tabAsset || activeTab === 'data' || activeTab === 'analysis';

  function handleConfirm() {
    if (!tabAsset) return;
    setAssetStatus(projectId, tabAsset.id, 'confirmed');

    let nextStage = project?.stage;
    if (tabAsset.type === 'plan') nextStage = 'plan_confirmed';
    else if (tabAsset.type === 'questionnaire') nextStage = 'questionnaire_confirmed';
    else if (tabAsset.type === 'analysis') nextStage = 'analysis_done';
    else if (tabAsset.type === 'report') nextStage = 'report_done';

    if (tabAsset.type === 'analysis') {
      onTabChange('report');
      updateProject(projectId, (p) => ({
        ...p,
        stage: 'analysis_done',
        messages: [
          ...p.messages,
          {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            role: 'user',
            content: '请基于当前数据分析生成洞察报告。',
            timestamp: Date.now(),
            intent: 'report',
          },
        ],
      }));
      return;
    }

    const labelMap: Record<string, string> = {
      plan: '确认方案，请继续。',
      questionnaire: '确认问卷，请继续。',
      report: '确认报告，请继续。',
    };
    const content = labelMap[tabAsset.type] || '确认此版，请继续。';

    updateProject(projectId, (p) => ({
      ...p,
      stage: nextStage || p.stage,
      messages: [
        ...p.messages,
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          role: 'user',
          content,
          timestamp: Date.now(),
        },
      ],
    }));
  }

  return (
    <>
      <div className="flex border-b border-white/[0.08] bg-[#0f1011]">
        {tabs.map((tab) => {
          const hasAsset = !!getLatestAsset(assets, tab.key);
          const active = activeTab === tab.key;
          return (
            <button
              type="button"
              key={tab.key}
              onClick={() => onTabChange(tab.key)}
              className={`relative px-4 py-2.5 text-[13px] font-medium transition-colors ${
                active
                  ? 'text-[#f7f8f8]'
                  : 'text-[#62666d] hover:text-[#d0d6e0]'
              }`}
            >
              {tab.label}
              {hasAsset && !active && (
                <span className="ml-1.5 inline-block h-1.5 w-1.5 rounded-full bg-[#7170ff]" />
              )}
              {active && (
                <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#7170ff]" />
              )}
            </button>
          );
        })}
      </div>

      {showToolbar && (
        <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-2">
          <div className="text-[13px] text-[#8a8f98]">
            {tabAsset ? tabAsset.title : tabs.find((t) => t.key === activeTab)?.label}
            {tabAsset && tabAsset.version > 1 && (
              <span className="ml-2 text-[11px] text-[#62666d]">v{tabAsset.version}</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {tabAsset && tabAsset.status !== 'confirmed' && (
              <button
                type="button"
                onClick={handleConfirm}
                className="rounded-md bg-[#7170ff] px-3 py-1.5 text-[12px] font-medium text-white hover:bg-[#828fff]"
              >
                确认此版
              </button>
            )}
            {tabAsset && (
              <>
                <button
                  type="button"
                  onClick={() => cloneAsset(projectId, tabAsset.id)}
                  className="rounded-md border border-white/[0.08] bg-white/[0.02] px-3 py-1.5 text-[12px] font-medium text-[#d0d6e0] hover:bg-white/[0.05]"
                >
                  基于此版再改
                </button>
                {tabAsset.status !== 'deprecated' && (
                  <button
                    type="button"
                    onClick={() => setAssetStatus(projectId, tabAsset.id, 'deprecated')}
                    className="rounded-md border border-white/[0.08] bg-white/[0.02] px-3 py-1.5 text-[12px] font-medium text-[#d0d6e0] hover:bg-white/[0.05]"
                  >
                    废弃
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
