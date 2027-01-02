import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export const ErrorState = ({
  title = 'Could not load this data',
  message = 'Something went wrong while contacting the server. Please try again.',
  onRetry,
  isRetrying = false,
  className = '',
}) => {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-start justify-between gap-4 rounded-xl border border-danger/30 bg-danger-soft p-4 sm:flex-row sm:items-center',
        className
      )}
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-danger/15 text-danger-text">
          <AlertCircle className="size-5" aria-hidden="true" />
        </div>
        <div className="space-y-0.5">
          <h3 className="font-heading text-sm font-semibold text-danger-text">{title}</h3>
          <p className="text-sm leading-relaxed text-foreground/85">{message}</p>
        </div>
      </div>
      {onRetry && (
        <Button
          type="button"
          variant="outline"
          onClick={onRetry}
          disabled={isRetrying}
          className="min-h-11 shrink-0 border-danger/30 bg-card text-foreground hover:bg-accent sm:min-h-9"
        >
          <RefreshCw className={cn('size-4', isRetrying && 'animate-spin')} />
          {isRetrying ? 'Retrying…' : 'Try again'}
        </Button>
      )}
    </div>
  );
};
