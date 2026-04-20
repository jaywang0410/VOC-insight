import { BaseAgent, type AgentRequest } from './base-agent';
import type { ChatMessage, Attachment } from '@/types';
import { buildFileAnalysisPrompt } from '@/services/ai/prompts';

export class FileAnalysisAgent extends BaseAgent {
  name = 'file_analysis';

  buildMessages(request: AgentRequest): ChatMessage[] {
    const messages = request.messages;
    const lastUser = messages.filter((m) => m.role === 'user').pop();
    const attachments = lastUser?.attachments || [];

    let filePrompt = '';
    if (attachments.length > 0) {
      filePrompt = attachments
        .map((a: Attachment) => buildFileAnalysisPrompt(a.name, a.content))
        .join('\n\n---\n\n');
    }

    const systemMsg: ChatMessage = {
      id: 'system',
      role: 'system',
      content: `你是一位资深的数据分析和文档解读专家。你的任务是帮助用户理解上传的文件内容，给出分析大纲和洞察方向。

你必须遵循以下分析原则：
1. 证据锚定：每个关键发现必须标注文件中的具体位置（页码/段落/表格名）。
2. 用户原话锚定：引用受访者原话时，用 > 格式标注，并注明来源位置。
3. 定量+定性交叉：如果文件同时包含统计数据和访谈内容，每个结论必须说明是"定量支撑""定性支撑"还是"双源交叉验证"。
4. 竞争对比框架：分析竞品时，使用"做到了/没做到"的二元对比结构。
5. 决策链路映射：按"认知 → 种草 → 购买"三阶段映射用户在每个阶段的行为和触点。`,
      timestamp: Date.now(),
    };

    if (!filePrompt) {
      return [
        systemMsg,
        ...messages,
        {
          id: 'file-analysis-trigger',
          role: 'user',
          content: '请基于上下文进行分析。',
          timestamp: Date.now(),
        },
      ];
    }

    return [
      systemMsg,
      ...messages.slice(0, -1),
      {
        ...lastUser!,
        content: `${lastUser!.content}\n\n${filePrompt}`,
      },
    ];
  }
}
