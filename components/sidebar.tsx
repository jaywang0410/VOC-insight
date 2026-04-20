'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FolderKanban, UserCircle, Sparkles, LogOut, UploadCloud, DownloadCloud } from 'lucide-react';
import { useAuthStore } from '@/stores/auth-store';
import { useProjectStore } from '@/stores/project-store';

const navItems = [
  { icon: FolderKanban, label: '研究项目', href: '/' },
];

export function Sidebar() {
  const pathname = usePathname();
  const { user, isLoading, fetchMe, logout } = useAuthStore();
  const projects = useProjectStore((s) => s.projects);
  const setProjects = useProjectStore((s) => s.setProjects);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [syncing, setSyncing] = useState<'push' | 'pull' | null>(null);

  useEffect(() => {
    fetchMe();
  }, []);

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAuthError('');
    const action = authTab === 'login' ? useAuthStore.getState().login : useAuthStore.getState().register;
    const result = await action(email, password);
    if (result.error) {
      setAuthError(result.error);
    } else {
      setShowAuthModal(false);
      setEmail('');
      setPassword('');
      // Auto-pull after login/register
      await handlePull();
    }
  }

  async function handlePush() {
    if (!user || syncing) return;
    setSyncing('push');
    try {
      const res = await fetch('/api/sync/push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ projects }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(`同步失败：${data.error}`);
      } else {
        alert(`已成功同步 ${data.count} 个项目到云端`);
      }
    } catch (err: any) {
      alert(`同步失败：${err.message}`);
    } finally {
      setSyncing(null);
    }
  }

  async function handlePull() {
    if (!user || syncing) return;
    setSyncing('pull');
    try {
      const res = await fetch('/api/sync/pull', { credentials: 'include' });
      const data = await res.json();
      if (!res.ok) {
        alert(`拉取失败：${data.error}`);
      } else {
        const remoteProjects = data.projects || [];
        const localProjects = [...projects];
        const merged: typeof localProjects = [];
        const remoteMap = new Map<string, any>(remoteProjects.map((p: any) => [p.id, p]));
        const localMap = new Map<string, typeof localProjects[0]>(localProjects.map((p) => [p.id, p]));

        Array.from(remoteMap.entries()).forEach(([id, rp]) => {
          const lp = localMap.get(id);
          if (!lp || (rp.updatedAt || 0) > (lp.updatedAt || 0)) {
            merged.push(rp);
          } else {
            merged.push(lp);
          }
        });
        Array.from(localMap.entries()).forEach(([id, lp]) => {
          if (!remoteMap.has(id)) merged.push(lp);
        });

        merged.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        setProjects(merged);
        alert(`已成功拉取并合并 ${remoteProjects.length} 个云端项目`);
      }
    } catch (err: any) {
      alert(`拉取失败：${err.message}`);
    } finally {
      setSyncing(null);
    }
  }

  return (
    <>
      <aside className="fixed left-0 top-0 z-40 flex h-screen w-[240px] flex-col border-r border-white/[0.08] bg-[#0f1011]">
        <div className="flex h-14 items-center gap-2 border-b border-white/[0.08] px-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-white">
            <Sparkles className="h-4 w-4" />
          </div>
          <span className="text-[15px] font-medium text-[#f7f8f8]">InsightAI</span>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {navItems.map((item) => {
            const active = pathname === item.href || (item.href !== '#' && pathname.startsWith(item.href));
            return (
              <Link
                key={item.label}
                href={item.href}
                className={`flex items-center gap-3 rounded-md px-3 py-2 text-[13px] font-medium transition-colors ${
                  active
                    ? 'bg-white/[0.04] text-[#f7f8f8]'
                    : 'text-[#8a8f98] hover:bg-white/[0.02] hover:text-[#d0d6e0]'
                }`}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {user && (
          <div className="border-t border-white/[0.08] px-3 py-2">
            <div className="mb-2 flex items-center gap-2">
              <button
                onClick={handlePush}
                disabled={!!syncing}
                className="flex flex-1 items-center justify-center gap-1 rounded-md border border-white/[0.08] bg-white/[0.02] px-2 py-1.5 text-[11px] text-[#d0d6e0] hover:bg-white/[0.04] disabled:opacity-50"
              >
                {syncing === 'push' ? (
                  <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" />
                ) : (
                  <UploadCloud className="h-3 w-3" />
                )}
                同步到云端
              </button>
              <button
                onClick={handlePull}
                disabled={!!syncing}
                className="flex flex-1 items-center justify-center gap-1 rounded-md border border-white/[0.08] bg-white/[0.02] px-2 py-1.5 text-[11px] text-[#d0d6e0] hover:bg-white/[0.04] disabled:opacity-50"
              >
                {syncing === 'pull' ? (
                  <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" />
                ) : (
                  <DownloadCloud className="h-3 w-3" />
                )}
                拉取云端
              </button>
            </div>
          </div>
        )}

        <div className="border-t border-white/[0.08] p-3">
          {!isLoading && !user ? (
            <button
              onClick={() => setShowAuthModal(true)}
              className="flex w-full items-center gap-3 rounded-md border border-white/[0.08] bg-white/[0.02] px-3 py-2 text-[13px] font-medium text-[#d0d6e0] hover:bg-white/[0.04]"
            >
              <UserCircle className="h-4 w-4" />
              登录 / 注册
            </button>
          ) : (
            <div className="flex items-center justify-between rounded-md px-3 py-2">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/[0.04] text-[#8a8f98]">
                  <UserCircle className="h-4 w-4" />
                </div>
                <div className="flex flex-col">
                  <span className="text-[13px] font-medium text-[#f7f8f8]">
                    {user?.email.split('@')[0]}
                  </span>
                  <span className="text-[11px] text-[#62666d]">{user?.email}</span>
                </div>
              </div>
              <button
                onClick={logout}
                title="退出登录"
                className="text-[#8a8f98] hover:text-[#d0d6e0]"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </aside>

      {showAuthModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-[360px] rounded-xl border border-white/[0.08] bg-[#191a1b] p-5">
            <div className="mb-4 flex items-center gap-3 border-b border-white/[0.08] pb-3">
              <button
                onClick={() => { setAuthTab('login'); setAuthError(''); }}
                className={`text-[14px] font-medium ${authTab === 'login' ? 'text-[#f7f8f8]' : 'text-[#62666d]'}`}
              >
                登录
              </button>
              <button
                onClick={() => { setAuthTab('register'); setAuthError(''); }}
                className={`text-[14px] font-medium ${authTab === 'register' ? 'text-[#f7f8f8]' : 'text-[#62666d]'}`}
              >
                注册
              </button>
            </div>

            <form onSubmit={handleAuthSubmit} className="space-y-3">
              <div>
                <label className="mb-1 block text-[12px] text-[#8a8f98]">邮箱</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full rounded-md border border-white/[0.08] bg-[#0f1011] px-3 py-2 text-[14px] text-[#f7f8f8] placeholder:text-[#62666d] focus:outline-none"
                  placeholder="your@email.com"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] text-[#8a8f98]">密码</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  className="w-full rounded-md border border-white/[0.08] bg-[#0f1011] px-3 py-2 text-[14px] text-[#f7f8f8] placeholder:text-[#62666d] focus:outline-none"
                  placeholder="至少6位字符"
                />
              </div>

              {authError && (
                <div className="text-[12px] text-red-400">{authError}</div>
              )}

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAuthModal(false)}
                  className="flex-1 rounded-md border border-white/[0.08] bg-white/[0.02] px-3 py-2 text-[13px] text-[#d0d6e0] hover:bg-white/[0.04]"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="flex-1 rounded-md bg-primary px-3 py-2 text-[13px] font-medium text-white hover:bg-[#828fff]"
                >
                  {authTab === 'login' ? '登录' : '注册'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
