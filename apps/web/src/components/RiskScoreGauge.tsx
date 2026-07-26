export function RiskScoreGauge({ score }: { score: number }) {
  const color = score >= 70 ? '#f87171' : score >= 40 ? '#facc15' : '#4ade80';

  return (
    <div className="flex items-center gap-3">
      <div className="relative h-16 w-16">
        <svg viewBox="0 0 36 36" className="h-16 w-16 -rotate-90">
          <circle
            cx="18"
            cy="18"
            r="16"
            fill="none"
            stroke="var(--border)"
            strokeWidth="3"
          />
          <circle
            cx="18"
            cy="18"
            r="16"
            fill="none"
            stroke={color}
            strokeWidth="3"
            strokeDasharray={`${(score / 100) * 100.5} 100.5`}
            strokeLinecap="round"
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-sm font-semibold">
          {score}
        </span>
      </div>
      <div>
        <p className="font-medium">Risk Score</p>
        <p className="text-xs text-[var(--muted)]">Higher means riskier to merge</p>
      </div>
    </div>
  );
}
