'use client';

import { useState } from 'react';
import { Plus, Trash2, GripVertical, ChevronDown, ChevronUp } from 'lucide-react';

export type QuestionType = 'single_choice' | 'multi_choice' | 'text' | 'nps';

export interface Question {
  id: string;
  type: QuestionType;
  title: string;
  required: boolean;
  options: string[];
  placeholder?: string;
  minLabel?: string;
  maxLabel?: string;
}

export interface QuestionnaireData {
  title: string;
  description?: string;
  questions: Question[];
}

interface QuestionnaireEditorProps {
  data: QuestionnaireData;
  onChange: (data: QuestionnaireData) => void;
}

function generateId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

const typeLabels: Record<QuestionType, string> = {
  single_choice: '单选题',
  multi_choice: '多选题',
  text: '填空题',
  nps: 'NPS量表',
};

export function QuestionnaireEditor({ data, onChange }: QuestionnaireEditorProps) {
  const [expandedId, setExpandedId] = useState<string | null>(data.questions[0]?.id || null);

  function update(updater: (draft: QuestionnaireData) => void) {
    const draft = JSON.parse(JSON.stringify(data)) as QuestionnaireData;
    updater(draft);
    onChange(draft);
  }

  function addQuestion(type: QuestionType) {
    update((draft) => {
      const newQ: Question = {
        id: generateId(),
        type,
        title: '请输入问题标题',
        required: true,
        options: type === 'text' ? [] : ['选项1', '选项2'],
        placeholder: type === 'text' ? '请输入您的回答' : undefined,
        minLabel: type === 'nps' ? '极不可能' : undefined,
        maxLabel: type === 'nps' ? '极有可能' : undefined,
      };
      draft.questions.push(newQ);
      setExpandedId(newQ.id);
    });
  }

  function removeQuestion(id: string) {
    update((draft) => {
      draft.questions = draft.questions.filter((q) => q.id !== id);
    });
  }

  function moveQuestion(id: string, direction: -1 | 1) {
    update((draft) => {
      const idx = draft.questions.findIndex((q) => q.id === id);
      if (idx < 0) return;
      const newIdx = idx + direction;
      if (newIdx < 0 || newIdx >= draft.questions.length) return;
      const [q] = draft.questions.splice(idx, 1);
      draft.questions.splice(newIdx, 0, q);
    });
  }

  function updateQuestion(id: string, patch: Partial<Question>) {
    update((draft) => {
      const q = draft.questions.find((q) => q.id === id);
      if (q) Object.assign(q, patch);
    });
  }

  function updateOption(qid: string, optIndex: number, value: string) {
    update((draft) => {
      const q = draft.questions.find((q) => q.id === qid);
      if (q && q.options) q.options[optIndex] = value;
    });
  }

  function addOption(qid: string) {
    update((draft) => {
      const q = draft.questions.find((q) => q.id === qid);
      if (q && q.options) q.options.push(`选项${q.options.length + 1}`);
    });
  }

  function removeOption(qid: string, optIndex: number) {
    update((draft) => {
      const q = draft.questions.find((q) => q.id === qid);
      if (q && q.options && q.options.length > 1) q.options.splice(optIndex, 1);
    });
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        <div className="rounded-lg border border-white/[0.08] bg-[#191a1b] p-4">
          <input
            value={data.title}
            onChange={(e) => update((d) => { d.title = e.target.value; })}
            className="mb-2 w-full bg-transparent text-[18px] font-medium text-[#f7f8f8] focus:outline-none"
            placeholder="问卷标题"
          />
          <textarea
            value={data.description || ''}
            onChange={(e) => update((d) => { d.description = e.target.value; })}
            className="w-full resize-none bg-transparent text-[13px] text-[#d0d6e0] focus:outline-none"
            placeholder="问卷说明（选填）"
            rows={2}
          />
        </div>

        {data.questions.map((q, idx) => {
          const expanded = expandedId === q.id;
          return (
            <div
              key={q.id}
              className="rounded-lg border border-white/[0.08] bg-[#191a1b]"
            >
              <div
                className="flex cursor-pointer items-center gap-2 px-4 py-3"
                onClick={() => setExpandedId(expanded ? null : q.id)}
              >
                <GripVertical className="h-4 w-4 text-[#62666d]" />
                <span className="text-[12px] text-[#62666d]">Q{idx + 1}</span>
                <span className="rounded bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-[#8a8f98]">
                  {typeLabels[q.type]}
                </span>
                <span className="flex-1 truncate text-[14px] text-[#f7f8f8]">
                  {q.title || '未命名问题'}
                </span>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); moveQuestion(q.id, -1); }}
                  disabled={idx === 0}
                  className="text-[#62666d] hover:text-[#d0d6e0] disabled:opacity-30"
                >
                  <ChevronUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); moveQuestion(q.id, 1); }}
                  disabled={idx === data.questions.length - 1}
                  className="text-[#62666d] hover:text-[#d0d6e0] disabled:opacity-30"
                >
                  <ChevronDown className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); removeQuestion(q.id); }}
                  className="text-[#62666d] hover:text-red-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              {expanded && (
                <div className="border-t border-white/[0.08] px-4 py-3">
                  <input
                    value={q.title}
                    onChange={(e) => updateQuestion(q.id, { title: e.target.value })}
                    className="mb-3 w-full rounded-md border border-white/[0.08] bg-[#0f1011] px-3 py-2 text-[14px] text-[#f7f8f8] focus:outline-none"
                    placeholder="问题标题"
                  />

                  {(q.type === 'single_choice' || q.type === 'multi_choice') && (
                    <div className="space-y-2">
                      {q.options.map((opt, oi) => (
                        <div key={oi} className="flex items-center gap-2">
                          <span className="text-[#62666d]">•</span>
                          <input
                            value={opt}
                            onChange={(e) => updateOption(q.id, oi, e.target.value)}
                            className="flex-1 rounded-md border border-white/[0.08] bg-[#0f1011] px-3 py-1.5 text-[13px] text-[#f7f8f8] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => removeOption(q.id, oi)}
                            className="text-[#62666d] hover:text-red-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => addOption(q.id)}
                        className="flex items-center gap-1 text-[12px] text-[#8a8f98] hover:text-[#d0d6e0]"
                      >
                        <Plus className="h-3.5 w-3.5" /> 添加选项
                      </button>
                    </div>
                  )}

                  {q.type === 'text' && (
                    <input
                      value={q.placeholder || ''}
                      onChange={(e) => updateQuestion(q.id, { placeholder: e.target.value })}
                      className="w-full rounded-md border border-white/[0.08] bg-[#0f1011] px-3 py-1.5 text-[13px] text-[#f7f8f8] focus:outline-none"
                      placeholder="占位提示文字"
                    />
                  )}

                  {q.type === 'nps' && (
                    <div className="flex items-center gap-3 text-[13px] text-[#d0d6e0]">
                      <input
                        value={q.minLabel || ''}
                        onChange={(e) => updateQuestion(q.id, { minLabel: e.target.value })}
                        className="w-[120px] rounded-md border border-white/[0.08] bg-[#0f1011] px-2 py-1 text-[12px] focus:outline-none"
                        placeholder="最低分标签"
                      />
                      <span className="text-[#62666d]">0 - 10</span>
                      <input
                        value={q.maxLabel || ''}
                        onChange={(e) => updateQuestion(q.id, { maxLabel: e.target.value })}
                        className="w-[120px] rounded-md border border-white/[0.08] bg-[#0f1011] px-2 py-1 text-[12px] focus:outline-none"
                        placeholder="最高分标签"
                      />
                    </div>
                  )}

                  <div className="mt-3 flex items-center gap-2">
                    <label className="flex cursor-pointer items-center gap-1.5 text-[12px] text-[#8a8f98]">
                      <input
                        type="checkbox"
                        checked={q.required}
                        onChange={(e) => updateQuestion(q.id, { required: e.target.checked })}
                        className="h-3.5 w-3.5 rounded border-white/[0.12] bg-[#0f1011]"
                      />
                      必填
                    </label>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="border-t border-white/[0.08] p-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => addQuestion('single_choice')}
            className="flex items-center gap-1 rounded-md border border-white/[0.08] bg-white/[0.02] px-3 py-1.5 text-[12px] text-[#d0d6e0] hover:bg-white/[0.04]"
          >
            <Plus className="h-3.5 w-3.5" /> 单选
          </button>
          <button
            type="button"
            onClick={() => addQuestion('multi_choice')}
            className="flex items-center gap-1 rounded-md border border-white/[0.08] bg-white/[0.02] px-3 py-1.5 text-[12px] text-[#d0d6e0] hover:bg-white/[0.04]"
          >
            <Plus className="h-3.5 w-3.5" /> 多选
          </button>
          <button
            type="button"
            onClick={() => addQuestion('text')}
            className="flex items-center gap-1 rounded-md border border-white/[0.08] bg-white/[0.02] px-3 py-1.5 text-[12px] text-[#d0d6e0] hover:bg-white/[0.04]"
          >
            <Plus className="h-3.5 w-3.5" /> 填空
          </button>
          <button
            type="button"
            onClick={() => addQuestion('nps')}
            className="flex items-center gap-1 rounded-md border border-white/[0.08] bg-white/[0.02] px-3 py-1.5 text-[12px] text-[#d0d6e0] hover:bg-white/[0.04]"
          >
            <Plus className="h-3.5 w-3.5" /> NPS
          </button>
        </div>
      </div>
    </div>
  );
}
