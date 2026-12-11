import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { Notice } from '@/components/common/Surface';
import { useNavigationPreferences } from '@/components/navigation/useNavigationPreferences';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';

export function ConfirmModal({
  visible,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Huỷ',
  destructive = false,
  busy = false,
  busyLabel,
  error,
  onCancel,
  onConfirm,
}: {
  visible: boolean;
  title: string;
  description?: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  busy?: boolean;
  /** Chữ thay cho nút xác nhận khi đang xử lý; bỏ trống thì giữ nguyên chữ, nút chỉ bị vô hiệu hoá. */
  busyLabel?: string;
  error?: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const { reducedMotion } = useNavigationPreferences();

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType={reducedMotion ? 'none' : 'fade'}
      onRequestClose={() => {
        if (!busy) onCancel();
      }}
    >
      <View className="flex-1 items-center justify-center bg-black/40 px-5">
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityRole="button"
          accessibilityLabel="Đóng hộp thoại"
          onPress={() => {
            if (!busy) onCancel();
          }}
        />
        <View
          accessibilityViewIsModal
          className="w-full max-w-[340px] gap-3 rounded-2xl border border-border bg-background p-5"
          style={{ boxShadow: '0 12px 32px rgba(0, 0, 0, 0.14)' }}
        >
          <Text className="font-body-semibold text-[16px] leading-[22px] text-foreground">{title}</Text>
          {description ? (
            <Text className="text-[13.5px] leading-[20px] text-secondaryText">{description}</Text>
          ) : null}
          {error ? <Notice error>{error}</Notice> : null}
          <View className="mt-1 flex-row gap-2.5">
            <Button
              variant="outline"
              size="sm"
              className="h-[44px] flex-1 rounded-xl"
              disabled={busy}
              onPress={onCancel}
            >
              <Text>{cancelLabel}</Text>
            </Button>
            <Button
              variant={destructive ? 'destructive' : 'default'}
              size="sm"
              className="h-[44px] flex-1 rounded-xl"
              disabled={busy}
              onPress={onConfirm}
            >
              <Text>{busy && busyLabel ? busyLabel : confirmLabel}</Text>
            </Button>
          </View>
        </View>
      </View>
    </Modal>
  );
}
