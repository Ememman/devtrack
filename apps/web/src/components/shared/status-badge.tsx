import { Badge, type BadgeProps } from '@/components/ui/badge';

interface StatusBadgeProps {
  label: string;
  shortLabel?: string;
  variant?: BadgeProps['variant'];
  dotClassName?: string;
}

export function StatusBadge({
  label,
  shortLabel,
  variant = 'neutral',
  dotClassName,
}: StatusBadgeProps) {
  return (
    <Badge variant={variant} className="max-w-full whitespace-nowrap">
      {dotClassName ? (
        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotClassName}`} />
      ) : null}
      {shortLabel ? (
        <>
          <span className="truncate sm:hidden">{shortLabel}</span>
          <span className="hidden truncate sm:inline">{label}</span>
        </>
      ) : (
        <span className="truncate">{label}</span>
      )}
    </Badge>
  );
}
