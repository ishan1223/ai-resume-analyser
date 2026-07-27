import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Sparkles, ArrowRight, CheckCircle } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { useTheme } from '../context/ThemeContext';

const features = [
  'ATS Score Analysis (0-100)',
  'Grammar & Keyword Analysis',
  'Job Description Matching',
  'AI Cover Letter Generator',
  'Resume Rewrite & Comparison',
  'Downloadable PDF Reports',
];

export function LandingPage() {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen bg-[var(--color-background)]">
      <header className="border-b border-[var(--color-border)]">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-[var(--color-accent)]/10">
              <Sparkles className="w-5 h-5 text-[var(--color-accent)]" />
            </div>
            <span className="font-semibold text-lg">ResumeAI</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg text-[var(--color-muted)] hover:bg-[var(--color-card)]"
            >
              {theme === 'dark' ? '☀️' : '🌙'}
            </button>
            <Link to="/login">
              <Button variant="ghost" size="sm">Sign in</Button>
            </Link>
            <Link to="/signup">
              <Button size="sm">Get Started</Button>
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="max-w-6xl mx-auto px-6 py-24 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[var(--color-border)] text-xs text-[var(--color-muted)] mb-6">
              <Sparkles className="w-3 h-3" />
              AI-Powered Resume Analysis
            </div>
            <h1 className="text-4xl md:text-6xl font-bold tracking-tight mb-6">
              Land your dream job with
              <br />
              <span className="text-[var(--color-accent)]">AI resume insights</span>
            </h1>
            <p className="text-lg text-[var(--color-muted)] max-w-2xl mx-auto mb-8">
              Upload your resume, get instant ATS scoring, grammar analysis, job matching,
              and actionable improvements powered by AI.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/signup">
                <Button size="lg">
                  Start Analyzing Free
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <Link to="/login">
                <Button variant="secondary" size="lg">Sign In</Button>
              </Link>
            </div>
          </motion.div>
        </section>

        <section className="border-t border-[var(--color-border)] bg-[var(--color-card)]">
          <div className="max-w-6xl mx-auto px-6 py-16">
            <h2 className="text-2xl font-semibold text-center mb-10">Everything you need to optimize your resume</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {features.map((feature, i) => (
                <motion.div
                  key={feature}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="flex items-center gap-3 p-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)]"
                >
                  <CheckCircle className="w-5 h-5 text-emerald-500 shrink-0" />
                  <span className="text-sm">{feature}</span>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
