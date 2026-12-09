import { router } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

export function Screen({
  children, detail = false, refresh, refreshing = false, className,
}: {
  children: ReactNode; detail?: boolean; refresh?: () => void; refreshing?: boolean; className?: string;
}) {
  return (
    <SafeAreaView edges={detail ? ['top', 'left', 'right', 'bottom'] : ['top', 'left', 'right']} className="flex-1 bg-background">
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          className="flex-1"
          contentContainerClassName={cn('mx-auto w-full max-w-[720px] gap-6 px-5 pb-8 pt-4 sm:px-8', className)}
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
    <Button variant="ghost" className="-ml-2 self-start px-2" onPress={onPress ?? (() => router.canGoBack() ? router.back() : router.replace('/'))}>
      <Icon as={ArrowLeft} size={18} />
      <Text>{label}</Text>
    </Button>
  );
}

export function PageTitle({ title, description }: { title: string; description?: string }) {
  return (
    <View className="gap-1">
      <Text variant="h1">{title}</Text>
      {description ? <Text className="text-subtle leading-6">{description}</Text> : null}
    </View>
  );
}
