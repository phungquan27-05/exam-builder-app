import { ChevronRight, CircleAlert, Info } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

export function Rows({ children }: { children: ReactNode }) {
  return <View className="overflow-hidden rounded-xl border border-border bg-card">{children}</View>;
}

export function Row({ icon, title, description, trailing, onPress, last = false }: {
  icon?: LucideIcon; title: string; description?: string; trailing?: ReactNode; onPress?: () => void; last?: boolean;
}) {
  const Surface = onPress ? Pressable : View;
  return (
    <Surface
      className={cn(
        'min-h-[70px] flex-row items-center gap-3 px-3.5 py-3',
        !last && 'border-b border-border',
        onPress && 'active:bg-muted web:hover:bg-muted web:focus-visible:outline-ring',
      )}
      {...(onPress ? { onPress, accessibilityRole: 'button' as const, accessibilityLabel: title, accessibilityHint: description } : {})}
    >
      {icon ? <View className="size-10 items-center justify-center rounded-lg bg-muted"><Icon as={icon} size={19} className="text-secondaryText" /></View> : null}
      <View className="min-w-0 flex-1 gap-0.5">
        <Text className="font-body-semibold" numberOfLines={2}>{title}</Text>
        {description ? <Text className="text-[13px] leading-5 text-subtle" numberOfLines={2}>{description}</Text> : null}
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
  return <Badge variant="secondary" className={cn('rounded-full px-2.5 py-1', toneStyles[tone][0])}>
    <Text className={cn('text-[11px] font-body-semibold', toneStyles[tone][1])}>{label}</Text>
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
      <Icon as={icon} size={28} className="mb-1 text-subtle" />
      <Text variant="h2" className="text-center">{title}</Text>
      <Text className="text-center text-sm leading-5 text-subtle">{description}</Text>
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
    <View className="flex-row rounded-xl border border-border bg-muted">
      {values.map(({ label, value }, index) => (
        <View className={cn('flex-1 gap-1 px-3 py-3.5', index > 0 && 'border-l border-border')} key={label}>
          <Text className="font-display text-[27px] leading-8 tabular-nums">{value}</Text>
          <Text className="text-[12px] leading-4 text-subtle">{label}</Text>
        </View>
      ))}
    </View>
  );
}
