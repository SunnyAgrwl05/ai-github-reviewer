'use client';

import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { api } from '@/lib/api';
import { Navbar } from '@/components/Navbar';
import { RepoCard } from '@/components/RepoCard';
import type { AuthenticatedUser, GitHubRepo } from '@/types';

export default function DashboardPage() {
  const router = useRouter();

  const {
    data: user,
    isLoading: userLoading,
    isError: userError,
  } = useQuery<AuthenticatedUser>({
    queryKey: ['me'],
    queryFn: () => api.get<AuthenticatedUser>('/api/auth/me'),
    retry: false,
  });

  const { data: repos, isLoading: reposLoading } = useQuery<GitHubRepo[]>({
    queryKey: ['repos'],
    queryFn: () => api.get<GitHubRepo[]>('/api/repos'),
    enabled: Boolean(user),
  });

  useEffect(() => {
    if (userError) {
      router.push('/');
    }
  }, [userError, router]);

  if (userLoading || !user) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-[var(--muted)]">Loading your dashboard...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen">
      <Navbar user={user} />
      <section className="mx-auto max-w-6xl px-6 py-10">
        <h1 className="mb-6 text-2xl font-semibold">Your Repositories</h1>

        {reposLoading && <p className="text-[var(--muted)]">Loading repositories...</p>}

        {!reposLoading && repos && repos.length === 0 && (
          <p className="text-[var(--muted)]">
            No repositories found. Make sure you granted repo access during GitHub login.
          </p>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {repos?.map((repo) => (
            <RepoCard key={repo.id} repo={repo} />
          ))}
        </div>
      </section>
    </main>
  );
}
