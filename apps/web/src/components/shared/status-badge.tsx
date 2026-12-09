import { Badge, type BadgeProps } from '@/components/ui/badge';

interface StatusBadgeProps {
  label: string;
  variant?: BadgeProps['variant'];
  dotClassName?: string;
}

export function StatusBadge({
  label,
  variant = 'neutral',
  dotClassName,
}: StatusBadgeProps) {
  return (
    <Badge variant={variant}>
      {dotClassName ? (
        <span className={`h-1.5 w-1.5 rounded-full ${dotClassName}`} />
      ) : null}
      {label}
    </Badge>
  );
}
