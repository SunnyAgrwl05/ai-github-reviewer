import { GitHubLoginButton } from '@/components/GitHubLoginButton';

const features = [
  {
    title: 'AI Pull Request Reviews',
    description: 'Automatic bug detection, security review, and refactoring suggestions on every PR.',
  },
  {
    title: 'README Generator',
    description: 'Generate a polished, professional README from your repository structure in seconds.',
  },
  {
    title: 'Repository Health Score',
    description: 'Track code quality, activity, and contributor health across all your repos.',
  },
];

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col items-center justify-center gap-12 px-6 py-24 text-center">
      <div className="flex flex-col items-center gap-6">
        <span className="rounded-full border border-[var(--border)] bg-[var(--card)] px-4 py-1 text-sm text-[var(--muted)]">
          Powered by Gemini 2.5 Pro
        </span>
        <h1 className="text-4xl font-semibold tracking-tight sm:text-6xl">
          AI GitHub Reviewer
        </h1>
        <p className="max-w-2xl text-lg text-[var(--muted)]">
          Connect your GitHub account and let AI review your pull requests, generate READMEs,
          write issues, and surface repository insights automatically.
        </p>
        <GitHubLoginButton />
      </div>

      <div className="grid w-full grid-cols-1 gap-6 sm:grid-cols-3">
        {features.map((feature) => (
          <div
            key={feature.title}
            className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-6 text-left"
          >
            <h3 className="mb-2 font-medium">{feature.title}</h3>
            <p className="text-sm text-[var(--muted)]">{feature.description}</p>
          </div>
        ))}
      </div>
    </main>
  );
}
