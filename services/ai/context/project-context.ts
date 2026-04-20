import type { Project, ProjectContext } from '@/types';

function extractSummary(project: Project): ProjectContext['summary'] {
  const firstUserMsg = project.messages.find((m) => m.role === 'user');
  const confirmedPlan = project.assets.find((a) => a.type === 'plan' && a.status === 'confirmed');

  // Extract goal from first user message or project name
  const goal = firstUserMsg?.content?.slice(0, 300) || project.name || '';

  // Extract target audience from conversation or plan
  let targetAudience = '';
  const audiencePatterns = [/目标人群[：:]\s*(.+)/, /受众[：:]\s*(.+)/, /面向[：:]\s*(.+)/, /用户群体[：:]\s*(.+)/];
  for (const msg of project.messages) {
    for (const pattern of audiencePatterns) {
      const match = msg.content.match(pattern);
      if (match) {
        targetAudience = match[1].trim().slice(0, 200);
        break;
      }
    }
    if (targetAudience) break;
  }
  if (!targetAudience && typeof confirmedPlan?.content === 'string') {
    const match = confirmedPlan.content.match(/目标人群[：:]\s*(.+)/m);
    if (match) targetAudience = match[1].trim().slice(0, 200);
  }

  // Extract core questions from plan
  const coreQuestions: string[] = [];
  if (typeof confirmedPlan?.content === 'string') {
    const questionMatch = confirmedPlan.content.match(/核心研究问题[\s\S]*?(?=###|$)/);
    if (questionMatch) {
      const lines = questionMatch[0].split('\n').filter((l) => l.trim().startsWith('-') || l.trim().match(/^\d+\./));
      coreQuestions.push(...lines.map((l) => l.replace(/^[-\d.\s]+/, '').trim()).filter(Boolean).slice(0, 5));
    }
  }

  // Extract deliverables from plan
  const deliverables: string[] = [];
  if (typeof confirmedPlan?.content === 'string') {
    const deliverablesMatch = confirmedPlan.content.match(/预期产出[\s\S]*?(?=###|$)/);
    if (deliverablesMatch) {
      const lines = deliverablesMatch[0].split('\n').filter((l) => l.trim().startsWith('-') || l.trim().match(/^\d+\./));
      deliverables.push(...lines.map((l) => l.replace(/^[-\d.\s]+/, '').trim()).filter(Boolean).slice(0, 5));
    }
  }

  return {
    goal,
    targetAudience,
    coreQuestions,
    deliverables,
    constraints: '',
  };
}

export function buildProjectContext(project: Project): ProjectContext {
  const confirmedAssets = project.assets
    .filter((a) => a.status === 'confirmed')
    .map((a) => ({
      type: a.type,
      assetId: a.id,
      version: a.version,
      title: a.title,
      content: typeof a.content === 'string' ? a.content : a.content,
    }));

  return {
    projectId: project.id,
    summary: extractSummary(project),
    confirmedAssets,
    currentAgent: 'intention',
  };
}

export function formatProjectContextForPrompt(context: ProjectContext): string {
  const parts: string[] = [];

  // Summary section
  const { summary } = context;
  if (summary.goal || summary.targetAudience || summary.coreQuestions.length > 0) {
    parts.push('【项目摘要】');
    if (summary.goal) parts.push(`研究目标：${summary.goal}`);
    if (summary.targetAudience) parts.push(`目标人群：${summary.targetAudience}`);
    if (summary.coreQuestions.length > 0) parts.push(`核心问题：\n${summary.coreQuestions.map((q) => `- ${q}`).join('\n')}`);
    parts.push('');
  }

  // Assets section
  const assetSummaries = context.confirmedAssets
    .map(
      (a) =>
        `- [${a.type} v${a.version}] ${a.title}${
          typeof a.content === 'string' ? '\n' + a.content.slice(0, 1000) : ''
        }`
    )
    .join('\n');

  if (assetSummaries) {
    parts.push('【已确认的项目资产】');
    parts.push(assetSummaries);
  }

  // Insight methodology context — always injected, no user selection needed
  parts.push('【分析框架约束】');
  parts.push('本项目默认使用「三段式洞察框架」进行分析：阶段一（用户画像识别）→ 阶段二（情绪动因：痛点/痒点/爽点）→ 阶段三（产品机会：P0/P1/P2）。');
  parts.push('如涉及用户决策链路，需补充「四力分析」视角：推力/拉力/焦虑/惯性。');
  parts.push('所有洞察必须证据锚定，推论与证据分离，禁止"我觉得"式空泛表述。');

  if (parts.length === 0) return '';
  return '\n\n' + parts.join('\n') + '\n';
}
