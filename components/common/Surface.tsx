import { ChevronRight, CircleAlert, Info } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { Fragment, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

export const PROFILE_SURFACE = 'bg-[#f6f6f5]';

export function SectionCard({
  title,
  padded = false,
  children,
  className,
}: {
  title?: string;
  padded?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <View
      className={cn('overflow-hidden rounded-2xl bg-background', padded ? 'px-4 pb-4 pt-1' : 'px-4 py-1', className)}
      style={{ boxShadow: '0 1px 3px rgba(55, 53, 47, 0.04)' }}
    >
      {title ? <Text className="pb-1 pt-3 text-[12.5px] leading-[18px] font-body-medium text-subtle">{title}</Text> : null}
      {children}
    </View>
  );
}

export function MenuRow({
  icon,
  title,
  trailing,
  destructive = false,
  hideChevron = false,
  last = false,
  accessibilityHint,
  onPress,
}: {
  icon: LucideIcon;
  title: string;
  trailing?: ReactNode;
  destructive?: boolean;
  hideChevron?: boolean;
  last?: boolean;
  accessibilityHint?: string;
  onPress?: () => void;
}) {
  const Surface = onPress ? Pressable : View;
  return (
    <Surface
      className={cn(
        'min-h-[52px] flex-row items-center gap-3.5 py-3',
        !last && 'border-b border-border/70',
        onPress && 'active:opacity-65 web:focus-visible:outline-ring',
      )}
      {...(onPress ? { onPress, accessibilityRole: 'button' as const, accessibilityLabel: title, accessibilityHint } : {})}
    >
      <Icon as={icon} size={19} className={destructive ? 'shrink-0 text-destructive' : 'shrink-0 text-foreground'} />
      <Text numberOfLines={1} className={cn('min-w-0 flex-1 text-[14px] leading-[20px] font-body-medium', destructive ? 'text-destructive' : 'text-foreground')}>
        {title}
      </Text>
      {trailing}
      {onPress && !hideChevron ? <Icon as={ChevronRight} size={16} className="shrink-0 text-subtle/70" /> : null}
    </Surface>
  );
}

export function ItemCard({
  icon,
  title,
  description,
  badge,
  onPress,
  accessibilityHint,
}: {
  icon?: LucideIcon;
  title: string;
  description?: string;
  badge?: ReactNode;
  onPress?: () => void;
  accessibilityHint?: string;
}) {
  const Surface = onPress ? Pressable : View;
  return (
    <Surface
      className={cn(
        'min-h-[68px] flex-row items-center gap-3.5 rounded-2xl border border-border bg-card px-4 py-3.5',
        onPress && 'active:bg-muted/70 web:hover:bg-muted/50 web:focus-visible:outline-ring',
      )}
      style={{ boxShadow: '0 1px 3px rgba(55, 53, 47, 0.03)' }}
      {...(onPress
        ? {
            onPress,
            accessibilityRole: 'button' as const,
            accessibilityLabel: title,
            accessibilityHint: accessibilityHint ?? description,
          }
        : {})}
    >
      {icon ? (
        <View className="size-10 shrink-0 items-center justify-center rounded-xl bg-muted">
          <Icon as={icon} size={18} className="text-secondaryText" />
        </View>
      ) : null}
      <View className="min-w-0 flex-1 gap-1.5">
        <Text numberOfLines={2} className="text-[14.5px] leading-[20px] font-body-semibold text-foreground">
          {title}
        </Text>
        {description || badge ? (
          <View className="flex-row items-center justify-between gap-2">
            {description ? (
              <Text numberOfLines={1} className="min-w-0 flex-1 text-[13px] leading-[18px] text-subtle">
                {description}
              </Text>
            ) : (
              <View className="flex-1" />
            )}
            {badge}
          </View>
        ) : null}
      </View>
    </Surface>
  );
}

export function Rows({ children }: { children: ReactNode }) {
  return <View className="overflow-hidden rounded-xl border border-border bg-card">{children}</View>;
}

export function Row({ icon, title, description, descriptionLines = 2, trailing, onPress, last = false }: {
  icon?: LucideIcon; title: string; description?: string; descriptionLines?: number; trailing?: ReactNode; onPress?: () => void; last?: boolean;
}) {
  const Surface = onPress ? Pressable : View;
  return (
    <Surface
      className={cn(
        'min-h-[58px] flex-row items-center gap-3 px-3.5 py-2.5',
        !last && 'border-b border-border',
        onPress && 'active:bg-muted web:hover:bg-muted web:focus-visible:outline-ring',
      )}
      {...(onPress ? { onPress, accessibilityRole: 'button' as const, accessibilityLabel: title, accessibilityHint: description } : {})}
    >
      {icon ? <View className="size-9 items-center justify-center rounded-lg bg-muted"><Icon as={icon} size={17} className="text-secondaryText" /></View> : null}
      <View className="min-w-0 flex-1 gap-0.5">
        <Text className="text-[14px] leading-[20px] font-body-semibold" numberOfLines={2}>{title}</Text>
        {description ? <Text className="text-[12.5px] leading-[18px] text-subtle" numberOfLines={descriptionLines}>{description}</Text> : null}
      </View>
      {trailing}
      {onPress ? <Icon as={ChevronRight} size={16} className="text-subtle" /> : null}
    </Surface>
  );
}

const toneStyles = {
  muted: ['bg-secondary', 'text-secondaryText'],
  live: ['bg-accent', 'text-accent-foreground'],
  done: ['bg-success-soft', 'text-success'],
  warn: ['bg-warning-soft', 'text-warning'],
} as const;

export function StatusPill({ label, tone = 'muted' }: { label: string; tone?: keyof typeof toneStyles }) {
  return <Badge variant="secondary" className={cn('rounded-full px-2 py-0.5', toneStyles[tone][0])}>
    <Text className={cn('text-[11px] leading-[15px] font-body-semibold', toneStyles[tone][1])}>{label}</Text>
  </Badge>;
}

export function Notice({ children, error = false }: { children: string; error?: boolean }) {
  return (
    <Alert icon={error ? CircleAlert : Info} variant={error ? 'destructive' : 'default'}
      className={error ? 'border-destructive-border bg-destructive-soft' : 'bg-muted'}>
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  );
}

export function Empty({ icon, title, description, action, onPress }: {
  icon: LucideIcon; title: string; description: string; action?: string; onPress?: () => void;
}) {
  return (
    <View className="items-center gap-2 rounded-xl border border-dashed border-input px-5 py-8">
      <Icon as={icon} size={26} className="mb-1 text-subtle" />
      <Text variant="h2" className="text-center">{title}</Text>
      <Text className="text-center text-[13px] leading-[19px] text-subtle">{description}</Text>
      {action && onPress ? <Button className="mt-2" variant="outline" onPress={onPress}><Text>{action}</Text></Button> : null}
    </View>
  );
}

export function ResourceState({ loading, error, retry }: { loading: boolean; error: string; retry: () => void }) {
  if (error) return <View className="gap-3"><Notice error>{error}</Notice><Button variant="outline" onPress={retry}><Text>Thử lại</Text></Button></View>;
  if (!loading) return null;
  return <View accessibilityLabel="Đang tải" accessibilityState={{ busy: true }} className="gap-2">
    <Skeleton className="h-[68px] rounded-xl" />
    <Skeleton className="h-[68px] rounded-xl" />
    <Skeleton className="h-[68px] rounded-xl" />
  </View>;
}

export function Stats({ values }: { values: { label: string; value: string | number }[] }) {
  return (
    <View className="flex-row items-center rounded-2xl border border-border bg-muted/80 py-3">
      {values.map(({ label, value }, index) => (
        <Fragment key={label}>
          {index > 0 ? <View className="h-7 w-px bg-border/80" /> : null}
          <View className="flex-1 gap-1 px-3">
            <Text className="font-display text-[22px] leading-[28px] tabular-nums sm:text-[25px] sm:leading-[30px]">{value}</Text>
            <Text className="text-[11.5px] leading-[16px] text-subtle">{label}</Text>
          </View>
        </Fragment>
      ))}
    </View>
  );
}
