import { useState } from 'react';
import { motion } from 'framer-motion';
import { Target, Search } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription } from '../ui/Card';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { ScoreRing } from '../ui/ScoreRing';
import type { JobMatch } from '../../types';

interface JobMatchPanelProps {
  onMatch: (jobDescription: string, jobTitle?: string) => Promise<JobMatch>;
  loading?: boolean;
}

export function JobMatchPanel({ onMatch, loading }: JobMatchPanelProps) {
  const [jobDescription, setJobDescription] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [result, setResult] = useState<JobMatch | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (jobDescription.length < 50) return;
    const match = await onMatch(jobDescription, jobTitle || undefined);
    setResult(match);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Target className="w-5 h-5 text-[var(--color-accent)]" />
            <CardTitle>Job Matching</CardTitle>
          </div>
          <CardDescription>
            Paste a job description to see how well your resume matches
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Job Title (optional)"
            placeholder="e.g. Senior Software Engineer"
            value={jobTitle}
            onChange={(e) => setJobTitle(e.target.value)}
          />
          <div className="space-y-1.5">
            <label className="block text-sm font-medium">Job Description</label>
            <textarea
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste the full job description here..."
              rows={6}
              className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]/50"
            />
            <p className="text-xs text-[var(--color-muted)]">
              Minimum 50 characters · {jobDescription.length} entered
            </p>
          </div>
          <Button type="submit" loading={loading} disabled={jobDescription.length < 50}>
            <Search className="w-4 h-4" />
            Calculate Match
          </Button>
        </form>
      </Card>

      {result && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <Card>
            <div className="flex flex-col md:flex-row gap-6 items-center">
              <ScoreRing score={result.match_percentage} size="md" label="Match Score" />
              <div className="flex-1 space-y-4">
                {result.missing_keywords && result.missing_keywords.length > 0 && (
                  <div>
                    <p className="text-sm font-medium mb-2">Missing Keywords</p>
                    <div className="flex flex-wrap gap-2">
                      {result.missing_keywords.map((kw) => (
                        <span
                          key={kw}
                          className="px-2 py-1 rounded-md text-xs bg-red-500/10 text-red-500 border border-red-500/20"
                        >
                          {kw}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {result.recommended_improvements && result.recommended_improvements.length > 0 && (
                  <div>
                    <p className="text-sm font-medium mb-2">Recommended Improvements</p>
                    <ul className="space-y-1">
                      {result.recommended_improvements.map((item, i) => (
                        <li key={i} className="text-sm text-[var(--color-muted)]">• {item}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </Card>
        </motion.div>
      )}
    </div>
  );
}
