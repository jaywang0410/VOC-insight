import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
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
    const { projectId, config } = body;
    if (!projectId || !config) {
      return new Response(JSON.stringify({ error: 'Missing projectId or config' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const now = Date.now();
    db.prepare(
      'INSERT INTO published_surveys (projectId, config, updatedAt) VALUES (?, ?, ?) ON CONFLICT(projectId) DO UPDATE SET config = excluded.config, updatedAt = excluded.updatedAt'
    ).run(projectId, JSON.stringify(config), now);

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message || 'Publish failed' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
