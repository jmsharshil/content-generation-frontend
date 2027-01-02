import React from 'react';
import { motion } from 'motion/react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

const Stepper = ({ currentStep, steps }) => {
  const progressPercent = steps.length > 1 ? ((currentStep - 1) / (steps.length - 1)) * 100 : 0;

  return (
    <nav aria-label="Progress steps" className="relative mb-10 flex items-center justify-between">
      <div className="absolute top-1/2 right-0 left-0 z-0 h-0.5 -translate-y-1/2 bg-border" />
      <motion.div
        className="absolute top-1/2 left-0 z-0 h-0.5 -translate-y-1/2 bg-primary"
        initial={false}
        animate={{ width: `${progressPercent}%` }}
        transition={{ duration: 0.28, ease: 'easeOut' }}
      />

      {steps.map((step, index) => {
        const stepNum = index + 1;
        const isActive = currentStep === stepNum;
        const isCompleted = currentStep > stepNum;

        return (
          <div
            key={step.label}
            aria-current={isActive ? 'step' : undefined}
            className="relative z-10 flex flex-col items-center gap-2"
          >
            <motion.div
              initial={false}
              animate={{ scale: isActive ? 1.06 : 1 }}
              transition={{ duration: 0.2 }}
              className={cn(
                'flex size-8 items-center justify-center rounded-full border-2 text-xs font-semibold transition-colors',
                isCompleted && 'border-success bg-success text-success-foreground',
                isActive && 'border-primary bg-primary text-primary-foreground shadow-sm',
                !isCompleted && !isActive && 'border-border bg-card text-muted-foreground'
              )}
            >
              {isCompleted ? <Check className="size-4 stroke-[2.5]" aria-hidden="true" /> : stepNum}
            </motion.div>
            <span
              className={cn(
                'absolute top-10 whitespace-nowrap text-xs',
                isActive ? 'font-semibold text-foreground' : 'font-medium text-muted-foreground'
              )}
            >
              {step.label}
            </span>
          </div>
        );
      })}
    </nav>
  );
};

export default Stepper;
