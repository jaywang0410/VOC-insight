import type { AIProvider } from './provider';
import type { ChatMessage } from '@/types';

export class MockProvider implements AIProvider {
  name = 'mock';

  async sendChatStream({
    messages,
  }: {
    messages: ChatMessage[];
    temperature?: number;
  }): Promise<ReadableStream> {
    const lastUser = messages.filter((m) => m.role === 'user').pop();
    const content = lastUser?.content || '';

    let responseText = '';

    if (content.includes('调研方案') || content.includes('plan')) {
      responseText = `好的，我已经为你设计了一份调研方案：

## 调研方案

### 1. 研究背景与目标
深入了解目标用户群体的核心痛点与需求，为产品决策提供数据支持。

### 2. 研究方法
- **用户访谈**：计划访谈 8-12 位目标用户
- **问卷调研**：覆盖 200+ 样本量
- **竞品分析**：对比 3-5 款主流竞品

### 3. 关键问题
1. 用户当前的主要替代方案是什么？
2. 使用场景中的核心痛点有哪些？
3. 对理想解决方案的期望优先级如何？

### 4. 时间规划
- 第 1 周：方案确认与受访者招募
- 第 2-3 周：执行访谈与问卷投放
- 第 4 周：数据分析与报告输出

你可以点击「确认方案」继续，或选择「重新生成」调整方向。`;
    } else if (content.includes('深度')) {
      responseText = `收到，我会按照你选择的深度来进行调研立项。

为了设计一份更精准的方案，我想先确认几个关键问题：

1. 你的目标用户群体主要是谁？（年龄段、职业、使用场景等）
2. 目前用户主要通过什么方式解决这个问题？
3. 你做这个调研的最终决策目标是什么？（验证需求、优化功能、还是制定战略？）

请尽量详细回答，这会影响方案的质量。`;
    } else if (content.includes('确认方案')) {
      responseText = `方案已确认！接下来我们可以开始：

1. 设计访谈大纲与问卷
2. 招募目标受访者
3. 执行调研并实时整理发现

你想先从哪一步开始？或者你可以直接告诉我你已有的材料，我来帮你梳理。`;
    } else {
      responseText = `明白了，你的输入我已经记录。接下来我会基于这些信息继续完善调研方案，或者你可以补充更多细节。`;
    }

    const encoder = new TextEncoder();
    const chunks = responseText.split('');

    return new ReadableStream({
      start(controller) {
        let i = 0;
        function push() {
          if (i >= chunks.length) {
            controller.close();
            return;
          }
          const batch = chunks.slice(i, i + 3).join('');
          i += 3;
          const sseData = `data: ${JSON.stringify({
            choices: [{ delta: { content: batch } }],
          })}\n\n`;
          controller.enqueue(encoder.encode(sseData));
          setTimeout(push, 30);
        }
        push();
      },
    });
  }
}
