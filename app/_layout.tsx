import './globals.css';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { Newsreader_500Medium } from '@expo-google-fonts/newsreader/500Medium';
import { PortalHost } from '@rn-primitives/portal';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { ZoomLaunchHost, useZoomLaunch } from '@/components/navigation/ZoomLaunch';
import { hydrateSession } from '@/lib/auth/session';
import { hydrateRole } from '@/lib/auth/role';

export default function RootLayout() {
  const [loaded, fontError] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Newsreader_500Medium });
  // Màn mở từ ô công cụ được đẩy dưới lớp phủ phóng to nên không trượt; khi lớp phủ gỡ xong thì quay lại
  // hiệu ứng mặc định, để nút Quay lại và cử chỉ vuốt vẫn trượt về như các màn khác.
  const zooming = useZoomLaunch() !== null;
  useEffect(() => { void hydrateSession(); void hydrateRole(); }, []);

  if (!loaded && !fontError) return <View className="flex-1 items-center justify-center bg-background"><ActivityIndicator color="#37352f" /></View>;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#fff' }, animation: zooming ? 'none' : 'default' }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="tim-tinh-nang" options={{ presentation: 'transparentModal', animation: 'none', contentStyle: { backgroundColor: 'transparent' } }} />
        <Stack.Screen name="scan" options={{ presentation: 'fullScreenModal' }} />
        <Stack.Screen name="login" />
      </Stack>
      <PortalHost />
      <ZoomLaunchHost />
    </GestureHandlerRootView>
  );
}
