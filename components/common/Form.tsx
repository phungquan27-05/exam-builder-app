import type { ComponentProps, ReactNode } from 'react';
import { View } from 'react-native';
import { Button, type ButtonProps } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';

export function Field({ label, ...props }: ComponentProps<typeof Input> & { label: string }) {
  return <View className="gap-1.5">
    <Text className="font-body-medium text-sm">{label}</Text>
    <Input accessibilityLabel={label} {...props} />
  </View>;
}

export function Action({ children, ...props }: ButtonProps & { children: ReactNode }) {
  return <Button {...props}><Text>{children}</Text></Button>;
}
