import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { verifyPassword, signToken } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, password } = body;

    if (!email || !password) {
      return new Response(JSON.stringify({ error: '邮箱和密码必填' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const user = db.prepare('SELECT id, email, passwordHash FROM users WHERE email = ?').get(email) as
      | { id: string; email: string; passwordHash: string }
      | undefined;

    if (!user || !verifyPassword(password, user.passwordHash)) {
      return new Response(JSON.stringify({ error: '邮箱或密码错误' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const token = signToken({ userId: user.id, email: user.email });

    return new Response(
      JSON.stringify({ user: { id: user.id, email: user.email } }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Set-Cookie': `token=${token}; Path=/; HttpOnly; Max-Age=${60 * 60 * 24 * 7}; SameSite=Lax`,
        },
      }
    );
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message || '登录失败' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
