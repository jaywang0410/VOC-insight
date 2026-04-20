'use client';

import type { Asset } from '@/types';

const typeLabels: Record<Asset['type'], string> = {
  chat: '对话',
  plan: '调研方案',
  questionnaire: '问卷',
  interview_guide: '访谈提纲',
  data: '数据',
  analysis: '分析',
  report: '报告',
  note: '笔记',
};

const statusClasses: Record<Asset['status'], string> = {
  draft: 'bg-[#3f3f00] text-[#e8e85a]',
  confirmed: 'bg-[#004400] text-[#5ee85a]',
  deprecated: 'bg-[#330000] text-[#e85a5a]',
};

const statusLabels: Record<Asset['status'], string> = {
  draft: '草案',
  confirmed: '已确认',
  deprecated: '已废弃',
};

interface AssetTimelineProps {
  assets: Asset[];
  currentAssetId?: string;
  onSelect: (assetId: string) => void;
}

export function AssetTimeline({ assets, currentAssetId, onSelect }: AssetTimelineProps) {
  const sorted = [...assets].sort((a, b) => b.createdAt - a.createdAt);

  return (
    <div className="flex h-full w-[220px] shrink-0 flex-col border-r border-white/[0.08] bg-[#0f1011]">
      <div className="border-b border-white/[0.08] px-4 py-3 text-[13px] font-medium text-[#8a8f98]">
        项目资产
      </div>
      <div className="flex-1 overflow-y-auto p-3">
        <div className="space-y-2">
          {sorted.map((asset) => (
            <button
              key={asset.id}
              onClick={() => onSelect(asset.id)}
              className={`w-full rounded-lg border px-3 py-2 text-left transition-colors ${
                currentAssetId === asset.id
                  ? 'border-[#7170ff]/50 bg-[#7170ff]/10'
                  : 'border-white/[0.06] bg-[#191a1b] hover:border-white/[0.12]'
              }`}
            >
              <div className="mb-1 flex items-center gap-2">
                <span className="rounded px-1.5 py-0.5 text-[10px] font-medium text-[#8a8f98] bg-white/[0.06]">
                  {typeLabels[asset.type]}
                </span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${statusClasses[asset.status]}`}
                >
                  {statusLabels[asset.status]}
                </span>
              </div>
              <div className="truncate text-[13px] text-[#d0d6e0]">{asset.title}</div>
              {asset.version > 1 && (
                <div className="mt-0.5 text-[11px] text-[#62666d]">v{asset.version}</div>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
