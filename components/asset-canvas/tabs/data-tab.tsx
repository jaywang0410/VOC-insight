'use client';

import { useRef } from 'react';
import { useProjectStore } from '@/stores/project-store';
import { generateId } from '@/lib/id';
import type { Asset } from '@/types';
import * as XLSX from 'xlsx';

interface DataTabProps {
  projectId: string;
  surveyResponses: Record<string, unknown>[];
  loadingResponses: boolean;
}

export function DataTab({ projectId, surveyResponses, loadingResponses }: DataTabProps) {
  const updateAsset = useProjectStore((s) => s.updateAsset);
  const addAsset = useProjectStore((s) => s.addAsset);
  const dataAsset = useProjectStore((s) => {
    const p = s.getProjectById(projectId);
    return p?.assets
      .filter((a) => a.type === 'data')
      .sort((a, b) => b.createdAt - a.createdAt)[0];
  });

  const allResponses = (() => {
    if (dataAsset && typeof dataAsset.content === 'object' && dataAsset.content !== null) {
      const content = dataAsset.content as { responses?: Record<string, unknown>[] };
      return content.responses || [];
    }
    return surveyResponses;
  })();

  const fileInputRef = useRef<HTMLInputElement>(null);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const arrayBuffer = event.target?.result as ArrayBuffer;
        if (!arrayBuffer) {
          alert('读取文件内容为空');
          return;
        }
        const data = new Uint8Array(arrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(firstSheet, { header: 1 }) as unknown[][];
        if (rows.length < 2) {
          alert('文件中没有有效数据');
          return;
        }

        const headers = rows[0].map((h) => String(h || '').trim());
        const imported: Record<string, unknown>[] = [];
        for (let i = 1; i < rows.length; i++) {
          const row = rows[i];
          const record: Record<string, unknown> = {};
          headers.forEach((h, idx) => {
            record[h] = row[idx] ?? '';
          });
          imported.push(record);
        }

        const merged = [...allResponses, ...imported];
        const content = {
          source: 'merged' as const,
          responses: merged,
          surveyCount: surveyResponses.length,
          importedCount: imported.length,
        };

        if (dataAsset) {
          updateAsset(projectId, dataAsset.id, (a) => ({ ...a, content }));
        } else {
          const newAsset: Asset = {
            id: generateId(),
            type: 'data',
            title: '问卷数据',
            content,
            status: 'draft',
            version: 1,
            createdAt: Date.now(),
            updatedAt: Date.now(),
          };
          addAsset(projectId, newAsset);
        }
        alert(`成功导入 ${imported.length} 条数据`);
      } catch (err: any) {
        alert('导入失败：' + err.message);
      }
    };
    reader.onerror = () => alert('读取文件失败');
    reader.readAsArrayBuffer(file);
  }

  if (loadingResponses) {
    return (
      <div className="flex h-full items-center justify-center text-[#62666d]">
        加载数据中...
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-4 flex items-center justify-between">
        <div className="text-[13px] text-[#8a8f98]">
          系统已回收 {surveyResponses.length} 份问卷
          {dataAsset && typeof dataAsset.content === 'object' && dataAsset.content !== null && (
            <span className="ml-2">
              · 数据资产共 {((dataAsset.content as { responses?: unknown[] }).responses?.length) || 0} 条记录
            </span>
          )}
        </div>
        <>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.xlsx,.xls"
            aria-label="导入数据文件"
            className="hidden"
            onChange={handleFileChange}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="rounded-md bg-[#7170ff] px-3 py-1.5 text-[12px] font-medium text-white hover:bg-[#828fff]"
          >
            导入数据
          </button>
        </>
      </div>
      {allResponses.length > 0 && (
        <div className="rounded-xl border border-white/[0.08] bg-[#191a1b] p-4">
          <div className="mb-2 text-[14px] font-medium text-[#f7f8f8]">样本预览（前 3 条）</div>
          <div className="space-y-2">
            {allResponses.slice(0, 3).map((r, idx) => (
              <pre key={idx} className="overflow-x-auto rounded-lg bg-[#0f1011] p-3 text-[12px] text-[#d0d6e0]">
                {JSON.stringify(r, null, 2)}
              </pre>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
