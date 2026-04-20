import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { idbStorage } from '@/lib/zustand-idb-storage';
import { generateId } from '@/lib/id';
import type { Project, ProjectStatus, Asset, ChatMessage } from '@/types';

interface ProjectState {
  projects: Project[];
  currentProjectId: string | null;
  createProject: (name: string, firstUserMessage?: string) => Project;
  setProjects: (projects: Project[]) => void;
  setCurrentProject: (id: string | null) => void;
  updateProject: (id: string, updater: (p: Project) => Project) => void;
  deleteProject: (id: string) => void;
  getProjectById: (id: string) => Project | undefined;
  addAsset: (projectId: string, asset: Asset) => void;
  updateAsset: (projectId: string, assetId: string, updater: (a: Asset) => Asset) => void;
  setAssetStatus: (projectId: string, assetId: string, status: Asset['status']) => void;
  cloneAsset: (projectId: string, assetId: string) => Asset | undefined;
  dedupeName: (name: string) => string;
}

const onboardingGreeting = `我是您的 AI 访谈助手。我能帮您创建什么？

• 创建访谈大纲和问题
• 定义目标受众和场景
• 设计访谈流程和结构
• 优化和完善访谈问题
• 生成个性化访谈指南

请告诉我您当前的研究主题或遇到的问题，我会先理解您的需求，再帮您一步步完善方案。`;

export const useProjectStore = create<ProjectState>()(
  persist(
    (set, get) => ({
      projects: [],
      currentProjectId: null,

      dedupeName: (name: string) => {
        const { projects } = get();
        const exists = (n: string) => projects.some((p) => p.name === n);
        if (!exists(name)) return name;
        let idx = 2;
        while (exists(`${name} (${idx})`)) idx++;
        return `${name} (${idx})`;
      },

      createProject: (name: string, firstUserMessage?: string) => {
        const uniqueName = get().dedupeName(name || '未命名项目');
        const initialMessages: ChatMessage[] = firstUserMessage
          ? [
              {
                id: generateId(),
                role: 'user',
                content: firstUserMessage,
                timestamp: Date.now(),
              },
            ]
          : [
              {
                id: generateId(),
                role: 'assistant',
                content: onboardingGreeting,
                timestamp: Date.now(),
                smartActions: [
                  { id: 'sample-1', label: '创建访谈大纲和问题', intent: 'quick_input', payload: { text: '我想创建一份访谈大纲' } },
                  { id: 'sample-2', label: '定义目标受众和场景', intent: 'quick_input', payload: { text: '我需要定义目标受众和场景' } },
                  { id: 'sample-3', label: '设计访谈流程和结构', intent: 'quick_input', payload: { text: '我想设计访谈流程和结构' } },
                ],
              },
            ];
        const project: Project = {
          id: generateId(),
          name: uniqueName,
          status: 'draft',
          createdAt: Date.now(),
          updatedAt: Date.now(),
          assets: [],
          messages: initialMessages,
          stage: 'kickoff',
        };
        set((state) => ({
          projects: [project, ...state.projects],
          currentProjectId: project.id,
        }));
        return project;
      },

      setProjects: (projects) => set({ projects }),

      setCurrentProject: (id) => set({ currentProjectId: id }),

      updateProject: (id, updater) =>
        set((state) => ({
          projects: state.projects.map((p) =>
            p.id === id ? updater({ ...p, updatedAt: Date.now() }) : p
          ),
        })),

      deleteProject: (id) =>
        set((state) => ({
          projects: state.projects.filter((p) => p.id !== id),
          currentProjectId:
            state.currentProjectId === id ? null : state.currentProjectId,
        })),

      getProjectById: (id) => get().projects.find((p) => p.id === id),

      addAsset: (projectId, asset) =>
        set((state) => ({
          projects: state.projects.map((p) =>
            p.id === projectId
              ? {
                  ...p,
                  assets: [...p.assets, { ...asset, status: asset.status ?? 'draft', version: asset.version ?? 1 }],
                  currentAssetId: asset.id,
                  updatedAt: Date.now(),
                }
              : p
          ),
        })),

      updateAsset: (projectId, assetId, updater) =>
        set((state) => ({
          projects: state.projects.map((p) =>
            p.id === projectId
              ? {
                  ...p,
                  assets: p.assets.map((a) =>
                    a.id === assetId ? updater({ ...a, updatedAt: Date.now() }) : a
                  ),
                  updatedAt: Date.now(),
                }
              : p
          ),
        })),

      setAssetStatus: (projectId, assetId, status) =>
        set((state) => ({
          projects: state.projects.map((p) =>
            p.id === projectId
              ? {
                  ...p,
                  assets: p.assets.map((a) =>
                    a.id === assetId ? { ...a, status, updatedAt: Date.now() } : a
                  ),
                  updatedAt: Date.now(),
                }
              : p
          ),
        })),

      cloneAsset: (projectId, assetId) => {
        const p = get().getProjectById(projectId);
        const asset = p?.assets.find((a) => a.id === assetId);
        if (!asset) return undefined;
        const cloned: Asset = {
          ...asset,
          id: generateId(),
          status: 'draft',
          version: asset.version + 1,
          parentAssetId: asset.id,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        get().addAsset(projectId, cloned);
        return cloned;
      },
    }),
    {
      name: 'insightai-projects',
      storage: createJSONStorage(() => idbStorage),
      version: 1,
      migrate: (persistedState: any) => {
        if (!persistedState || !Array.isArray(persistedState.projects)) {
          return persistedState;
        }
        const projects = persistedState.projects.map((p: any) => ({
          ...p,
          assets: (p.assets || []).map((a: any) => ({
            ...a,
            status: a.status ?? 'draft',
            version: a.version ?? 1,
          })),
        }));
        return { ...persistedState, projects };
      },
    }
  )
);
