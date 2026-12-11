import { Check, ChevronDown, X } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { ReduceMotion, SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigationPreferences } from '@/components/navigation/useNavigationPreferences';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

/** `short`: chữ gọn hiện trên ô sau tên bộ lọc (vd "10" thay cho "Lớp 10"); bỏ trống thì dùng `label`. */
type Option<T extends string> = { value: T; label: string; short?: string };

/**
 * Ô lọc một giá trị, đặt hai ô cạnh nhau dưới ô tìm kiếm. Bấm mở bảng chọn trượt từ dưới lên.
 * `allValue` là lựa chọn "tất cả": khác giá trị đó thì ô đổi sang màu đang lọc.
 */
export function FilterSelect<T extends string>({ label, placeholder, value, allValue, options, onChange }: {
  /** Tên bộ lọc, vd "Môn": làm tiêu đề bảng chọn và nhãn trợ năng. */
  label: string;
  /** Chữ hiện trên ô khi chưa lọc, vd "Mọi môn". */
  placeholder: string;
  value: T;
  allValue: T;
  options: readonly Option<T>[];
  onChange: (value: T) => void;
}) {
  const [open, setOpen] = useState(false);
  const active = value !== allValue;
  const selected = options.find((option) => option.value === value);
  const current = selected?.short ?? selected?.label ?? placeholder;

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${active ? current : placeholder}. Bấm để chọn`}
        className={cn(
          'h-11 min-w-0 flex-1 flex-row items-center gap-1.5 rounded-xl border pl-3.5 pr-3 active:opacity-70 web:focus-visible:outline-ring',
          active ? 'border-[#2383e2]/30 bg-accent' : 'border-border bg-background',
        )}
      >
        <Text numberOfLines={1} className="min-w-0 flex-1 text-[13.5px] leading-[18px]">
          <Text className={cn('text-[13.5px] leading-[18px]', active ? 'text-accent-foreground/80' : 'text-subtle')}>{label}: </Text>
          <Text className={cn('text-[13.5px] leading-[18px] font-body-medium', active ? 'text-accent-foreground' : 'text-foreground')}>
            {active ? current : placeholder}
          </Text>
        </Text>
        <Icon as={ChevronDown} size={16} className={active ? 'text-accent-foreground' : 'text-subtle'} />
      </Pressable>
      <OptionSheet
        visible={open}
        title={`Chọn ${label.toLocaleLowerCase('vi')}`}
        value={value}
        options={options}
        onClose={() => setOpen(false)}
        onSelect={(next) => {
          setOpen(false);
          if (next !== value) onChange(next);
        }}
      />
    </>
  );
}

function OptionSheet<T extends string>({ visible, title, value, options, onClose, onSelect }: {
  visible: boolean;
  title: string;
  value: T;
  options: readonly Option<T>[];
  onClose: () => void;
  onSelect: (value: T) => void;
}) {
  const { reducedMotion } = useNavigationPreferences();
  const { bottom } = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent statusBarTranslucent animationType={reducedMotion ? 'none' : 'fade'} onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/40">
        <Pressable style={StyleSheet.absoluteFill} accessibilityRole="button" accessibilityLabel="Đóng bảng chọn" onPress={onClose} />
        <Animated.View
          accessibilityViewIsModal
          entering={reducedMotion ? undefined : SlideInDown.springify().damping(24).stiffness(260).reduceMotion(ReduceMotion.Never)}
          className="mx-auto max-h-[72%] w-full max-w-[560px] rounded-t-3xl bg-background"
          style={{ paddingBottom: bottom + 8, boxShadow: '0 -8px 28px rgba(0, 0, 0, 0.12)' }}
        >
          <View className="items-center pt-2.5">
            <View className="h-1 w-10 rounded-full bg-border" />
          </View>
          <View className="flex-row items-center justify-between gap-3 pl-5 pr-2 pt-1">
            <Text variant="h2" className="flex-1">{title}</Text>
            <Button size="icon" variant="ghost" className="rounded-full" accessibilityLabel="Đóng" onPress={onClose}>
              <Icon as={X} size={18} className="text-secondaryText" />
            </Button>
          </View>
          <ScrollView contentContainerClassName="px-2 pb-2" accessibilityRole="radiogroup" accessibilityLabel={title}>
            {options.map((option) => {
              const selected = option.value === value;
              return (
                <Pressable
                  key={option.value}
                  onPress={() => onSelect(option.value)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  accessibilityLabel={option.label}
                  className="min-h-[48px] flex-row items-center gap-3 rounded-xl px-3 active:opacity-60 web:focus-visible:outline-ring"
                >
                  <Text className={cn('min-w-0 flex-1 text-[14.5px] leading-[20px]', selected ? 'font-body-semibold text-accent-foreground' : 'text-foreground')}>
                    {option.label}
                  </Text>
                  {selected ? <Icon as={Check} size={18} className="text-accent-foreground" /> : null}
                </Pressable>
              );
            })}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}
