import { NextRequest } from 'next/server';
import { db, generateId } from '@/lib/db';
import { verifyToken } from '@/lib/auth';

function getToken(req: NextRequest): string | null {
  const cookie = req.headers.get('cookie') || '';
  const match = cookie.match(/token=([^;]+)/);
  return match ? match[1] : null;
}

export async function POST(req: NextRequest) {
  try {
    const token = getToken(req);
    if (!token) {
      return new Response(JSON.stringify({ error: '未登录' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const payload = verifyToken(token);
    if (!payload) {
      return new Response(JSON.stringify({ error: '登录已过期' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const body = await req.json();
    const { projects }: { projects: any[] } = body;
    const now = Date.now();
    const upsert = db.prepare(
      'INSERT INTO user_projects (id, userId, payload, updatedAt, createdAt) VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET payload = excluded.payload, updatedAt = excluded.updatedAt'
    );

    const insert = db.transaction((rows: any[]) => {
      for (const p of rows) {
        const syncId = p.syncId || generateId();
        const { syncId: _sid, syncedAt: _sa, ...cleanProject } = p;
        upsert.run(syncId, payload.userId, JSON.stringify(cleanProject), now, p.createdAt || now);
      }
    });

    insert(projects);

    return new Response(JSON.stringify({ success: true, count: projects.length }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message || '同步失败' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
