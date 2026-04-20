import { NextRequest } from 'next/server';
import { db } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get('projectId');
    if (!projectId) {
      return new Response(JSON.stringify({ error: 'Missing projectId' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const rows = db
      .prepare('SELECT id, answers, createdAt FROM survey_responses WHERE projectId = ? ORDER BY createdAt DESC')
      .all(projectId) as Array<{ id: string; answers: string; createdAt: number }>;

    const responses = rows.map((r) => ({
      id: r.id,
      answers: JSON.parse(r.answers),
      createdAt: r.createdAt,
    }));

    return new Response(JSON.stringify({ responses }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message || 'Failed to load responses' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
