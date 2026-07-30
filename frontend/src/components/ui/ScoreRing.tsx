import { cn, getScoreColor, getScoreBg } from '../../lib/utils';

interface ScoreRingProps {
  score: number;
  size?: 'sm' | 'md' | 'lg';
  label?: string;
}

export function ScoreRing({ score, size = 'md', label }: ScoreRingProps) {
  const sizes = {
    sm: { ring: 64, stroke: 4, text: 'text-lg' },
    md: { ring: 120, stroke: 6, text: 'text-3xl' },
    lg: { ring: 160, stroke: 8, text: 'text-4xl' },
  };

  const { ring, stroke, text } = sizes[size];
  const radius = (ring - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="flex flex-col items-center gap-2">
      <div className={cn('relative', getScoreBg(score), 'rounded-full p-1 border')}>
        <svg width={ring} height={ring} className="-rotate-90">
          <circle
            cx={ring / 2}
            cy={ring / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={stroke}
            className="text-[var(--color-border)]"
          />
          <circle
            cx={ring / 2}
            cy={ring / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={stroke}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className={cn(getScoreColor(score), 'transition-all duration-1000 ease-out')}
          />
        </svg>
        <div className={cn('absolute inset-0 flex items-center justify-center font-bold', text, getScoreColor(score))}>
          {Math.round(score)}
        </div>
      </div>
      {label && <span className="text-sm text-[var(--color-muted)]">{label}</span>}
    </div>
  );
}
