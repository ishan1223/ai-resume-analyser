import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FileText, TrendingUp, Upload, ArrowRight } from 'lucide-react';
import { resumeApi } from '../services/api';
import type { DashboardStats } from '../types';
import { AppLayout } from '../components/layout/Sidebar';
import { Card, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { ScoreRing } from '../components/ui/ScoreRing';
import { formatDate, getScoreColor } from '../lib/utils';

export function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    resumeApi
      .getDashboard()
      .then((res) => setStats(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <AppLayout>
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-[var(--color-border)] rounded w-48" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 bg-[var(--color-border)] rounded-xl" />
            ))}
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Dashboard</h1>
            <p className="text-sm text-[var(--color-muted)]">Overview of your resume analyses</p>
          </div>
          <Link to="/upload">
            <Button>
              <Upload className="w-4 h-4" />
              Upload Resume
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card hover>
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-xl bg-[var(--color-accent)]/10">
                <FileText className="w-6 h-6 text-[var(--color-accent)]" />
              </div>
              <div>
                <p className="text-sm text-[var(--color-muted)]">Total Resumes</p>
                <p className="text-3xl font-bold">{stats?.total_resumes || 0}</p>
              </div>
            </div>
          </Card>

          <Card hover>
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-xl bg-emerald-500/10">
                <TrendingUp className="w-6 h-6 text-emerald-500" />
              </div>
              <div>
                <p className="text-sm text-[var(--color-muted)]">Average ATS Score</p>
                <p className={`text-3xl font-bold ${getScoreColor(stats?.average_ats_score || 0)}`}>
                  {stats?.average_ats_score || 0}
                </p>
              </div>
            </div>
          </Card>

          <Card hover className="flex items-center justify-center">
            {stats?.average_ats_score ? (
              <ScoreRing score={stats.average_ats_score} size="sm" label="Avg Score" />
            ) : (
              <p className="text-sm text-[var(--color-muted)]">No analyses yet</p>
            )}
          </Card>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Recently Analyzed</CardTitle>
              <Link to="/history" className="text-sm text-[var(--color-accent)] hover:underline flex items-center gap-1">
                View all <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </CardHeader>

          {stats?.recent_resumes && stats.recent_resumes.length > 0 ? (
            <div className="space-y-3">
              {stats.recent_resumes.map((resume, i) => (
                <motion.div
                  key={resume.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <Link
                    to={`/resume/${resume.id}`}
                    className="flex items-center justify-between p-3 rounded-lg border border-[var(--color-border)] hover:border-[var(--color-accent)]/30 hover:bg-[var(--color-background)] transition-all"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <FileText className="w-4 h-4 text-[var(--color-accent)] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{resume.original_filename}</p>
                        <p className="text-xs text-[var(--color-muted)]">{formatDate(resume.updated_at)}</p>
                      </div>
                    </div>
                    {resume.ats_score != null && (
                      <span className={`text-sm font-semibold ${getScoreColor(resume.ats_score)}`}>
                        {Math.round(resume.ats_score)}
                      </span>
                    )}
                  </Link>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-sm text-[var(--color-muted)] mb-4">No resumes analyzed yet</p>
              <Link to="/upload">
                <Button variant="secondary" size="sm">Upload your first resume</Button>
              </Link>
            </div>
          )}
        </Card>
      </motion.div>
    </AppLayout>
  );
}
