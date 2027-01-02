import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Circle, Sparkles, X } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes';
import { cn } from '@/lib/utils';

const DISMISS_KEY = 'jms_onboarding_dismissed';

export const GettingStartedChecklist = ({
  isMetaConnected,
  hasBrandSetup,
  hasFirstPost,
  className = '',
}) => {
  const navigate = useNavigate();
  const { requestNavigation } = useUnsavedChangesGuard();
  const [dismissed, setDismissed] = useState(() => localStorage.getItem(DISMISS_KEY) === 'true');

  const metaDone =
    typeof isMetaConnected === 'boolean'
      ? isMetaConnected
      : localStorage.getItem('meta_is_connected') === 'true' ||
        sessionStorage.getItem('jms_sidebar_verified') === 'true';

  const brandDone =
    typeof hasBrandSetup === 'boolean'
      ? hasBrandSetup
      : Boolean(
          sessionStorage.getItem('bs_topic') ||
            sessionStorage.getItem('bs_companyDescription') ||
            sessionStorage.getItem('bs_tone')
        );

  const postDone =
    typeof hasFirstPost === 'boolean'
      ? hasFirstPost
      : Boolean(sessionStorage.getItem('cs_generatedOptions'));

  const steps = [
    {
      id: 'meta',
      title: 'Connect your Meta account',
      description: 'Link your Facebook Page & Instagram so posts and replies stay synced.',
      done: metaDone,
      path: '/meta-connect',
      cta: metaDone ? 'Manage connection' : 'Connect Meta',
    },
    {
      id: 'brand',
      title: 'Set up your brand voice',
      description: 'Add your business description, tone, and topics for tailored AI copy.',
      done: brandDone,
      path: '/brand-setup',
      cta: brandDone ? 'Review brand' : 'Set up brand',
    },
    {
      id: 'post',
      title: 'Create your first post',
      description: 'Generate 5 AI variations and schedule or publish to your channels.',
      done: postDone,
      path: '/studio',
      cta: 'Open studio',
    },
  ];

  const completedCount = steps.filter((s) => s.done).length;
  const percent = Math.round((completedCount / steps.length) * 100);

  if (dismissed || completedCount === steps.length) {
    return null;
  }

  const handleDismiss = () => {
    localStorage.setItem(DISMISS_KEY, 'true');
    setDismissed(true);
  };

  return (
    <Card className={cn('relative overflow-hidden border-border bg-card shadow-xs', className)}>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{ background: 'var(--gradient-hero)' }}
      />
      <CardHeader className="relative flex flex-row items-start justify-between gap-4 pb-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Sparkles className="size-4" aria-hidden="true" />
            </span>
            <CardTitle className="font-heading text-base font-semibold">
              Getting started
            </CardTitle>
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground tabular-nums">
              {completedCount}/{steps.length} complete
            </span>
          </div>
          <p className="text-sm text-muted-foreground">
            Finish these quick steps to launch your automated social calendar.
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={handleDismiss}
          aria-label="Dismiss getting started checklist"
          className="shrink-0 text-muted-foreground hover:text-foreground"
        >
          <X className="size-4" />
        </Button>
      </CardHeader>

      <CardContent className="relative space-y-4">
        <Progress value={percent} className="h-1.5" aria-label={`Onboarding ${percent}% complete`} />

        <div className="grid gap-3 md:grid-cols-3">
          {steps.map((step) => (
            <div
              key={step.id}
              className={cn(
                'flex flex-col justify-between gap-3 rounded-xl border p-3.5 transition-colors',
                step.done ? 'border-success/30 bg-success-soft/50' : 'border-border bg-card/85'
              )}
            >
              <div className="flex items-start gap-2.5">
                {step.done ? (
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
                ) : (
                  <Circle className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                )}
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-foreground">{step.title}</p>
                  <p className="text-xs leading-relaxed text-muted-foreground">{step.description}</p>
                </div>
              </div>
              <Button
                type="button"
                variant={step.done ? 'ghost' : 'outline'}
                size="sm"
                onClick={() => requestNavigation(() => navigate(step.path))}
                className="min-h-10 w-full justify-between text-xs sm:min-h-8"
              >
                <span>{step.cta}</span>
                <ArrowRight className="size-3.5" />
              </Button>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};
