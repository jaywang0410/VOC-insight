export type ProjectStatus = 'draft' | 'active' | 'paused' | 'completed' | 'archived';

export type AssetType =
  | 'chat'
  | 'plan'
  | 'questionnaire'
  | 'interview_guide'
  | 'data'
  | 'analysis'
  | 'report'
  | 'note';

export type AssetStatus = 'draft' | 'confirmed' | 'deprecated';

export interface Attachment {
  name: string;
  type: string;
  content: string;
}

export interface SmartAction {
  id: string;
  label: string;
  intent: string;
  payload?: Record<string, unknown>;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  attachments?: Attachment[];
  smartActions?: SmartAction[];
  intent?: string;
}

export interface Asset {
  id: string;
  type: AssetType;
  title: string;
  content: string | object;
  status: AssetStatus;
  version: number;
  parentAssetId?: string;
  createdAt: number;
  updatedAt: number;
}

export interface Project {
  id: string;
  name: string;
  status: ProjectStatus;
  createdAt: number;
  updatedAt: number;
  currentAssetId?: string;
  assets: Asset[];
  messages: ChatMessage[];
  depth?: 'medium' | 'deep';
  stage?:
    | 'kickoff'
    | 'planning'
    | 'plan_generated'
    | 'plan_confirmed'
    | 'questionnaire_generated'
    | 'questionnaire_confirmed'
    | 'data_collected'
    | 'analysis_done'
    | 'report_done';
  pendingTab?: 'plan' | 'questionnaire' | 'data' | 'analysis' | 'report';
}

export interface ProjectContext {
  projectId: string;
  summary: {
    goal: string;
    targetAudience: string;
    coreQuestions: string[];
    deliverables: string[];
    constraints: string;
  };
  confirmedAssets: Array<{
    type: AssetType;
    assetId: string;
    version: number;
    title: string;
    content?: string | object;
  }>;
  currentAgent: string;
}

export interface UserSettings {
  defaultDepth: 'medium' | 'deep';
  preferredModel: 'moonshot' | 'deepseek' | 'claude';
  reportStyle: 'formal' | 'casual';
}
