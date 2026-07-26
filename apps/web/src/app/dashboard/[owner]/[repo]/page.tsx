'use client';

import { useQuery } from '@tanstack/react-query';
import { use } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { PullRequestCard } from '@/components/PullRequestCard';
import type { GitHubPullRequest } from '@/types';

export default function RepoDetailPage({
  params,
}: {
  params: Promise<{ owner: string; repo: string }>;
}) {
  const { owner, repo } = use(params);

  const { data: pulls, isLoading } = useQuery<GitHubPullRequest[]>({
    queryKey: ['pulls', owner, repo],
    queryFn: () => api.get<GitHubPullRequest[]>(`/api/repos/${owner}/${repo}/pulls?state=open`),
  });

  return (
    <main className="min-h-screen">
      <section className="mx-auto max-w-4xl px-6 py-10">
        <Link href="/dashboard" className="text-sm text-[var(--muted)] hover:underline">
          ← Back to repositories
        </Link>
        <h1 className="mb-6 mt-2 text-2xl font-semibold">
          {owner}/{repo}
        </h1>
        <h2 className="mb-4 text-lg font-medium text-[var(--muted)]">Open Pull Requests</h2>

        {isLoading && <p className="text-[var(--muted)]">Loading pull requests...</p>}

        {!isLoading && pulls && pulls.length === 0 && (
          <p className="text-[var(--muted)]">No open pull requests in this repository.</p>
        )}

        <div className="flex flex-col gap-3">
          {pulls?.map((pr) => (
            <PullRequestCard key={pr.id} pr={pr} owner={owner} repo={repo} />
          ))}
        </div>
      </section>
    </main>
  );
}
