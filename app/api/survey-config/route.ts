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

    const row = db.prepare('SELECT config FROM published_surveys WHERE projectId = ?').get(projectId) as
      | { config: string }
      | undefined;

    if (!row) {
      return new Response(JSON.stringify({ error: 'Survey not published' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new Response(row.config, {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message || 'Failed to load survey' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
