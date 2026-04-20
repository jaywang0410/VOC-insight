import { BaseAgent, type AgentRequest } from './base-agent';
import type { ChatMessage } from '@/types';
import { formatProjectContextForPrompt } from '@/services/ai/context/project-context';

export class QuestionnaireAgent extends BaseAgent {
  name = 'questionnaire';

  buildMessages(request: AgentRequest): ChatMessage[] {
    const projectContextSuffix = request.projectContext
      ? formatProjectContextForPrompt(request.projectContext)
      : '';

    const promptContent = `你是一位问卷设计专家。请基于以下已确认的调研方案，设计一份结构化问卷。${projectContextSuffix}

任务要求：
1. 问卷必须包含：标题、导语、筛选题、主体量表/题目、结束语。
2. 主体题目建议 10-20 题，覆盖方案中的核心研究问题。
3. 每道题需注明题型（单选/多选/量表/开放），并给出选项或评分维度。
4. 输出为 Markdown 格式，结构如下：

## 问卷标题

### 导语
...

### 筛选题
...

### 主体题目
1. ...（单选）
   - A. ...
   - B. ...
2. ...（量表 1-5分）
   - 1 = 非常不同意
   - ...

### 结束语
...

对话记录：
${request.messages.map((m) => `${m.role}: ${m.content}`).join('\n')}`;

    const systemMsg: ChatMessage = {
      id: 'system',
      role: 'system',
      content: '你是一位资深的问卷设计专家，擅长将调研方案转化为可执行的结构化问卷。',
      timestamp: Date.now(),
    };

    return [
      systemMsg,
      ...request.messages,
      {
        id: 'questionnaire-trigger',
        role: 'user',
        content: promptContent,
        timestamp: Date.now(),
      },
    ];
  }
}
