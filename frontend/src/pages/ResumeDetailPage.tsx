import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Download,
  RefreshCw,
  FileEdit,
  Mail,
  Trash2,
} from 'lucide-react';
import { AppLayout } from '../components/layout/Sidebar';
import { AnalysisResults } from '../components/resume/AnalysisResults';
import { JobMatchPanel } from '../components/resume/JobMatchPanel';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { Button } from '../components/ui/Button';
import { Card, CardHeader, CardTitle } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { resumeApi } from '../services/api';
import type { Resume, Analysis } from '../types';

export function ResumeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const resumeId = Number(id);

  const [resume, setResume] = useState<Resume | null>(null);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [matching, setMatching] = useState(false);
  const [activeTab, setActiveTab] = useState<'analysis' | 'job-match' | 'tools'>('analysis');

  const [coverLetterLoading, setCoverLetterLoading] = useState(false);
  const [rewriteLoading, setRewriteLoading] = useState(false);
  const [coverLetter, setCoverLetter] = useState('');
  const [rewritten, setRewritten] = useState('');
  const [jobDesc, setJobDesc] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [company, setCompany] = useState('');

  useEffect(() => {
    resumeApi
      .get(resumeId)
      .then((res) => {
        setResume(res.data);
        setAnalysis(res.data.latest_analysis || null);
        if (res.data.latest_analysis?.cover_letter) setCoverLetter(res.data.latest_analysis.cover_letter);
        if (res.data.latest_analysis?.rewritten_resume) setRewritten(res.data.latest_analysis.rewritten_resume);
      })
      .finally(() => setLoading(false));
  }, [resumeId]);

  const handleReanalyze = async () => {
    setAnalyzing(true);
    try {
      const { data } = await resumeApi.analyze(resumeId);
      setAnalysis(data);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleDownload = async () => {
    const { data } = await resumeApi.downloadReport(resumeId);
    const url = window.URL.createObjectURL(new Blob([data], { type: 'application/pdf' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `report-${resume?.original_filename || resumeId}.pdf`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const handleDelete = async () => {
    if (!confirm('Delete this resume?')) return;
    await resumeApi.delete(resumeId);
    window.location.href = '/history';
  };

  const handleCoverLetter = async () => {
    if (jobDesc.length < 50) return;
    setCoverLetterLoading(true);
    try {
      const { data } = await resumeApi.coverLetter(resumeId, {
        job_description: jobDesc,
        job_title: jobTitle,
        company_name: company,
      });
      setCoverLetter(data.cover_letter);
    } finally {
      setCoverLetterLoading(false);
    }
  };

  const handleRewrite = async () => {
    setRewriteLoading(true);
    try {
      const { data } = await resumeApi.rewrite(resumeId, { target_role: jobTitle || 'Software Engineer' });
      setRewritten(data.rewritten_resume);
    } finally {
      setRewriteLoading(false);
    }
  };

  if (loading) {
    return (
      <AppLayout>
        <LoadingSpinner />
      </AppLayout>
    );
  }

  if (!resume) {
    return (
      <AppLayout>
        <p>Resume not found</p>
      </AppLayout>
    );
  }

  const tabs = [
    { id: 'analysis' as const, label: 'Analysis' },
    { id: 'job-match' as const, label: 'Job Match' },
    { id: 'tools' as const, label: 'AI Tools' },
  ];

  return (
    <AppLayout>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold truncate">{resume.original_filename}</h1>
            <p className="text-sm text-[var(--color-muted)]">Version {resume.version}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={handleReanalyze} loading={analyzing}>
              <RefreshCw className="w-4 h-4" />
              Re-analyze
            </Button>
            <Button variant="secondary" size="sm" onClick={handleDownload}>
              <Download className="w-4 h-4" />
              Download PDF
            </Button>
            <Button variant="danger" size="sm" onClick={handleDelete}>
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <div className="flex gap-1 p-1 rounded-lg bg-[var(--color-card)] border border-[var(--color-border)] w-fit">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                activeTab === tab.id
                  ? 'bg-[var(--color-background)] text-[var(--color-foreground)] shadow-sm'
                  : 'text-[var(--color-muted)] hover:text-[var(--color-foreground)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {analyzing && <LoadingSpinner message="Re-analyzing resume..." />}

        {!analyzing && activeTab === 'analysis' && analysis && (
          <AnalysisResults analysis={analysis} />
        )}

        {!analyzing && activeTab === 'analysis' && !analysis && (
          <Card className="text-center py-12">
            <p className="text-[var(--color-muted)] mb-4">No analysis yet</p>
            <Button onClick={handleReanalyze}>Analyze Now</Button>
          </Card>
        )}

        {activeTab === 'job-match' && (
          <JobMatchPanel
            loading={matching}
            onMatch={async (jobDescription, title) => {
              setMatching(true);
              try {
                const { data } = await resumeApi.jobMatch(resumeId, {
                  job_description: jobDescription,
                  job_title: title,
                });
                return data;
              } finally {
                setMatching(false);
              }
            }}
          />
        )}

        {activeTab === 'tools' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Mail className="w-5 h-5 text-[var(--color-accent)]" />
                  <CardTitle>Cover Letter Generator</CardTitle>
                </div>
              </CardHeader>
              <div className="space-y-3">
                <Input label="Job Title" value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} />
                <Input label="Company" value={company} onChange={(e) => setCompany(e.target.value)} />
                <textarea
                  value={jobDesc}
                  onChange={(e) => setJobDesc(e.target.value)}
                  placeholder="Job description..."
                  rows={4}
                  className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm resize-none"
                />
                <Button onClick={handleCoverLetter} loading={coverLetterLoading} disabled={jobDesc.length < 50}>
                  Generate Cover Letter
                </Button>
                {coverLetter && (
                  <div className="p-4 rounded-lg bg-[var(--color-background)] border border-[var(--color-border)] text-sm whitespace-pre-wrap max-h-64 overflow-y-auto">
                    {coverLetter}
                  </div>
                )}
              </div>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <FileEdit className="w-5 h-5 text-[var(--color-accent)]" />
                  <CardTitle>Resume Rewrite</CardTitle>
                </div>
              </CardHeader>
              <div className="space-y-3">
                <Input
                  label="Target Role"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="e.g. Senior Software Engineer"
                />
                <Button onClick={handleRewrite} loading={rewriteLoading}>
                  Rewrite Resume
                </Button>
                {rewritten && (
                  <div className="p-4 rounded-lg bg-[var(--color-background)] border border-[var(--color-border)] text-sm whitespace-pre-wrap max-h-64 overflow-y-auto">
                    {rewritten}
                  </div>
                )}
              </div>
            </Card>
          </div>
        )}
      </motion.div>
    </AppLayout>
  );
}
