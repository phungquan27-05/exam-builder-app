import { Eye, EyeOff, Search, X } from 'lucide-react-native';
import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { Platform, Pressable, TextInput, View, type TextInputInstance } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useNavigationPreferences } from '@/components/navigation/useNavigationPreferences';
import { Button, type ButtonProps } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

export function Field({ label, ...props }: ComponentProps<typeof Input> & { label: string }) {
  return (
    <View className="gap-1.5">
      <Text className="font-body-medium text-[13px] leading-[18px] text-secondaryText">{label}</Text>
      <Input accessibilityLabel={label} {...props} />
    </View>
  );
}

export function FloatingInput({
  label,
  value,
  editable,
  secureTextEntry,
  onFocus,
  onBlur,
  className,
  ...props
}: ComponentProps<typeof TextInput> & { label: string }) {
  const inputRef = useRef<TextInputInstance>(null);
  const { reducedMotion } = useNavigationPreferences();
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const active = focused || Boolean(value);
  const progress = useSharedValue(active ? 1 : 0);

  useEffect(() => {
    const target = active ? 1 : 0;
    if (reducedMotion) {
      progress.set(target);
      return;
    }
    progress.set(
      withTiming(target, {
        duration: 160,
        easing: Easing.bezier(0.22, 1, 0.36, 1),
        reduceMotion: ReduceMotion.Never,
      }),
    );
  }, [active, progress, reducedMotion]);

  const labelBoxStyle = useAnimatedStyle(() => ({
    top: 16,
    transform: [{ translateY: interpolate(progress.value, [0, 1], [0, -23.5]) }],
  }));

  const labelTextStyle = useAnimatedStyle(() => ({
    fontSize: interpolate(progress.value, [0, 1], [14, 11.5]),
    lineHeight: interpolate(progress.value, [0, 1], [20, 15]),
  }));

  return (
    <Pressable
      accessible={false}
      onPress={() => {
        if (editable !== false) inputRef.current?.focus();
      }}
    >
      <View
        className={cn(
          'relative h-[52px] w-full flex-row items-center rounded-xl bg-background px-3.5',
          focused ? 'border-[1.5px] border-ring' : 'border border-input',
          editable === false && 'opacity-50',
        )}
      >
        <Animated.View pointerEvents="none" style={labelBoxStyle} className="absolute left-2.5 bg-background px-1.5">
          <Animated.Text
            numberOfLines={1}
            style={labelTextStyle}
            className={cn('font-body-medium', focused ? 'text-accent-foreground' : 'text-subtle')}
          >
            {label}
          </Animated.Text>
        </Animated.View>

        <TextInput
          ref={inputRef}
          value={value}
          editable={editable}
          placeholder=""
          accessibilityLabel={label}
          secureTextEntry={Boolean(secureTextEntry && !revealed)}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          className={cn(
            'h-full min-w-0 flex-1 bg-transparent p-0 font-sans text-[14px] leading-5 text-foreground',
            Platform.select({ web: 'text-[16px] outline-none md:text-[14px]' }),
            className,
          )}
          {...props}
        />

        {secureTextEntry ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={revealed ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            onPress={() => setRevealed((prev) => !prev)}
            className="-mr-1.5 size-9 items-center justify-center rounded-full active:bg-muted web:focus-visible:outline-ring"
          >
            <Icon as={revealed ? EyeOff : Eye} size={17} className="text-subtle" />
          </Pressable>
        ) : null}
      </View>
    </Pressable>
  );
}

export function SearchField({
  value,
  onChangeText,
  placeholder,
  accessibilityLabel,
}: {
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  accessibilityLabel?: string;
}) {
  return (
    <View className="relative justify-center">
      <View pointerEvents="none" className="absolute inset-y-0 left-0 z-10 w-12 items-center justify-center">
        <Icon as={Search} size={18} className="text-subtle" />
      </View>
      <Input
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        accessibilityLabel={accessibilityLabel ?? placeholder}
        returnKeyType="search"
        autoCapitalize="none"
        autoCorrect={false}
        className="h-[50px] rounded-2xl border border-[#e4e8ec] bg-background pl-12 pr-11 text-[14.5px] shadow-none placeholder:text-subtle sm:h-[50px]"
        style={{ boxShadow: '0 1px 4px rgba(55, 53, 47, 0.04)' }}
      />
      {value ? (
        <Button
          size="icon"
          variant="ghost"
          className="absolute right-1 z-10 rounded-full"
          accessibilityLabel="Xóa tìm kiếm"
          onPress={() => onChangeText('')}
        >
          <Icon as={X} size={16} className="text-secondaryText" />
        </Button>
      ) : null}
    </View>
  );
}

export function Action({ children, ...props }: ButtonProps & { children: ReactNode }) {
  return <Button {...props}><Text>{children}</Text></Button>;
}
