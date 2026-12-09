'use client';

import { Display, Moon, Sun } from '@gravity-ui/icons';
import { Button } from '@/components/ui/button';
import { useTheme } from '@/providers/theme-provider';

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  const label =
    theme === 'system'
      ? 'Theme: System (click for Dark)'
      : theme === 'dark'
        ? 'Theme: Dark (click for Light)'
        : 'Theme: Light (click for System)';

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
    >
      {theme === 'system' ? (
        <Display className="h-4 w-4" />
      ) : theme === 'dark' ? (
        <Moon className="h-4 w-4 text-primary" />
      ) : (
        <Sun className="h-4 w-4 text-primary" />
      )}
    </Button>
  );
}
