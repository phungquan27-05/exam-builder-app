import { router } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { createContext, useContext, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

export const ScreenBottomOverlay = createContext(0);

export function Screen({
  children, detail = false, insetTop = true, refresh, refreshing = false, surfaceClassName, className,
}: {
  children: ReactNode; detail?: boolean; insetTop?: boolean; refresh?: () => void; refreshing?: boolean; surfaceClassName?: string; className?: string;
}) {
  const bottomOverlay = useContext(ScreenBottomOverlay);
  return (
    <SafeAreaView edges={{ top: insetTop ? 'additive' : 'off', bottom: detail ? 'additive' : 'off', left: 'additive', right: 'additive' }} className={cn('flex-1', surfaceClassName ?? 'bg-background')}>
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          className="flex-1"
          contentContainerClassName={cn('mx-auto w-full max-w-[720px] gap-5 px-4 pb-8 pt-3 sm:px-8 sm:pt-5', className)}
          contentContainerStyle={bottomOverlay ? { paddingBottom: bottomOverlay + 24 } : undefined}
          keyboardShouldPersistTaps="handled"
          refreshControl={refresh ? <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor="#37352f" /> : undefined}
        >
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function BackButton({ label, onPress }: { label: string; onPress?: () => void }) {
  return (
    <Button variant="ghost" size="sm" className="-ml-2 self-start px-2" onPress={onPress ?? (() => router.canGoBack() ? router.back() : router.replace('/'))}>
      <Icon as={ArrowLeft} size={16} className="text-secondaryText" />
      <Text className="text-[13.5px] font-body-medium text-secondaryText">{label}</Text>
    </Button>
  );
}

export function PageTitle({ title, description }: { title: string; description?: string }) {
  return (
    <View className="gap-1">
      <Text variant="h1">{title}</Text>
      {description ? <Text className="text-[13px] leading-[19px] text-subtle sm:text-[14px] sm:leading-[20px]">{description}</Text> : null}
    </View>
  );
}
