'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import type { AuthenticatedUser } from '@/types';

export function Navbar({ user }: { user: AuthenticatedUser }) {
  const router = useRouter();

  async function handleLogout() {
    await api.post('/api/auth/logout');
    router.push('/');
    router.refresh();
  }

  return (
    <nav className="flex items-center justify-between border-b border-[var(--border)] px-6 py-4">
      <span className="font-semibold">AI GitHub Reviewer</span>
      <div className="flex items-center gap-3">
        <Image
          src={user.avatarUrl}
          alt={user.username}
          width={32}
          height={32}
          className="rounded-full"
        />
        <span className="text-sm text-[var(--muted)]">{user.displayName}</span>
        <button
          onClick={handleLogout}
          className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm transition-colors hover:bg-[var(--card)]"
        >
          Logout
        </button>
      </div>
    </nav>
  );
}
