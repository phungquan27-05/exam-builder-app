import { Portal, PortalHost } from '@rn-primitives/portal';
import { BlurTargetView } from 'expo-blur';
import { Redirect, Tabs } from 'expo-router';
import { useRef, type ComponentRef } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenBottomOverlay } from '@/components/common/Screen';
import { ResourceState } from '@/components/common/Surface';
import { MainTabBar, tabBarContentInset } from '@/components/navigation/MainTabBar';
import { useAppRole } from '@/lib/auth/role';
import { useSessionUser } from '@/lib/auth/useSessionUser';

export default function TabLayout() {
  const session = useSessionUser();
  const { role, ready } = useAppRole();
  const insets = useSafeAreaInsets();
  const blurTarget = useRef<ComponentRef<typeof BlurTargetView>>(null);

  if (!session.ready || !ready) return <View className="flex-1 bg-background p-5 pt-12"><ResourceState loading error="" retry={() => {}} /></View>;
  if (!session.user || !role) return <Redirect href="/login" />;

  return (
    <ScreenBottomOverlay.Provider value={tabBarContentInset(insets.bottom)}>
      <View className="flex-1 bg-background">
        <BlurTargetView ref={blurTarget} style={{ flex: 1 }}>
          <Tabs tabBar={(props) => <Portal hostName="workspace-tabs" name="main-tab-bar">
            <MainTabBar {...props} role={role} blurTarget={blurTarget} />
          </Portal>}
            screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: '#fff' } }}>
            <Tabs.Screen name="index" />
            <Tabs.Screen name="exams" />
            <Tabs.Screen name="notifications" />
            <Tabs.Screen name="profile" />
          </Tabs>
        </BlurTargetView>
        <PortalHost name="workspace-tabs" />
      </View>
    </ScreenBottomOverlay.Provider>
  );
}
