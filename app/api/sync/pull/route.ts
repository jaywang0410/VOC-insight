import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { verifyToken } from '@/lib/auth';

function getToken(req: NextRequest): string | null {
  const cookie = req.headers.get('cookie') || '';
  const match = cookie.match(/token=([^;]+)/);
  return match ? match[1] : null;
}

export async function GET(req: NextRequest) {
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

    const rows = db
      .prepare('SELECT id, payload, updatedAt, createdAt FROM user_projects WHERE userId = ?')
      .all(payload.userId) as Array<{ id: string; payload: string; updatedAt: number; createdAt: number }>;

    const projects = rows.map((r) => {
      const p = JSON.parse(r.payload);
      return { ...p, syncId: r.id, syncedAt: r.updatedAt };
    });

    return new Response(JSON.stringify({ projects }), {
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
