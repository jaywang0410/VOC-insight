import { BaseAgent, type AgentRequest } from './base-agent';
import type { ChatMessage, Attachment } from '@/types';
import { buildAnalysisPrompt } from '@/services/ai/prompts';
import { formatProjectContextForPrompt } from '@/services/ai/context/project-context';

export class AnalysisAgent extends BaseAgent {
  name = 'analysis';

  buildMessages(request: AgentRequest): ChatMessage[] {
    const projectContextSuffix = request.projectContext
      ? formatProjectContextForPrompt(request.projectContext)
      : '';

    // Collect ALL attachments from ALL user messages, deduplicated by name
    const seen = new Set<string>();
    const allAttachments: Attachment[] = [];
    for (const msg of request.messages) {
      if (msg.role === 'user' && msg.attachments?.length) {
        for (const a of msg.attachments) {
          if (!seen.has(a.name)) {
            seen.add(a.name);
            allAttachments.push(a);
          }
        }
      }
    }

    let attachmentContext = '';
    if (allAttachments.length > 0) {
      attachmentContext =
        '\n\n【用户上传的数据文件】\n\n' +
        allAttachments
          .map(
            (a: Attachment) =>
              `--- 文件：${a.name} ---\n内容（前4000字符）：\n${a.content.slice(0, 4000)}`
          )
          .join('\n\n');
    }

    const messagesText = request.messages
      .map((m) => {
        let text = `${m.role}: ${m.content}`;
        if (m.role === 'user' && m.attachments?.length) {
          text += `\n[包含附件：${m.attachments.map((a) => a.name).join(', ')}]`;
        }
        return text;
      })
      .join('\n');

    const { system, user } = buildAnalysisPrompt({
      projectContextSuffix,
      messagesText,
    });

    const systemWithData = attachmentContext
      ? `${system}\n\n${attachmentContext}\n\n【指令】如果以上包含数据文件，你必须基于文件中的具体数据进行分析，每个洞察都必须引用文件中的具体位置作为证据。`
      : system;

    const systemMsg: ChatMessage = {
      id: 'system',
      role: 'system',
      content: systemWithData,
      timestamp: Date.now(),
    };

    return [systemMsg, ...request.messages];
  }
}
