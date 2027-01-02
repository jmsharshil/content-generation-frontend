import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from 'lucide-react';
import { Toaster as Sonner } from 'sonner';
import { useTheme } from '@/context/ThemeContext';

const Toaster = ({ ...props }) => {
  const { isDark } = useTheme();

  return (
    <Sonner
      theme={isDark ? 'dark' : 'light'}
      position="bottom-right"
      closeButton
      richColors
      className="toaster group"
      icons={{
        success: <CircleCheckIcon className="size-4" />,
        info: <InfoIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4" />,
        error: <OctagonXIcon className="size-4" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      toastOptions={{
        classNames: {
          toast:
            'group toast !items-start !rounded-xl !border !border-border !bg-popover !text-popover-foreground !shadow-lg !max-w-[420px] !w-auto',
          title: '!text-sm !font-medium !leading-relaxed !whitespace-pre-wrap !break-words',
          description: '!text-xs !text-muted-foreground !whitespace-pre-wrap !break-words',
          closeButton: '!border-border !bg-card !text-muted-foreground hover:!text-foreground',
        },
      }}
      style={{
        '--normal-bg': 'var(--popover)',
        '--normal-text': 'var(--popover-foreground)',
        '--normal-border': 'var(--border)',
        '--border-radius': 'var(--radius)',
      }}
      {...props}
    />
  );
};

export { Toaster };
