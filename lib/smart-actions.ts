import type { SmartAction, Asset, Project } from '@/types';

export function detectAssetType(content: string): Asset['type'] | null {
  // PRIORITY: Report detection must come BEFORE analysis detection
  // because reports contain analysis sections and would be misclassified
  if (
    /^# .*洞察报告/m.test(content) ||
    /^# .*研究报告/m.test(content) ||
    content.includes('## 洞察报告') ||
    content.includes('## 研究报告') ||
    content.includes('## 报告') ||
    (content.includes('执行摘要') && content.includes('用户画像')) ||
    (content.includes('产品机会') && content.includes('痛点'))
  ) {
    return 'report';
  }
  if (content.includes('## 调研方案') || /^# 调研方案/m.test(content)) return 'plan';
  if (content.includes('## 问卷')) return 'questionnaire';
  if (content.includes('## 访谈')) return 'interview_guide';
  if (content.includes('## 分析') || content.includes('## 洞察') || content.includes('## 识别结果') || content.includes('## 分析大纲')) return 'analysis';
  return null;
}

export function extractSmartActions(content: string, project: Project | undefined): SmartAction[] {
  const generatedType = detectAssetType(content);

  if (generatedType === 'plan') {
    return [
      { id: 'confirm-plan', label: '确认方案', intent: 'confirm_plan' },
      { id: 'regen-plan', label: '重新生成', intent: 'regen_plan' },
    ];
  }

  if (generatedType === 'analysis') {
    return [
      { id: 'confirm-asset', label: '确认此版', intent: 'confirm_asset' },
      { id: 'deep-analysis', label: '深入分析', intent: 'deep_analysis' },
      { id: 'regen-asset', label: '重新生成', intent: 'regen_asset' },
    ];
  }

  if (generatedType) {
    return [
      { id: 'confirm-asset', label: '确认此版', intent: 'confirm_asset' },
      { id: 'regen-asset', label: '重新生成', intent: 'regen_asset' },
    ];
  }

  const stage = project?.stage || 'kickoff';
  const hasConfirmedPlan = project?.assets.some((a) => a.type === 'plan' && a.status === 'confirmed');
  const hasConfirmedQuestionnaire = project?.assets.some((a) => a.type === 'questionnaire' && a.status === 'confirmed');
  const hasData = project?.assets.some((a) => a.type === 'data');
  const hasConfirmedAnalysis = project?.assets.some((a) => a.type === 'analysis' && a.status === 'confirmed');
  const hasConfirmedReport = project?.assets.some((a) => a.type === 'report' && a.status === 'confirmed');

  if (hasConfirmedReport) {
    return [
      { id: 'export-ppt', label: '导出 PPT', intent: 'export_ppt' },
      { id: 'regen-report', label: '重新生成', intent: 'regen_asset' },
    ];
  }

  if (hasConfirmedAnalysis) {
    return [
      { id: 'gen-report', label: '生成洞察报告', intent: 'generate_report' },
      { id: 'deep-analysis', label: '深入分析', intent: 'deep_analysis' },
    ];
  }

  if (hasData || stage === 'data_collected') {
    return [{ id: 'gen-analysis', label: '生成数据分析', intent: 'generate_analysis' }];
  }

  if (hasConfirmedQuestionnaire || stage === 'questionnaire_confirmed') {
    return [{ id: 'gen-analysis', label: '生成数据分析', intent: 'generate_analysis' }];
  }

  if (hasConfirmedPlan || stage === 'plan_confirmed') {
    return [
      { id: 'gen-questionnaire', label: '生成问卷', intent: 'generate_questionnaire' },
      { id: 'gen-interview', label: '生成访谈提纲', intent: 'generate_interview' },
    ];
  }

  const suggestions: SmartAction[] = [];
  const match = content.match(/SUGGESTIONS:\s*(.+)/i);
  const assistantCount = project?.messages.filter((m) => m.role === 'assistant').length || 0;
  const isFirstRound = assistantCount === 0;
  if (match) {
    const items = match[1].split('|').map((s) => s.trim()).filter(Boolean);
    items.forEach((item, idx) => {
      const isQuickPlan = /快速生成方案|跳过讨论/.test(item);
      if (isQuickPlan && !isFirstRound) return;
      suggestions.push({
        id: `sugg-${idx}`,
        label: item,
        intent: isQuickPlan ? 'quick_plan' : 'suggestion',
        payload: { text: item },
      });
    });
  }

  if (stage === 'kickoff' && !project?.depth && isFirstRound) {
    const hasDepthSuggestion = suggestions.some(
      (s) => s.label.includes('深度') || s.label.includes('中等') || s.label.includes('非常')
    );
    if (!hasDepthSuggestion) {
      suggestions.push(
        { id: 'depth-medium', label: '中等深度', intent: 'set_depth_medium' },
        { id: 'depth-deep', label: '非常深度', intent: 'set_depth_deep' }
      );
    }
  }

  return suggestions;
}
