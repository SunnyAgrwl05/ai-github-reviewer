import Link from 'next/link';
import Image from 'next/image';
import type { GitHubPullRequest } from '@/types';

export function PullRequestCard({
  pr,
  owner,
  repo,
}: {
  pr: GitHubPullRequest;
  owner: string;
  repo: string;
}) {
  return (
    <Link
      href={`/dashboard/${owner}/${repo}/pulls/${pr.number}`}
      className="flex items-center justify-between gap-4 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 transition-colors hover:border-[var(--accent)]"
    >
      <div className="flex flex-col gap-1">
        <span className="font-medium">
          #{pr.number} {pr.title}
        </span>
        <span className="text-xs text-[var(--muted)]">
          Opened by {pr.user.login} · Updated {new Date(pr.updated_at).toLocaleDateString()}
        </span>
      </div>
      <Image
        src={pr.user.avatar_url}
        alt={pr.user.login}
        width={28}
        height={28}
        className="shrink-0 rounded-full"
      />
    </Link>
  );
}
