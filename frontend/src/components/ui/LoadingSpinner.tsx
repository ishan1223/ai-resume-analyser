import { motion } from 'framer-motion';

export function LoadingSpinner({ message = 'Analyzing your resume...' }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-6">
      <div className="relative">
        <motion.div
          className="w-16 h-16 rounded-full border-2 border-[var(--color-accent)]/20"
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
        />
        <motion.div
          className="absolute inset-0 w-16 h-16 rounded-full border-2 border-transparent border-t-[var(--color-accent)]"
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
        />
      </div>
      <div className="text-center space-y-2">
        <p className="text-sm font-medium text-[var(--color-foreground)]">{message}</p>
        <p className="text-xs text-[var(--color-muted)]">This may take a few seconds</p>
      </div>
      <div className="flex gap-1">
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            className="w-2 h-2 rounded-full bg-[var(--color-accent)]"
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }}
          />
        ))}
      </div>
    </div>
  );
}
