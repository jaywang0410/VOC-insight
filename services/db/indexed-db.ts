import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Project, UserSettings } from '@/types';

interface InsightDB extends DBSchema {
  projects: {
    key: string;
    value: Project;
    indexes: { 'by-updated': number };
  };
  settings: {
    key: string;
    value: UserSettings;
  };
}

const DB_NAME = 'insight-ai';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<InsightDB>> | null = null;

function getDB(): Promise<IDBPDatabase<InsightDB>> {
  if (!dbPromise) {
    dbPromise = openDB<InsightDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('projects')) {
          const projectStore = db.createObjectStore('projects', { keyPath: 'id' });
          projectStore.createIndex('by-updated', 'updatedAt');
        }
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings');
        }
      },
    });
  }
  return dbPromise;
}

export async function getAllProjects(): Promise<Project[]> {
  const db = await getDB();
  return db.getAllFromIndex('projects', 'by-updated');
}

export async function getProjectById(id: string): Promise<Project | undefined> {
  const db = await getDB();
  return db.get('projects', id);
}

export async function saveProject(project: Project): Promise<void> {
  const db = await getDB();
  await db.put('projects', project);
}

export async function deleteProject(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('projects', id);
}

export async function getSettings(): Promise<UserSettings | undefined> {
  const db = await getDB();
  return db.get('settings', 'user');
}

export async function saveSettings(settings: UserSettings): Promise<void> {
  const db = await getDB();
  await db.put('settings', settings, 'user');
}

export async function migrateFromLocalStorage(): Promise<boolean> {
  try {
    const raw = localStorage.getItem('insightai-projects');
    if (!raw) return false;

    const parsed = JSON.parse(raw);
    const projects: Project[] = parsed.state?.projects || [];

    const db = await getDB();
    const tx = db.transaction('projects', 'readwrite');
    for (const project of projects) {
      await tx.store.put(project);
    }
    await tx.done;

    localStorage.removeItem('insightai-projects');
    return true;
  } catch {
    return false;
  }
}
