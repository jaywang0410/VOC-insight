'use client';

import { useEffect, useRef } from 'react';
import type { QuestionnaireData, Question } from './questionnaire-editor';

interface AnalysisDashboardProps {
  questionnaire: QuestionnaireData;
  responses: Record<string, any>[];
}

export function AnalysisDashboard({ questionnaire, responses }: AnalysisDashboardProps) {
  if (!responses || responses.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center text-[#62666d]">
        <div className="text-[16px] font-medium text-[#8a8f98]">暂无数据</div>
        <div className="mt-1 text-[13px]">等待问卷回收或导入外部数据后即可查看分析</div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <div className="rounded-xl border border-white/[0.08] bg-[#191a1b] p-5">
        <div className="mb-1 text-[18px] font-medium text-[#f7f8f8]">{questionnaire.title} - 数据分析</div>
        <div className="text-[14px] text-[#8a8f98]">
          共收集 {responses.length} 份有效数据
        </div>
      </div>

      {questionnaire.questions.map((q) => (
        <QuestionChart key={q.id} q={q} responses={responses} />
      ))}
    </div>
  );
}

function QuestionChart({ q, responses }: { q: Question; responses: Record<string, any>[] }) {
  const chartRef = useRef<HTMLDivElement>(null);
  const chartInstanceRef = useRef<any>(null);

  useEffect(() => {
    let disposed = false;
    if (!chartRef.current) return;

    import('echarts').then((echarts) => {
      if (disposed || !chartRef.current) return;
      if (chartInstanceRef.current) {
        chartInstanceRef.current.dispose();
      }
      const instance = echarts.init(chartRef.current);
      chartInstanceRef.current = instance;

      const option = buildChartOption(q, responses);
      instance.setOption(option);

      const handleResize = () => instance.resize();
      window.addEventListener('resize', handleResize);
    });

    return () => {
      disposed = true;
      if (chartInstanceRef.current) {
        chartInstanceRef.current.dispose();
        chartInstanceRef.current = null;
      }
    };
  }, [q, responses]);

  const statText = buildStatText(q, responses);

  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#191a1b] p-5">
      <div className="mb-4 text-[15px] font-medium text-[#f7f8f8]">
        {q.title}
        {q.required && <span className="ml-1 text-red-400">*</span>}
      </div>
      {statText && (
        <div className="mb-3 text-[13px] text-[#8a8f98]">{statText}</div>
      )}
      <div ref={chartRef} className="h-64 w-full" />
    </div>
  );
}

function buildStatText(q: Question, responses: Record<string, any>[]): string | null {
  const validCount = responses.filter((r) => r[q.id] != null).length;
  if (q.type === 'nps') {
    const values = responses
      .map((r) => Number(r[q.id]))
      .filter((v) => !isNaN(v));
    if (values.length === 0) return '有效回答：0';
    const avg = values.reduce((a, b) => a + b, 0) / values.length;
    return `有效回答：${validCount} / 平均分：${avg.toFixed(1)}`;
  }
  if (q.type === 'text') {
    return `有效回答：${validCount}`;
  }
  return `有效回答：${validCount}`;
}

function buildChartOption(q: Question, responses: Record<string, any>[]) {
  const baseColor = '#7170ff';
  const textColor = '#d0d6e0';
  const axisColor = '#62666d';

  const commonGrid = { left: '3%', right: '4%', bottom: '3%', containLabel: true };
  const commonTooltip = { trigger: 'item', backgroundColor: '#191a1b', borderColor: '#ffffff10', textStyle: { color: textColor } };

  if (q.type === 'single_choice') {
    const counts: Record<string, number> = {};
    responses.forEach((r) => {
      const v = r[q.id];
      if (v == null) return;
      counts[String(v)] = (counts[String(v)] || 0) + 1;
    });
    const data = Object.entries(counts).map(([name, value]) => ({ name, value }));
    return {
      tooltip: commonTooltip,
      color: [baseColor, '#828fff', '#a5a4ff', '#c8c7ff', '#3b82f6', '#06b6d4', '#8b5cf6'],
      series: [
        {
          type: 'pie',
          radius: ['40%', '70%'],
          avoidLabelOverlap: false,
          itemStyle: { borderRadius: 4, borderColor: '#08090a', borderWidth: 2 },
          label: { color: textColor },
          data,
        },
      ],
    };
  }

  if (q.type === 'multi_choice') {
    const counts: Record<string, number> = {};
    responses.forEach((r) => {
      const arr = Array.isArray(r[q.id]) ? r[q.id] : [];
      arr.forEach((v: string) => {
        counts[String(v)] = (counts[String(v)] || 0) + 1;
      });
    });
    const categories = Object.keys(counts);
    const values = Object.values(counts);
    return {
      tooltip: { trigger: 'axis', backgroundColor: '#191a1b', borderColor: '#ffffff10', textStyle: { color: textColor } },
      grid: commonGrid,
      xAxis: {
        type: 'category',
        data: categories,
        axisLine: { lineStyle: { color: axisColor } },
        axisLabel: { color: textColor, interval: 0, rotate: categories.length > 4 ? 30 : 0 },
      },
      yAxis: {
        type: 'value',
        axisLine: { lineStyle: { color: axisColor } },
        axisLabel: { color: textColor },
        splitLine: { lineStyle: { color: '#ffffff08' } },
      },
      series: [
        {
          type: 'bar',
          data: values,
          itemStyle: { color: baseColor, borderRadius: [4, 4, 0, 0] },
        },
      ],
    };
  }

  if (q.type === 'nps') {
    const dist: Record<number, number> = {};
    for (let i = 0; i <= 10; i++) dist[i] = 0;
    responses.forEach((r) => {
      const v = Number(r[q.id]);
      if (!isNaN(v) && v >= 0 && v <= 10) {
        dist[v] = (dist[v] || 0) + 1;
      }
    });
    const categories = Object.keys(dist).map((k) => k);
    const values = Object.values(dist);
    return {
      tooltip: { trigger: 'axis', backgroundColor: '#191a1b', borderColor: '#ffffff10', textStyle: { color: textColor } },
      grid: commonGrid,
      xAxis: {
        type: 'category',
        data: categories,
        axisLine: { lineStyle: { color: axisColor } },
        axisLabel: { color: textColor },
      },
      yAxis: {
        type: 'value',
        axisLine: { lineStyle: { color: axisColor } },
        axisLabel: { color: textColor },
        splitLine: { lineStyle: { color: '#ffffff08' } },
      },
      series: [
        {
          type: 'bar',
          data: values,
          itemStyle: {
            color: (params: any) => {
              const val = Number(params.name);
              if (val <= 6) return '#ef4444';
              if (val <= 8) return '#f59e0b';
              return '#10b981';
            },
            borderRadius: [4, 4, 0, 0],
          },
        },
      ],
    };
  }

  if (q.type === 'text') {
    const texts = responses
      .map((r) => String(r[q.id] || '').trim())
      .filter((t) => t.length > 0);
    const wordCounts: Record<string, number> = {};
    texts.forEach((t) => {
      const words = t.split(/[\s,，.。!！?？;；:：""''（）()\[\]【】]+/).filter((w) => w.length >= 2);
      words.forEach((w) => {
        wordCounts[w] = (wordCounts[w] || 0) + 1;
      });
    });
    const sorted = Object.entries(wordCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 15);
    const categories = sorted.map(([k]) => k);
    const values = sorted.map(([, v]) => v);
    return {
      tooltip: { trigger: 'axis', backgroundColor: '#191a1b', borderColor: '#ffffff10', textStyle: { color: textColor } },
      grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
      xAxis: {
        type: 'value',
        axisLine: { lineStyle: { color: axisColor } },
        axisLabel: { color: textColor },
        splitLine: { lineStyle: { color: '#ffffff08' } },
      },
      yAxis: {
        type: 'category',
        data: categories,
        axisLine: { lineStyle: { color: axisColor } },
        axisLabel: { color: textColor },
        inverse: true,
      },
      series: [
        {
          type: 'bar',
          data: values,
          itemStyle: { color: baseColor, borderRadius: [0, 4, 4, 0] },
        },
      ],
    };
  }

  return {};
}
