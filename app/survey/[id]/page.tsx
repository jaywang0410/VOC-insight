'use client';

import { useEffect, useState } from 'react';
import type { QuestionnaireData, Question } from '@/components/asset-editors/questionnaire-editor';

export default function SurveyPage({ params }: { params: { id: string } }) {
  const projectId = params.id;
  const [config, setConfig] = useState<QuestionnaireData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch(`/api/survey-config?projectId=${projectId}`)
      .then(async (res) => {
        if (!res.ok) throw new Error((await res.json()).error || '加载失败');
        return res.json();
      })
      .then((data) => {
        setConfig(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, [projectId]);

  function updateAnswer(qid: string, value: any) {
    setAnswers((prev) => ({ ...prev, [qid]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!config) return;
    const missing = config.questions.filter((q) => q.required && answers[q.id] == null);
    if (missing.length > 0) {
      alert('请完成所有必填项');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/survey-response', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId, answers }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '提交失败');
      setSubmitted(true);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#08090a] text-[#d0d6e0]">
        加载中...
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#08090a] text-[#d0d6e0]">
        问卷加载失败：{error}
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#08090a] px-6">
        <div className="w-full max-w-[640px] rounded-xl border border-white/[0.08] bg-[#191a1b] p-8 text-center">
          <div className="mb-2 text-[20px] font-medium text-[#f7f8f8]">感谢您的参与</div>
          <div className="text-[14px] text-[#8a8f98]">您的回答已提交，可以关闭本页面。</div>
        </div>
      </div>
    );
  }

  if (!config) return null;

  return (
    <div className="min-h-screen bg-[#08090a] px-6 py-8">
      <form onSubmit={handleSubmit} className="mx-auto max-w-[640px] space-y-4">
        <div className="rounded-xl border border-white/[0.08] bg-[#191a1b] p-6">
          <h1 className="mb-2 text-[22px] font-medium text-[#f7f8f8]">{config.title}</h1>
          {config.description && (
            <p className="text-[14px] text-[#8a8f98]">{config.description}</p>
          )}
        </div>

        {config.questions.map((q, idx) => (
          <div key={q.id} className="rounded-xl border border-white/[0.08] bg-[#191a1b] p-5">
            <div className="mb-3 text-[15px] text-[#f7f8f8]">
              <span className="mr-2 text-[#62666d]">Q{idx + 1}</span>
              {q.title}
              {q.required && <span className="ml-1 text-red-400">*</span>}
            </div>
            <QuestionInput q={q} value={answers[q.id]} onChange={(v) => updateAnswer(q.id, v)} />
          </div>
        ))}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-[#7170ff] py-3 text-[15px] font-medium text-white hover:bg-[#828fff] disabled:opacity-50"
        >
          {submitting ? '提交中...' : '提交问卷'}
        </button>
      </form>
    </div>
  );
}

function QuestionInput({
  q,
  value,
  onChange,
}: {
  q: Question;
  value: any;
  onChange: (v: any) => void;
}) {
  if (q.type === 'text') {
    return (
      <textarea
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder={q.placeholder || '请输入您的回答'}
        className="w-full resize-none rounded-lg border border-white/[0.08] bg-[#0f1011] px-3 py-2 text-[14px] text-[#f7f8f8] placeholder:text-[#62666d] focus:outline-none"
        rows={3}
      />
    );
  }

  if (q.type === 'single_choice') {
    return (
      <div className="space-y-2">
        {q.options.map((opt, i) => (
          <label
            key={i}
            className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 transition-colors ${
              value === opt
                ? 'border-[#7170ff]/50 bg-[#7170ff]/10'
                : 'border-white/[0.06] bg-[#0f1011] hover:border-white/[0.12]'
            }`}
          >
            <input
              type="radio"
              name={q.id}
              checked={value === opt}
              onChange={() => onChange(opt)}
              className="h-4 w-4 accent-[#7170ff]"
            />
            <span className="text-[14px] text-[#d0d6e0]">{opt}</span>
          </label>
        ))}
      </div>
    );
  }

  if (q.type === 'multi_choice') {
    const selected: string[] = value || [];
    return (
      <div className="space-y-2">
        {q.options.map((opt, i) => {
          const checked = selected.includes(opt);
          return (
            <label
              key={i}
              className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 transition-colors ${
                checked
                  ? 'border-[#7170ff]/50 bg-[#7170ff]/10'
                  : 'border-white/[0.06] bg-[#0f1011] hover:border-white/[0.12]'
              }`}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => {
                  onChange(checked ? selected.filter((s) => s !== opt) : [...selected, opt]);
                }}
                className="h-4 w-4 accent-[#7170ff]"
              />
              <span className="text-[14px] text-[#d0d6e0]">{opt}</span>
            </label>
          );
        })}
      </div>
    );
  }

  if (q.type === 'nps') {
    return (
      <div>
        <div className="mb-2 flex justify-between text-[12px] text-[#62666d]">
          <span>{q.minLabel || '0'}</span>
          <span>{q.maxLabel || '10'}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 11 }).map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => onChange(i)}
              className={`flex h-9 w-9 items-center justify-center rounded-md border text-[14px] transition-colors ${
                value === i
                  ? 'border-[#7170ff] bg-[#7170ff] text-white'
                  : 'border-white/[0.08] bg-[#0f1011] text-[#d0d6e0] hover:border-white/[0.15]'
              }`}
            >
              {i}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return null;
}
