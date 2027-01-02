import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Calendar, Image as ImageIcon, Megaphone, PenTool } from 'lucide-react';
import { Progress } from '@/components/ui/progress';

const GlobalLoader = ({ text, progress, subText }) => {
  const shouldReduceMotion = useReducedMotion();
  const hasProgress = progress !== null && progress !== undefined;
  const clampedProgress = hasProgress ? Math.min(100, Math.max(5, Math.round(progress))) : 0;

  return (
    <div
      role="status"
      aria-live="polite"
      className="overlay-glass fixed inset-0 z-50 flex flex-col items-center justify-center p-6 text-center transition-all duration-200"
      style={{ left: 'var(--sidebar-current-width, 0px)' }}
    >
      <div className="relative mb-5 flex size-36 items-center justify-center">
        <div className="absolute inset-3 rounded-full border border-dashed border-border" />
        <motion.div
          animate={shouldReduceMotion ? undefined : { scale: [0.95, 1.05, 0.95], opacity: [0.4, 0.75, 0.4] }}
          transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute inset-6 rounded-full bg-primary/10"
        />

        <motion.div
          animate={shouldReduceMotion ? undefined : { rotate: 360 }}
          transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
          className="absolute inset-0"
        >
          {[
            { pos: 'top-0 left-1/2 -translate-x-1/2', Icon: PenTool, color: 'text-primary' },
            { pos: 'top-1/2 right-0 -translate-y-1/2', Icon: ImageIcon, color: 'text-brand-accent-text' },
            { pos: 'bottom-0 left-1/2 -translate-x-1/2', Icon: Calendar, color: 'text-primary' },
            { pos: 'top-1/2 left-0 -translate-y-1/2', Icon: Megaphone, color: 'text-brand-accent-text' },
          ].map(({ pos, Icon, color }, idx) => (
            <div
              key={idx}
              className={`absolute ${pos} flex size-8 items-center justify-center rounded-full border border-border bg-card shadow-sm ${color}`}
            >
              <motion.span
                animate={shouldReduceMotion ? undefined : { rotate: -360 }}
                transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
                className="flex"
              >
                <Icon className="size-3.5" aria-hidden="true" />
              </motion.span>
            </div>
          ))}
        </motion.div>

        <div className="relative z-10 flex size-16 items-center justify-center rounded-2xl border border-border bg-card shadow-md">
          <img
            src="https://hrmsknowcraftstorage.blob.core.windows.net/media/JMS.png"
            alt="JMS"
            className="h-6 object-contain"
          />
        </div>
      </div>

      <p className="font-heading text-sm font-semibold text-foreground">
        {text || 'Drafting. Visualizing. Optimizing.'}
      </p>

      {hasProgress && (
        <div className="mt-3 flex w-full max-w-[280px] flex-col gap-2">
          <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
            <span>{subText || 'Working on it…'}</span>
            <span className="font-semibold text-primary tabular-nums">{clampedProgress}%</span>
          </div>
          <Progress value={clampedProgress} className="h-1.5" />
        </div>
      )}
    </div>
  );
};

export default GlobalLoader;
