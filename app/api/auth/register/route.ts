import { NextRequest } from 'next/server';
import { db, generateId } from '@/lib/db';
import { hashPassword, signToken } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, password } = body;

    if (!email || !password || password.length < 6) {
      return new Response(JSON.stringify({ error: '邮箱和密码必填，密码至少6位' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      return new Response(JSON.stringify({ error: '该邮箱已被注册' }), {
        status: 409,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const userId = generateId();
    const passwordHash = hashPassword(password);
    const now = Date.now();

    db.prepare('INSERT INTO users (id, email, passwordHash, createdAt) VALUES (?, ?, ?, ?)').run(
      userId,
      email,
      passwordHash,
      now
    );

    const token = signToken({ userId, email });

    return new Response(
      JSON.stringify({ user: { id: userId, email } }),
      {
        status: 201,
        headers: {
          'Content-Type': 'application/json',
          'Set-Cookie': `token=${token}; Path=/; HttpOnly; Max-Age=${60 * 60 * 24 * 7}; SameSite=Lax`,
        },
      }
    );
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message || '注册失败' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
