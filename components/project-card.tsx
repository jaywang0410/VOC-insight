'use client';

import { useRouter } from 'next/navigation';
import type { Project } from '@/types';
import { Users, CheckCircle2, Clock } from 'lucide-react';

const statusMap: Record<Project['status'], { label: string; color: string }> = {
  draft: { label: '草稿', color: 'bg-[#62666d]/20 text-[#8a8f98]' },
  active: { label: '发布中', color: 'bg-[#10b981]/10 text-[#10b981]' },
  paused: { label: '已暂停', color: 'bg-[#f59e0b]/10 text-[#f59e0b]' },
  completed: { label: '已完成', color: 'bg-[#5e6ad2]/10 text-[#7170ff]' },
  archived: { label: '已归档', color: 'bg-[#62666d]/20 text-[#62666d]' },
};

export function ProjectCard({ project }: { project: Project }) {
  const router = useRouter();

  return (
    <div
      onClick={() => router.push(`/projects/${project.id}`)}
      className="cursor-pointer rounded-xl border border-white/[0.08] bg-[#191a1b] p-4 transition-colors hover:border-white/[0.12] hover:bg-[#1e1f20]"
    >
      <div className="mb-3 flex items-start justify-between">
        <h3 className="text-[15px] font-medium text-[#f7f8f8]">{project.name}</h3>
        <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${statusMap[project.status].color}`}>
          {statusMap[project.status].label}
        </span>
      </div>
      <div className="flex items-center gap-4 text-[12px] text-[#8a8f98]">
        <div className="flex items-center gap-1">
          <Users className="h-3.5 w-3.5" />
          <span>0 参与者</span>
        </div>
        <div className="flex items-center gap-1">
          <CheckCircle2 className="h-3.5 w-3.5" />
          <span>已完成 0 人</span>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-1 text-[12px] text-[#62666d]">
        <Clock className="h-3.5 w-3.5" />
        <span>创建于 {new Date(project.createdAt).toLocaleString('zh-CN')}</span>
      </div>
    </div>
  );
}
