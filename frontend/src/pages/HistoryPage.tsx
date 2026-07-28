import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FileText, Trash2, Download, RefreshCw } from 'lucide-react';
import { AppLayout } from '../components/layout/Sidebar';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { resumeApi } from '../services/api';
import type { ResumeListItem } from '../types';
import { formatDate, getScoreColor } from '../lib/utils';

export function HistoryPage() {
  const [history, setHistory] = useState<ResumeListItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadHistory = () => {
    resumeApi
      .getDashboard()
      .then((res) => setHistory(res.data.resume_history))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this resume and all analyses?')) return;
    await resumeApi.delete(id);
    loadHistory();
  };

  const handleDownload = async (id: number, filename: string) => {
    const { data } = await resumeApi.downloadReport(id);
    const url = window.URL.createObjectURL(new Blob([data], { type: 'application/pdf' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `report-${filename}.pdf`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const handleReanalyze = async (id: number) => {
    await resumeApi.analyze(id);
    loadHistory();
  };

  return (
    <AppLayout>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Resume History</h1>
          <p className="text-sm text-[var(--color-muted)]">All your previously analyzed resumes</p>
        </div>

        <Card>
          {loading ? (
            <div className="animate-pulse space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 bg-[var(--color-border)] rounded-lg" />
              ))}
            </div>
          ) : history.length > 0 ? (
            <div className="space-y-3">
              {history.map((resume, i) => (
                <motion.div
                  key={resume.id}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-lg border border-[var(--color-border)] hover:border-[var(--color-accent)]/20 transition-colors"
                >
                  <Link to={`/resume/${resume.id}`} className="flex items-center gap-3 min-w-0 flex-1">
                    <FileText className="w-5 h-5 text-[var(--color-accent)] shrink-0" />
                    <div className="min-w-0">
                      <p className="font-medium truncate">{resume.original_filename}</p>
                      <p className="text-xs text-[var(--color-muted)]">
                        v{resume.version} · {formatDate(resume.created_at)}
                      </p>
                    </div>
                    {resume.ats_score != null && (
                      <span className={`text-lg font-bold ${getScoreColor(resume.ats_score)}`}>
                        {Math.round(resume.ats_score)}
                      </span>
                    )}
                  </Link>

                  <div className="flex gap-2 shrink-0">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleReanalyze(resume.id)}
                      title="Re-analyze"
                    >
                      <RefreshCw className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDownload(resume.id, resume.original_filename)}
                      title="Download Report"
                    >
                      <Download className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(resume.id)}
                      title="Delete"
                      className="hover:text-red-500"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-[var(--color-muted)] mb-4">No resume history yet</p>
              <Link to="/upload">
                <Button>Upload Resume</Button>
              </Link>
            </div>
          )}
        </Card>
      </motion.div>
    </AppLayout>
  );
}
