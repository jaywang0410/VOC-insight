import Database from 'better-sqlite3';
import { join } from 'path';

const dbPath = process.env.DATABASE_URL?.replace('file:', '') || join(process.cwd(), 'data.db');
export const db = new Database(dbPath);

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    passwordHash TEXT NOT NULL,
    createdAt INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS user_projects (
    id TEXT PRIMARY KEY,
    userId TEXT NOT NULL,
    payload TEXT NOT NULL,
    updatedAt INTEGER NOT NULL,
    createdAt INTEGER NOT NULL,
    FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_user_projects_userId ON user_projects(userId);

  CREATE TABLE IF NOT EXISTS survey_responses (
    id TEXT PRIMARY KEY,
    projectId TEXT NOT NULL,
    answers TEXT NOT NULL,
    createdAt INTEGER NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_survey_responses_projectId ON survey_responses(projectId);

  CREATE TABLE IF NOT EXISTS published_surveys (
    projectId TEXT PRIMARY KEY,
    config TEXT NOT NULL,
    updatedAt INTEGER NOT NULL
  );
`);

export { generateId } from './id';
