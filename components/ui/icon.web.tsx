import { TextClassContext } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import type { LucideIcon, LucideProps } from 'lucide-react';
import { useContext } from 'react';

export function Icon({ as: IconComponent, className, size = 14, ...props }: LucideProps & { as: LucideIcon }) {
  const textClass = useContext(TextClassContext);
  return <IconComponent aria-hidden="true" size={size} className={cn('text-foreground', textClass, className)} {...props} />;
}
