import { NextRequest } from 'next/server';
import { db, generateId } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { projectId, answers } = body;
    if (!projectId || !answers) {
      return new Response(JSON.stringify({ error: 'Missing projectId or answers' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const id = generateId();
    const now = Date.now();
    db.prepare('INSERT INTO survey_responses (id, projectId, answers, createdAt) VALUES (?, ?, ?, ?)').run(
      id,
      projectId,
      JSON.stringify(answers),
      now
    );

    return new Response(JSON.stringify({ success: true, responseId: id }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message || 'Failed to submit' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
