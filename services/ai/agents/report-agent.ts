import { BaseAgent, type AgentRequest } from './base-agent';
import type { ChatMessage, Attachment } from '@/types';
import { buildReportPrompt } from '@/services/ai/prompts';
import { formatProjectContextForPrompt } from '@/services/ai/context/project-context';

export class ReportAgent extends BaseAgent {
  name = 'report';

  /**
   * Report generation needs large context to preserve file attachments
   * and long conversation history. Override defaults for 32k model.
   */
  preprocessMessages(params: AgentParams): ChatMessage[] {
    return super.preprocessMessages({
      ...params,
      maxContextChars: 20000,
      maxMessageCount: 40,
    });
  }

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

    // Build attachment context that is injected into the system prompt
    // so file data is ALWAYS present regardless of trigger message structure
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

    // Build messages text with attachment indicators
    const messagesText = request.messages
      .map((m) => {
        let text = `${m.role}: ${m.content}`;
        if (m.role === 'user' && m.attachments?.length) {
          text += `\n[包含附件：${m.attachments.map((a) => a.name).join(', ')}]`;
        }
        return text;
      })
      .join('\n');

    const { system, user } = buildReportPrompt({
      projectContextSuffix,
      messagesText,
    });

    // Inject attachment context directly into system prompt
    // This ensures data is always visible to the model
    const systemWithData = attachmentContext
      ? `${system}\n\n${attachmentContext}\n\n【指令】你必须基于以上上传的数据文件内容进行分析，每个洞察都必须引用文件中的具体数据作为证据。`
      : system;

    const systemMsg: ChatMessage = {
      id: 'system',
      role: 'system',
      content: systemWithData,
      timestamp: Date.now(),
    };

    // Use request.messages directly instead of appending a synthetic trigger
    // to avoid duplicate trigger messages
    return [systemMsg, ...request.messages];
  }
}
