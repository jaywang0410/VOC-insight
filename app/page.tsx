'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useProjectStore } from '@/stores/project-store';
import { ProjectCard } from '@/components/project-card';
import { Sparkles, Plus, Upload } from 'lucide-react';
import { generateId } from '@/lib/id';
import { extractFileContent } from '@/lib/upload/file-upload';
import type { ChatMessage } from '@/types';

export default function Home() {
  const router = useRouter();
  const projects = useProjectStore((s) => s.projects);
  const createProject = useProjectStore((s) => s.createProject);
  const updateProject = useProjectStore((s) => s.updateProject);
  const [input, setInput] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function handleCreate() {
    const name = input.trim() || '未命名项目';
    const project = createProject(name, input.trim() || undefined);
    router.push(`/projects/${project.id}`);
  }

  async function handleFileImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    setIsImporting(true);

    try {
      const attachment = await extractFileContent(file);
      const baseName = file.name.replace(/\.[^/.]+$/, '') || '导入文件';
      const project = createProject(baseName);

      const userMsg: ChatMessage = {
        id: generateId(),
        role: 'user',
        content: `我导入了一个文件：${file.name}，请帮我分析。`,
        timestamp: Date.now(),
        attachments: [attachment],
      };

      updateProject(project.id, (p) => ({
        ...p,
        messages: [...p.messages, userMsg],
      }));

      router.push(`/projects/${project.id}`);
    } catch (err: any) {
      alert(`文件导入失败：${err.message}`);
    } finally {
      setIsImporting(false);
    }
  }

  const recentProjects = projects.slice(0, 4);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 py-12">
      <div className="w-full max-w-[720px]">
        <div className="mb-8 text-center">
          <h1 className="mb-2 text-[32px] font-medium tracking-tight text-[#f7f8f8]">
            你想研究什么？
          </h1>
          <p className="text-[15px] text-[#8a8f98]">
            描述你的研究目标，AI 会帮你完成从立项到报告的全流程
          </p>
        </div>

        <div className="mb-4 rounded-xl border border-white/[0.08] bg-[#191a1b] p-1">
          <div className="flex items-center gap-2 px-3 py-2">
            <Sparkles className="h-5 w-5 text-[#62666d]" />
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
              placeholder="描述你的研究目标..."
              className="flex-1 bg-transparent text-[16px] text-[#f7f8f8] placeholder:text-[#62666d] focus:outline-none"
            />
            <button
              onClick={handleCreate}
              disabled={!input.trim()}
              className="rounded-lg bg-primary px-4 py-2 text-[14px] font-medium text-white hover:bg-[#828fff] disabled:opacity-50"
            >
              开始
            </button>
          </div>
        </div>

        <div className="mb-12 flex items-center justify-center gap-3 text-[13px] text-[#8a8f98]">
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.md,.csv,.json,.docx,.xlsx,.pdf"
            aria-label="导入文件"
            className="hidden"
            onChange={handleFileImport}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isImporting}
            className="flex items-center gap-1 rounded-md border border-white/[0.05] bg-white/[0.02] px-2 py-1 hover:bg-white/[0.04] disabled:opacity-50"
          >
            {isImporting ? (
              <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" />
            ) : (
              <Upload className="h-3 w-3" />
            )}
            导入文件
          </button>
          <span className="rounded-md border border-white/[0.05] bg-white/[0.02] px-2 py-1">手动从零设计</span>
          <span className="rounded-md border border-white/[0.05] bg-white/[0.02] px-2 py-1">导入历史访谈</span>
        </div>

        {recentProjects.length > 0 && (
          <div className="w-full">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-[18px] font-medium text-[#f7f8f8]">最近项目</h2>
              <button
                onClick={() => handleCreate()}
                className="flex items-center gap-1 rounded-md border border-white/[0.08] bg-white/[0.02] px-3 py-1.5 text-[13px] font-medium text-[#d0d6e0] hover:bg-white/[0.04]"
              >
                <Plus className="h-3.5 w-3.5" />
                新建项目
              </button>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {recentProjects.map((project) => (
                <ProjectCard key={project.id} project={project} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
