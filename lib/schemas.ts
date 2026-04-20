import { z } from 'zod';

export const AttachmentSchema = z.object({
  name: z.string().min(1),
  type: z.string().min(1),
  content: z.string().max(500_000, '单个附件内容不得超过 500KB'),
});

export const ChatMessageSchema = z.object({
  id: z.string().min(1),
  role: z.enum(['user', 'assistant', 'system']),
  content: z.string().max(10_000, '单条消息内容不得超过 10000 字'),
  timestamp: z.number(),
  attachments: z.array(AttachmentSchema).optional(),
  smartActions: z
    .array(
      z.object({
        id: z.string(),
        label: z.string(),
        intent: z.string(),
        payload: z.record(z.string(), z.unknown()).optional(),
      })
    )
    .optional(),
  intent: z.string().optional(),
});

export const ProjectContextSchema = z.object({
  projectId: z.string(),
  summary: z.object({
    goal: z.string(),
    targetAudience: z.string(),
    coreQuestions: z.array(z.string()),
    deliverables: z.array(z.string()),
    constraints: z.string(),
  }),
  confirmedAssets: z.array(
    z.object({
      type: z.enum(['chat', 'plan', 'questionnaire', 'interview_guide', 'data', 'analysis', 'report', 'note']),
      assetId: z.string(),
      version: z.number(),
      title: z.string(),
      content: z.union([z.string(), z.record(z.string(), z.unknown())]).optional(),
    })
  ),
  currentAgent: z.string(),
});

export const ChatRequestSchema = z.object({
  messages: z.array(ChatMessageSchema).min(1, 'messages 不能为空'),
  intent: z.string().optional(),
  agent: z.string().optional(),
  projectId: z.string().min(1).optional(),
  depth: z.enum(['medium', 'deep']).optional(),
  projectContext: ProjectContextSchema.optional(),
});

export type ChatRequestInput = z.infer<typeof ChatRequestSchema>;
