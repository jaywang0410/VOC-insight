import { useEffect } from 'react';
import type { ChatMessage } from '@/types';

const PREMATURE_END_SIGNALS = [
  '任务已完成',
  '方案已生成',
  '分析结束',
  '到这里就结束了',
  '没有其他问题了',
  '已完成所有步骤',
];

const STAGES_WITH_MORE_WORK: string[] = [
  'plan_confirmed',
  'questionnaire_confirmed',
  'data_collected',
  'analysis_done',
];

function detectPrematureCompletion(
  aiContent: string,
  currentStage?: string
): boolean {
  if (!currentStage) return false;
  const hasMoreWork = STAGES_WITH_MORE_WORK.includes(currentStage);
  const signalsPrematureEnd = PREMATURE_END_SIGNALS.some((s) =>
    aiContent.includes(s)
  );
  return signalsPrematureEnd && hasMoreWork;
}

export function useRalphLoop(
  messages: ChatMessage[],
  currentStage: string | undefined,
  isStreaming: boolean,
  onInjectContinue: () => void
) {
  useEffect(() => {
    if (isStreaming) return;
    const lastAssistant = [...messages]
      .reverse()
      .find((m) => m.role === 'assistant');
    if (!lastAssistant) return;

    if (detectPrematureCompletion(lastAssistant.content, currentStage)) {
      // 延迟一小段时间注入，避免与正在渲染的流冲突
      const timer = setTimeout(() => {
        onInjectContinue();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [messages, currentStage, isStreaming, onInjectContinue]);
}
