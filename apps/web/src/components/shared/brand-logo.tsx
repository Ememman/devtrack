import { Terminal } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BrandLogoProps {
  className?: string;
  showSubtitle?: boolean;
}

export function BrandLogo({ className, showSubtitle = false }: BrandLogoProps) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-sky-500 to-purple-600 text-white shadow-sm">
        <Terminal className="h-4 w-4" />
      </div>
      <div className="flex flex-col">
        <span className="text-sm font-semibold tracking-tight text-foreground">
          DevTrack
        </span>
        {showSubtitle && (
          <span className="text-[11px] text-muted-foreground">
            Developer Analytics
          </span>
        )}
      </div>
    </div>
  );
}
