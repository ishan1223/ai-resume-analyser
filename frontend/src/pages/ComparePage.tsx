import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { GitCompare } from 'lucide-react';
import { AppLayout } from '../components/layout/Sidebar';
import { Card, CardHeader, CardTitle, CardDescription } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { ScoreRing } from '../components/ui/ScoreRing';
import { resumeApi } from '../services/api';
import type { ResumeListItem, CompareResult } from '../types';

export function ComparePage() {
  const [resumes, setResumes] = useState<ResumeListItem[]>([]);
  const [selectedA, setSelectedA] = useState<number | null>(null);
  const [selectedB, setSelectedB] = useState<number | null>(null);
  const [result, setResult] = useState<CompareResult | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    resumeApi.getDashboard().then((res) => setResumes(res.data.resume_history));
  }, []);

  const handleCompare = async () => {
    if (!selectedA || !selectedB || selectedA === selectedB) return;
    setLoading(true);
    try {
      const { data } = await resumeApi.compare(selectedA, selectedB);
      setResult(data);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppLayout>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6 max-w-3xl">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <GitCompare className="w-6 h-6" />
            Version Comparison
          </h1>
          <p className="text-sm text-[var(--color-muted)]">Compare two resume versions side by side</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Select Resumes</CardTitle>
            <CardDescription>Choose two different resume versions to compare</CardDescription>
          </CardHeader>

          {resumes.length < 2 ? (
            <p className="text-sm text-[var(--color-muted)]">Upload at least 2 resumes to compare</p>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Version A</label>
                  <select
                    value={selectedA || ''}
                    onChange={(e) => setSelectedA(Number(e.target.value))}
                    className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm"
                  >
                    <option value="">Select resume...</option>
                    {resumes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.original_filename} (v{r.version})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Version B</label>
                  <select
                    value={selectedB || ''}
                    onChange={(e) => setSelectedB(Number(e.target.value))}
                    className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 text-sm"
                  >
                    <option value="">Select resume...</option>
                    {resumes.map((r) => (
                      <option key={r.id} value={r.id} disabled={r.id === selectedA}>
                        {r.original_filename} (v{r.version})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <Button
                onClick={handleCompare}
                loading={loading}
                disabled={!selectedA || !selectedB || selectedA === selectedB}
              >
                Compare Versions
              </Button>
            </div>
          )}
        </Card>

        {result && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <Card>
              <div className="flex flex-col sm:flex-row gap-8 justify-center mb-6">
                <ScoreRing score={result.version_a_score} size="md" label="Version A" />
                <ScoreRing score={result.version_b_score} size="md" label="Version B" />
              </div>

              {result.improvements_in_b?.length > 0 && (
                <div className="mb-4">
                  <p className="text-sm font-medium text-emerald-500 mb-2">Improvements in B</p>
                  <ul className="space-y-1">
                    {result.improvements_in_b.map((item, i) => (
                      <li key={i} className="text-sm text-[var(--color-muted)]">+ {item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {result.regressions_in_b?.length > 0 && (
                <div className="mb-4">
                  <p className="text-sm font-medium text-red-500 mb-2">Regressions in B</p>
                  <ul className="space-y-1">
                    {result.regressions_in_b.map((item, i) => (
                      <li key={i} className="text-sm text-[var(--color-muted)]">- {item}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="p-4 rounded-lg bg-[var(--color-background)] border border-[var(--color-border)]">
                <p className="text-sm font-medium mb-1">Recommendation</p>
                <p className="text-sm text-[var(--color-muted)]">{result.recommendation}</p>
              </div>
            </Card>
          </motion.div>
        )}
      </motion.div>
    </AppLayout>
  );
}
