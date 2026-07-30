import { motion } from 'framer-motion';
import { CheckCircle, XCircle, Lightbulb, TrendingUp } from 'lucide-react';
import { Card, CardHeader, CardTitle } from '../ui/Card';
import { ScoreRing } from '../ui/ScoreRing';
import type { Analysis } from '../../types';
import { cn, getScoreColor } from '../../lib/utils';

interface AnalysisResultsProps {
  analysis: Analysis;
}

export function AnalysisResults({ analysis }: AnalysisResultsProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1 flex flex-col items-center justify-center">
          <ScoreRing score={analysis.ats_score} size="lg" label="ATS Score" />
          {analysis.ai_summary && (
            <p className="text-sm text-[var(--color-muted)] text-center mt-4 leading-relaxed">
              {analysis.ai_summary}
            </p>
          )}
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Experience Analysis</CardTitle>
          </CardHeader>
          {analysis.experience_analysis && (
            <div className="space-y-3">
              <div className="flex gap-4">
                <div>
                  <p className="text-xs text-[var(--color-muted)]">Experience</p>
                  <p className="font-medium">{analysis.experience_analysis.years_detected || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-xs text-[var(--color-muted)]">Roles</p>
                  <p className="font-medium">{analysis.experience_analysis.roles?.join(', ') || 'N/A'}</p>
                </div>
              </div>
              <p className="text-sm text-[var(--color-muted)]">{analysis.experience_analysis.summary}</p>
            </div>
          )}
          {analysis.grammar_analysis && (
            <div className="mt-4 pt-4 border-t border-[var(--color-border)]">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="w-4 h-4 text-[var(--color-accent)]" />
                <span className="text-sm font-medium">
                  Grammar Score:{' '}
                  <span className={getScoreColor(analysis.grammar_analysis.score)}>
                    {analysis.grammar_analysis.score}/100
                  </span>
                </span>
              </div>
              {analysis.grammar_analysis.issues?.slice(0, 3).map((issue, i) => (
                <p key={i} className="text-xs text-[var(--color-muted)]">• {issue}</p>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <ListCard
          title="Strengths"
          icon={<CheckCircle className="w-4 h-4 text-emerald-500" />}
          items={analysis.strengths || []}
          color="emerald"
        />
        <ListCard
          title="Weaknesses"
          icon={<XCircle className="w-4 h-4 text-red-500" />}
          items={analysis.weaknesses || []}
          color="red"
        />
        <ListCard
          title="Missing Skills"
          icon={<Lightbulb className="w-4 h-4 text-amber-500" />}
          items={analysis.missing_skills || []}
          color="amber"
        />
        <ListCard
          title="Missing Technologies"
          icon={<Lightbulb className="w-4 h-4 text-blue-500" />}
          items={analysis.missing_technologies || []}
          color="blue"
        />
      </div>

      {analysis.improvements && analysis.improvements.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Suggested Improvements</CardTitle>
          </CardHeader>
          <ol className="space-y-2">
            {analysis.improvements.map((item, i) => (
              <li key={i} className="flex gap-3 text-sm">
                <span className="shrink-0 w-6 h-6 rounded-full bg-[var(--color-accent)]/10 text-[var(--color-accent)] flex items-center justify-center text-xs font-medium">
                  {i + 1}
                </span>
                <span className="text-[var(--color-muted)]">{item}</span>
              </li>
            ))}
          </ol>
        </Card>
      )}

      {analysis.keyword_heatmap && <KeywordHeatmap heatmap={analysis.keyword_heatmap} />}
    </motion.div>
  );
}

function ListCard({
  title,
  icon,
  items,
  color,
}: {
  title: string;
  icon: React.ReactNode;
  items: string[];
  color: string;
}) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          {icon}
          <CardTitle>{title}</CardTitle>
        </div>
      </CardHeader>
      {items.length > 0 ? (
        <ul className="space-y-2">
          {items.map((item, i) => (
            <li key={i} className="text-sm text-[var(--color-muted)] flex gap-2">
              <span className={cn('shrink-0', `text-${color}-500`)}>•</span>
              {item}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-[var(--color-muted)]">None identified</p>
      )}
    </Card>
  );
}

function KeywordHeatmap({ heatmap }: { heatmap: Record<string, Record<string, number>> }) {
  const maxCount = Math.max(
    ...Object.values(heatmap).flatMap((cat) => Object.values(cat)),
    1
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Keyword Heatmap</CardTitle>
      </CardHeader>
      <div className="space-y-4">
        {Object.entries(heatmap).map(([category, keywords]) => (
          <div key={category}>
            <p className="text-xs font-medium text-[var(--color-muted)] uppercase tracking-wider mb-2">
              {category.replace(/_/g, ' ')}
            </p>
            <div className="flex flex-wrap gap-2">
              {Object.entries(keywords).map(([keyword, count]) => {
                const intensity = count / maxCount;
                return (
                  <span
                    key={keyword}
                    className="px-2.5 py-1 rounded-md text-xs font-medium transition-colors"
                    style={{
                      backgroundColor: `rgba(99, 102, 241, ${0.1 + intensity * 0.4})`,
                      color: intensity > 0.5 ? 'white' : 'var(--color-foreground)',
                    }}
                  >
                    {keyword} ({count})
                  </span>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
