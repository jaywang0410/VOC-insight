import type { StateStorage } from 'zustand/middleware';
import {
  getAllProjects,
  saveProject,
  deleteProject,
  migrateFromLocalStorage,
} from '@/services/db/indexed-db';
import type { Project } from '@/types';

interface PersistedState {
  projects: Project[];
  currentProjectId: string | null;
}

let migrated = false;

export const idbStorage: StateStorage = {
  getItem: async (name) => {
    if (!migrated) {
      await migrateFromLocalStorage();
      migrated = true;
    }

    try {
      if (name === 'insightai-projects') {
        const projects = await getAllProjects();
        const state: PersistedState = {
          projects,
          currentProjectId: projects.length > 0 ? projects[0].id : null,
        };
        return JSON.stringify({ state, version: 1 });
      }
      return null;
    } catch (err) {
      console.error('[idbStorage] getItem failed:', err);
      return null;
    }
  },

  setItem: async (name, value) => {
    if (name !== 'insightai-projects') return;
    try {
      const parsed = JSON.parse(value) as { state: PersistedState };
      const { projects } = parsed.state;
      for (const project of projects) {
        await saveProject(project);
      }
    } catch (err) {
      console.error('[idbStorage] setItem failed:', err);
    }
  },

  removeItem: async (name) => {
    if (name !== 'insightai-projects') return;
    try {
      const projects = await getAllProjects();
      for (const project of projects) {
        await deleteProject(project.id);
      }
    } catch (err) {
      console.error('[idbStorage] removeItem failed:', err);
    }
  },
};
