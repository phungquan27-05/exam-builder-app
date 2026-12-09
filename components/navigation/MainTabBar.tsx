import { router } from 'expo-router';
import { ClipboardCheck, DoorOpen, Gamepad2, UserRound } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import { ScanAnimation } from './ScanAnimation';

const tabs = {
  index: { label: 'Phòng thi', icon: DoorOpen, path: '/' },
  grading: { label: 'Chấm bài', icon: ClipboardCheck, path: '/grading' },
  games: { label: 'Phân tích', icon: Gamepad2, path: '/games' },
  profile: { label: 'Hồ sơ', icon: UserRound, path: '/profile' },
} as const;

export function MainTabBar({ state, navigation }: {
  state: { index: number; routes: readonly { key: string; name: string }[] };
  navigation: { emit: (event: { type: 'tabPress'; target: string; canPreventDefault: true }) => { defaultPrevented: boolean } };
}) {
  const insets = useSafeAreaInsets();

  function tab(name: keyof typeof tabs) {
    const item = tabs[name];
    const route = state.routes.find((candidate) => candidate.name === name);
    const selected = state.routes[state.index]?.name === name;
    return (
      <Pressable
        key={name}
        accessibilityRole="tab"
        accessibilityState={{ selected }}
        className="flex-1 items-center justify-center gap-1.5 rounded-lg px-0.5 py-1.5 active:bg-muted web:focus-visible:outline-ring"
        onPress={() => {
          if (!route) return;
          const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!selected && !event.defaultPrevented) router.navigate(item.path);
        }}
      >
        <View className={cn('h-7 w-11 items-center justify-center rounded-full', selected && 'bg-accent')}>
          <Icon as={item.icon} size={20} className={selected ? 'text-accent-foreground' : 'text-secondaryText'} />
        </View>
        <Text className={cn('text-center text-[10px] leading-3.5 font-body-semibold', selected ? 'text-accent-foreground' : 'text-secondaryText')}>{item.label}</Text>
      </Pressable>
    );
  }

  return (
    <View className="z-10 border-t border-border bg-background" style={{ paddingBottom: Math.max(insets.bottom, 5), paddingLeft: insets.left, paddingRight: insets.right }}>
      <View accessibilityRole="tablist" className="mx-auto h-[64px] w-full max-w-[720px] flex-row items-center px-2 sm:px-6">
        {tab('index')}
        {tab('grading')}
        <Pressable accessibilityRole="button" accessibilityLabel="Quét QR" onPress={() => router.push('/scan')}
          className="-mt-7 w-[72px] items-center justify-center gap-1.5 rounded-xl web:focus-visible:outline-ring">
          <View className="size-[56px] items-center justify-center rounded-[19px] border-[3px] border-background bg-primary shadow-sm shadow-black/15">
            <ScanAnimation />
          </View>
          <Text className="text-[10px] leading-3.5 font-body-semibold">Quét QR</Text>
        </Pressable>
        {tab('games')}
        {tab('profile')}
      </View>
    </View>
  );
}
