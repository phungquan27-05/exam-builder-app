import { CameraView, useCameraPermissions } from 'expo-camera';
import { router, useFocusEffect } from 'expo-router';
import { openBrowserAsync } from 'expo-web-browser';
import { Camera, Link2, QrCode } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Keyboard, Linking, Platform, View } from 'react-native';
import { Action, Field } from '@/components/common/Form';
import { BackButton, PageTitle, Screen } from '@/components/common/Screen';
import { Empty, Notice } from '@/components/common/Surface';
import { useNavigationPreferences } from '@/components/navigation/useNavigationPreferences';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { formatApiError } from '@/lib/api/client';
import { SITE_URL, STUDENT_ORIGIN } from '@/lib/config';
import { getQrDestination, type QrDestination } from './qr';
import { LOCK_DURATION_MS, ScanViewfinder } from './ScanViewfinder';

export function ScannerPage() {
  const [permission, requestPermission] = useCameraPermissions();
  const { reducedMotion } = useNavigationPreferences();
  const [focused, setFocused] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [error, setError] = useState('');
  const [input, setInput] = useState('');
  const [destination, setDestination] = useState<QrDestination | null>(null);
  const scanned = useRef(false);
  const [locked, setLocked] = useState(false);
  const lockTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (lockTimer.current) clearTimeout(lockTimer.current); }, []);
  useFocusEffect(useCallback(() => {
    setFocused(true);
    return () => setFocused(false);
  }, []));

  function inspect(value: string) {
    Keyboard.dismiss();
    const next = getQrDestination(value, SITE_URL, STUDENT_ORIGIN);
    setDestination(next);
    setError(next ? '' : 'Mã này không phải link phòng thi, trò chơi, nộp phiếu hoặc báo cáo trên Soạn Đề Thi.');
  }

  function reset() {
    if (lockTimer.current) clearTimeout(lockTimer.current);
    lockTimer.current = null;
    scanned.current = false;
    setLocked(false);
    setDestination(null);
    setError('');
  }

  async function open() {
    if (!destination) return;
    if (destination.kind === 'web') {
      try {
        await openBrowserAsync(destination.url);
      } catch (cause) {
        setError(formatApiError(cause));
      }
      return;
    }

    const path = destination.kind === 'room' ? '/phong-thi/[id]' : destination.kind === 'exam' ? '/grading/[id]' : '/tro-choi/bao-cao/[id]';
    router.replace({ pathname: path, params: { id: destination.id } });
  }

  return <Screen detail>
    <BackButton label="Quay lại" />
    <PageTitle title="Quét QR" description="Đưa mã QR của Soạn Đề Thi vào giữa khung." />
    {destination ? <View className="gap-3 rounded-xl border border-border bg-muted p-4">
      <Icon as={Link2} size={24} />
      <Text variant="h2">{destination.label}</Text>
      {destination.kind === 'web' ? <Text selectable className="text-[12.5px] leading-[18px] text-subtle">{destination.url}</Text> : null}
      <Action onPress={() => void open()}>{destination.label}</Action>
      <Action variant="ghost" onPress={reset}>Quét lại</Action>
    </View> : permission?.granted && !cameraError ? (
      <View className="relative h-[300px] overflow-hidden rounded-2xl bg-primary">
        {focused && !error ? <>
          <CameraView style={{ flex: 1 }} facing="back" barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onMountError={(event) => setCameraError(event.message)}
            onBarcodeScanned={(event) => {
              if (scanned.current) return;
              scanned.current = true;
              // Cho khung chạy hoạt ảnh khoá mã rồi mới hiện kết quả.
              setLocked(true);
              const data = event.data;
              lockTimer.current = setTimeout(() => {
                lockTimer.current = null;
                inspect(data);
              }, reducedMotion ? 250 : LOCK_DURATION_MS);
            }} />
          <ScanViewfinder reducedMotion={reducedMotion} locked={locked} />
        </> : <View className="flex-1 items-center justify-center gap-3">
          <Icon as={QrCode} size={32} className="text-white" />
          <Action variant="secondary" onPress={reset}>Quét lại</Action>
        </View>}
      </View>
    ) : <Empty icon={Camera} title="Bật camera để quét"
      description={cameraError ? 'Không mở được camera. Kiểm tra lại thiết bị hoặc dán link bên dưới.' : 'Cấp quyền camera hoặc dán link nếu mã được gửi qua tin nhắn.'}
      action={permission?.canAskAgain === false && Platform.OS !== 'web' ? 'Mở cài đặt' : 'Bật camera'}
      onPress={() => {
        setCameraError('');
        if (permission?.canAskAgain === false && Platform.OS !== 'web') void Linking.openSettings();
        else void requestPermission().catch(() => setCameraError('Không mở được camera.'));
      }} />}
    {error ? <Notice error>{error}</Notice> : null}
    <View className="gap-2">
      <Field label="Dán link Soạn Đề Thi" value={input} onChangeText={setInput} keyboardType="url" autoCapitalize="none" autoCorrect={false}
        onSubmitEditing={() => { scanned.current = true; inspect(input); }} returnKeyType="go" />
      <Action variant="outline" disabled={!input.trim()} onPress={() => { scanned.current = true; inspect(input); }}>Kiểm tra link</Action>
      <Action variant="ghost" onPress={() => router.push('/join-room')}>Nhập mã phòng</Action>
    </View>
  </Screen>;
}
