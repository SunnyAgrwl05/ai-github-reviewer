import Link from 'next/link';
import type { GitHubRepo } from '@/types';

export function RepoCard({ repo }: { repo: GitHubRepo }) {
  return (
    <Link
      href={`/dashboard/${repo.owner.login}/${repo.name}`}
      className="flex flex-col gap-3 rounded-xl border border-[var(--border)] bg-[var(--card)] p-5 transition-colors hover:border-[var(--accent)]"
    >
      <div className="flex items-center justify-between">
        <h3 className="font-medium">{repo.full_name}</h3>
        {repo.private && (
          <span className="rounded-full border border-[var(--border)] px-2 py-0.5 text-xs text-[var(--muted)]">
            Private
          </span>
        )}
      </div>
      <p className="line-clamp-2 text-sm text-[var(--muted)]">
        {repo.description || 'No description provided.'}
      </p>
      <div className="flex items-center gap-4 text-xs text-[var(--muted)]">
        {repo.language && <span>{repo.language}</span>}
        <span>★ {repo.stargazers_count}</span>
        <span>⑂ {repo.forks_count}</span>
        <span>{repo.open_issues_count} open issues</span>
      </div>
    </Link>
  );
}
