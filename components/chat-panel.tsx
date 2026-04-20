'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { useProjectStore } from '@/stores/project-store';
import { useChatStream } from '@/hooks/use-chat-stream';
import { useFileUpload } from '@/hooks/use-file-upload';
import { useAutoRespond } from '@/hooks/use-auto-respond';
import { useRalphLoop } from './chat/use-ralph-loop';
import { ChatMessageItem } from './chat/chat-message-item';
import { ChatInput } from './chat/chat-input';
import { generateId } from '@/lib/id';
import { extractSmartActions, detectAssetType } from '@/lib/ai/smart-actions';
import type { ChatMessage, SmartAction, Asset } from '@/types';

export function ChatPanel({ projectId }: { projectId: string }) {
  const project = useProjectStore((s) => s.getProjectById(projectId));
  const updateProject = useProjectStore((s) => s.updateProject);
  const addAsset = useProjectStore((s) => s.addAsset);
  const setAssetStatus = useProjectStore((s) => s.setAssetStatus);
  const { isStreaming, streamingContent, startStream } = useChatStream(projectId);
  const { uploading, handleFileSelect } = useFileUpload(projectId);
  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [project?.messages, streamingContent]);

  const handleStreamComplete = useCallback((
    cleanedContent: string,
    rawContent: string,
    intent: string
  ) => {
    const assistantMsg: ChatMessage = {
      id: generateId(),
      role: 'assistant',
      content: cleanedContent,
      timestamp: Date.now(),
      smartActions: extractSmartActions(rawContent, project),
    };

    const generatedType = detectAssetType(rawContent);

    updateProject(projectId, (p) => {
      const newMessages = [...p.messages, assistantMsg];
      let stage = p.stage;
      let pendingTab = p.pendingTab;
      if (generatedType === 'plan') stage = 'plan_generated';
      else if (generatedType === 'questionnaire') stage = 'questionnaire_generated';
      else if (generatedType === 'analysis') stage = 'analysis_done';
      else if (generatedType === 'report') {
        stage = 'report_done';
        pendingTab = 'report';
      }
      return { ...p, messages: newMessages, stage, pendingTab };
    });

    if (generatedType) {
      const titles: Record<Asset['type'], string> = {
        chat: '对话记录', plan: '调研方案', questionnaire: '问卷',
        interview_guide: '访谈提纲', data: '数据', analysis: '分析',
        report: '研究报告', note: '笔记',
      };
      addAsset(projectId, {
        id: generateId(),
        type: generatedType,
        title: titles[generatedType],
        content: cleanedContent,
        status: 'draft',
        version: 1,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    }
  }, [projectId, project, updateProject, addAsset]);

  const streamAssistantResponse = useCallback(async (messagesToSend: ChatMessage[], intent: string, agent?: string) => {
    try {
      const { content, rawContent } = await startStream(messagesToSend, intent, agent);
      handleStreamComplete(content, rawContent, intent);
    } catch (err: any) {
      const errorMsg: ChatMessage = {
        id: generateId(),
        role: 'assistant',
        content: `抱歉，AI 服务暂时出现了问题：${err.message}。`,
        timestamp: Date.now(),
        smartActions: [{ id: 'retry-last', label: '重试', intent: 'retry_last', payload: { lastIntent: intent } }],
      };
      updateProject(projectId, (p) => ({ ...p, messages: [...p.messages, errorMsg] }));
    }
  }, [startStream, handleStreamComplete, updateProject, projectId]);

  useAutoRespond(projectId, useCallback((msgs, intent) => {
    streamAssistantResponse(msgs, intent);
  }, [streamAssistantResponse]));

  const handleInjectContinue = useCallback(() => {
    const continueMsg: ChatMessage = {
      id: generateId(), role: 'system',
      content: '【Harness 提示】当前阶段还有未完成任务，请继续推进，不要结束。',
      timestamp: Date.now(),
    };
    updateProject(projectId, (p) => ({ ...p, messages: [...p.messages, continueMsg] }));
    setTimeout(() => {
      streamAssistantResponse([...(project?.messages || []), continueMsg], project?.stage || 'general');
    }, 300);
  }, [projectId, project?.messages, project?.stage, updateProject, streamAssistantResponse]);

  useRalphLoop(project?.messages || [], project?.stage, isStreaming, handleInjectContinue);

  const handleSend = useCallback(async (content: string, intent?: string, extraPayload?: object, attachments?: import('@/types').Attachment[]) => {
    if ((!content.trim() && !attachments?.length) || isStreaming) return;

    const userMsg: ChatMessage = {
      id: generateId(), role: 'user', content,
      timestamp: Date.now(), attachments,
    };

    updateProject(projectId, (p) => ({ ...p, messages: [...p.messages, userMsg] }));
    setInput('');

    let effectiveIntent = intent || (project?.stage === 'kickoff' ? 'kickoff' : 'general');
    // Only auto-detect intent if not explicitly provided
    if (!intent) {
      if (attachments?.length) {
        effectiveIntent = 'file_analysis';
      } else {
        const textLower = content.toLowerCase();
        if (textLower.includes('问卷')) effectiveIntent = 'questionnaire';
        else if (textLower.includes('访谈') || textLower.includes('提纲')) effectiveIntent = 'interview';
        else if (textLower.includes('分析') || textLower.includes('洞察')) effectiveIntent = 'analysis';
        else if (textLower.includes('报告')) effectiveIntent = 'report';
        else if (textLower.includes('方案')) effectiveIntent = 'plan';
      }
    }

    setTimeout(() => {
      streamAssistantResponse([...(project?.messages || []), userMsg], effectiveIntent);
    }, 50);
  }, [projectId, project, isStreaming, updateProject, streamAssistantResponse]);

  const handleFileChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    await handleFileSelect(file, (msgs) => {
      // Auto-navigate to report tab and trigger full insight report
      updateProject(projectId, (p) => ({ ...p, pendingTab: 'report' }));
      streamAssistantResponse(msgs, 'report', 'report');
    });
  }, [handleFileSelect, streamAssistantResponse, updateProject, projectId]);

  const onActionClick = useCallback((action: SmartAction) => {
    const getLatestDraft = (type?: Asset['type']) => {
      const p = useProjectStore.getState().getProjectById(projectId);
      const drafts = p?.assets.filter((a) => a.status === 'draft' && (!type || a.type === type));
      return drafts?.sort((a, b) => b.createdAt - a.createdAt)[0];
    };

    const intentMap: Record<Asset['type'], string> = {
      chat: 'general', plan: 'plan', questionnaire: 'questionnaire',
      interview_guide: 'interview', data: 'general', analysis: 'analysis',
      report: 'report', note: 'general',
    };

    switch (action.intent) {
      case 'set_depth_medium':
        updateProject(projectId, (p) => ({ ...p, depth: 'medium' }));
        handleSend('我选择中等深度。', 'kickoff');
        break;
      case 'set_depth_deep':
        updateProject(projectId, (p) => ({ ...p, depth: 'deep' }));
        handleSend('我选择非常深度。', 'kickoff');
        break;
      case 'confirm_plan': {
        updateProject(projectId, (p) => ({ ...p, stage: 'plan_confirmed' }));
        const plan = getLatestDraft('plan');
        if (plan) setAssetStatus(projectId, plan.id, 'confirmed');
        handleSend('确认方案，请继续。', 'general');
        break;
      }
      case 'regen_plan':
        handleSend('请重新生成调研方案。', 'plan');
        break;
      case 'generate_questionnaire':
        handleSend('请基于已确认的方案生成问卷。', 'questionnaire');
        break;
      case 'generate_interview':
        handleSend('请基于已确认的方案生成访谈提纲。', 'interview');
        break;
      case 'generate_report': {
        updateProject(projectId, (p) => ({ ...p, stage: 'analysis_done' }));
        // Find the most recent user message with attachments to pass file data to ReportAgent
        const p = useProjectStore.getState().getProjectById(projectId);
        const lastAttachmentMsg = [...(p?.messages || [])]
          .reverse()
          .find((m) => m.role === 'user' && m.attachments && m.attachments.length > 0);
        handleSend(
          '请基于当前数据分析生成洞察报告。',
          'report',
          undefined,
          lastAttachmentMsg?.attachments
        );
        break;
      }
      case 'generate_analysis':
        updateProject(projectId, (p) => ({ ...p, stage: 'data_collected' }));
        handleSend('请基于当前问卷和收集的数据生成数据分析。', 'analysis');
        break;
      case 'confirm_asset': {
        const draft = getLatestDraft();
        if (draft) {
          setAssetStatus(projectId, draft.id, 'confirmed');
          const nextStages: Record<string, string> = {
            questionnaire: 'questionnaire_confirmed', analysis: 'analysis_done', report: 'report_done' };
          if (nextStages[draft.type]) {
            updateProject(projectId, (p) => ({ ...p, stage: nextStages[draft.type] as any }));
          }
        }
        handleSend('确认此版，请继续。', 'general');
        break;
      }
      case 'regen_asset': {
        const draft = getLatestDraft();
        handleSend('请重新生成。', draft ? intentMap[draft.type] : 'general');
        break;
      }
      case 'deep_analysis':
        handleSend('请基于当前大纲进行深入分析。', 'analysis');
        break;
      case 'export_ppt':
        handleSend('请在右侧洞察报告或数据分析页面点击「导出 PPT」按钮进行导出。');
        break;
      case 'retry_last':
        if (action.payload?.lastIntent) {
          const p = useProjectStore.getState().getProjectById(projectId);
          streamAssistantResponse(p?.messages || [], action.payload.lastIntent as string);
        }
        break;
      case 'quick_plan':
      case 'quick_input':
      case 'suggestion':
        if (action.payload?.text) handleSend(action.payload.text as string, action.intent === 'quick_plan' ? 'quick_plan' : undefined);
        else handleSend(action.label);
        break;
      default:
        handleSend(action.label);
    }
  }, [projectId, updateProject, setAssetStatus, handleSend, streamAssistantResponse]);

  const messages = project?.messages || [];

  return (
    <div className="flex h-full flex-col border-r border-white/[0.08] bg-[#0f1011]">
      <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto p-4">
        {messages.map((msg) => (
          <ChatMessageItem key={msg.id} message={msg} isStreaming={isStreaming} onActionClick={onActionClick} />
        ))}
        {isStreaming && (
          <div className="flex flex-col items-start">
            <div className="max-w-[90%] rounded-lg border border-white/[0.08] bg-[#191a1b] px-4 py-3 text-[14px] leading-relaxed text-[#d0d6e0] whitespace-pre-wrap">
              {streamingContent}
              <span className="ml-1 inline-block h-4 w-1 animate-pulse bg-[#7170ff]" />
            </div>
          </div>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".txt,.md,.csv,.json,.docx,.xlsx,.pdf"
        aria-label="上传文件"
        className="hidden"
        onChange={handleFileChange}
      />
      <ChatInput
        input={input}
        onInputChange={setInput}
        onSend={() => handleSend(input)}
        onFileSelect={() => fileInputRef.current?.click()}
        isStreaming={isStreaming}
        uploadingFile={uploading}
      />
    </div>
  );
}
