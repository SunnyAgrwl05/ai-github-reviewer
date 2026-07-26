'use client';

import { use } from 'react';
import Link from 'next/link';
import { useMutation } from '@tanstack/react-query';
import { api, ApiError } from '@/lib/api';
import { SeverityBadge } from '@/components/SeverityBadge';
import { RiskScoreGauge } from '@/components/RiskScoreGauge';
import type { PRReview } from '@/types';

export default function PRReviewPage({
  params,
}: {
  params: Promise<{ owner: string; repo: string; prNumber: string }>;
}) {
  const { owner, repo, prNumber } = use(params);

  const {
    mutate: generateReview,
    data: review,
    isPending,
    isError,
    error,
  } = useMutation<PRReview>({
    mutationFn: () =>
      api.post<PRReview>(`/api/ai/review/${owner}/${repo}/${prNumber}`),
  });

  return (
    <main className="min-h-screen">
      <section className="mx-auto max-w-4xl px-6 py-10">
        <Link
          href={`/dashboard/${owner}/${repo}`}
          className="text-sm text-[var(--muted)] hover:underline"
        >
          ← Back to pull requests
        </Link>
        <h1 className="mb-6 mt-2 text-2xl font-semibold">
          {owner}/{repo} · PR #{prNumber}
        </h1>

        {!review && (
          <button
            onClick={() => generateReview()}
            disabled={isPending}
            className="rounded-lg bg-[var(--foreground)] px-5 py-3 font-medium text-[var(--background)] transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {isPending ? 'Analyzing with Gemini...' : 'Generate AI Review'}
          </button>
        )}

        {isError && (
          <p className="mt-4 text-sm text-red-400">
            {error instanceof ApiError ? error.message : 'Something went wrong. Please try again.'}
          </p>
        )}

        {review && (
          <div className="mt-6 flex flex-col gap-6">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-6">
              <RiskScoreGauge score={review.overallRiskScore} />
              <p className="mt-4 text-sm leading-relaxed text-[var(--muted)]">{review.summary}</p>
            </div>

            <div>
              <h2 className="mb-3 text-lg font-medium">
                Findings ({review.findings.length})
              </h2>
              <div className="flex flex-col gap-3">
                {review.findings.length === 0 && (
                  <p className="text-sm text-[var(--muted)]">
                    No issues found — this PR looks clean.
                  </p>
                )}
                {review.findings.map((finding, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4"
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <span className="font-mono text-sm text-[var(--muted)]">
                        {finding.file}
                        {finding.line ? `:${finding.line}` : ''}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs capitalize text-[var(--muted)]">
                          {finding.category}
                        </span>
                        <SeverityBadge severity={finding.severity} />
                      </div>
                    </div>
                    <p className="text-sm">{finding.message}</p>
                    {finding.suggestion && (
                      <p className="mt-2 rounded-lg bg-[var(--background)] p-3 text-sm text-[var(--muted)]">
                        💡 {finding.suggestion}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
