import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTheme } from '@/context/ThemeContext';

export const AuthLayout = ({ children, sideContent }) => {
  const { isDark, toggleTheme } = useTheme();

  return (
    <div className="relative min-h-screen w-full bg-background text-foreground">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ background: 'var(--gradient-hero)' }}
      />

      <div className="fixed top-4 right-4 z-30">
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          className="size-10 rounded-full bg-card/90 shadow-xs backdrop-blur-sm"
        >
          {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
        </Button>
      </div>

      <div className="relative mx-auto flex min-h-screen w-full max-w-6xl items-center justify-center px-4 py-10 sm:px-6">
        {sideContent ? (
          <div className="grid w-full items-center gap-10 lg:grid-cols-2 lg:gap-14">
            <div className="hidden lg:block">{sideContent}</div>
            <div className="mx-auto w-full max-w-md">{children}</div>
          </div>
        ) : (
          <div className="w-full max-w-md">{children}</div>
        )}
      </div>
    </div>
  );
};
