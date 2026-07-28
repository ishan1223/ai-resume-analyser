import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AppLayout } from '../components/layout/Sidebar';
import { FileUpload } from '../components/resume/FileUpload';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { Button } from '../components/ui/Button';
import { Card, CardHeader, CardTitle, CardDescription } from '../components/ui/Card';
import { resumeApi } from '../services/api';

type Step = 'upload' | 'analyzing' | 'done';

export function UploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [step, setStep] = useState<Step>('upload');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleAnalyze = async () => {
    if (!file) return;
    setError('');
    setStep('analyzing');

    try {
      const { data: resume } = await resumeApi.upload(file);
      await resumeApi.analyze(resume.id);
      setStep('done');
      setTimeout(() => navigate(`/resume/${resume.id}`), 500);
    } catch (err: unknown) {
      setStep('upload');
      const msg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      setError(typeof msg === 'string' ? msg : 'Failed to upload or analyze resume');
    }
  };

  return (
    <AppLayout>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-2xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Upload Resume</h1>
          <p className="text-sm text-[var(--color-muted)]">Upload a PDF resume for AI-powered analysis</p>
        </div>

        {step === 'analyzing' ? (
          <Card>
            <LoadingSpinner message="Uploading and analyzing your resume..." />
          </Card>
        ) : (
          <>
            <Card>
              <CardHeader>
                <CardTitle>Resume File</CardTitle>
                <CardDescription>PDF format only, maximum 10MB</CardDescription>
              </CardHeader>
              <FileUpload
                onFileSelect={(f) => {
                  setFile(f);
                  setError('');
                }}
              />
            </Card>

            {error && (
              <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-500 text-sm">
                {error}
              </div>
            )}

            <Button
              onClick={handleAnalyze}
              disabled={!file}
              className="w-full"
              size="lg"
            >
              Upload & Analyze
            </Button>
          </>
        )}
      </motion.div>
    </AppLayout>
  );
}
