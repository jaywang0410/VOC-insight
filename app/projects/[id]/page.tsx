'use client';

import { useParams } from 'next/navigation';
import { useProjectStore } from '@/stores/project-store';
import { ChatPanel } from '@/components/chat-panel';
import { AssetCanvas } from '@/components/asset-canvas';
import { Save } from 'lucide-react';

export default function ProjectPage() {
  const params = useParams();
  const projectId = params.id as string;
  const project = useProjectStore((s) => s.getProjectById(projectId));

  if (!project) {
    return (
      <div className="flex h-screen items-center justify-center text-[#62666d]">
        项目不存在或已被删除
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col bg-[#08090a]">
      {/* Top bar */}
      <div className="flex h-14 items-center justify-between border-b border-white/[0.08] bg-[#0f1011] px-6">
        <div className="flex items-center gap-4">
          <h1 className="text-[16px] font-medium text-[#f7f8f8]">{project.name}</h1>
          <span className="text-[13px] text-[#62666d]">创建</span>
        </div>
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-1.5 rounded-md border border-white/[0.08] bg-white/[0.02] px-3 py-1.5 text-[13px] font-medium text-[#d0d6e0] hover:bg-white/[0.04]">
            <Save className="h-3.5 w-3.5" />
            保存
          </button>
        </div>
      </div>

      {/* Main workspace */}
      <div className="flex flex-1 overflow-hidden">
        <div className="w-[360px] shrink-0">
          <ChatPanel projectId={projectId} />
        </div>
        <div className="flex-1">
          <AssetCanvas projectId={projectId} />
        </div>
      </div>
    </div>
  );
}
