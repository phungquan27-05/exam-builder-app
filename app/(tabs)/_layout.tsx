import { Tabs } from 'expo-router';
import { MainTabBar } from '@/components/navigation/MainTabBar';

export default function TabLayout() {
  return (
    <Tabs tabBar={(props) => <MainTabBar {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: '#fff' } }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="grading" />
      <Tabs.Screen name="games" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
