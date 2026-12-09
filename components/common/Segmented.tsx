import { cn } from '@/lib/utils';
import { Text } from '@/components/ui/text';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';

export function Segmented<T extends string>({ label, value, options, onChange }: {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <ToggleGroup
      type="single"
      value={value}
      onValueChange={(next) => {
        const option = options.find((item) => item.value === next);
        if (option) onChange(option.value);
      }}
      accessibilityLabel={label}
      className="w-full flex-wrap gap-1 rounded-[10px] border border-border bg-muted p-1"
    >
      {options.map((option) => (
        <ToggleGroupItem
          key={option.value}
          value={option.value}
          accessibilityLabel={option.label}
          className={cn(
            'h-11 min-w-[76px] flex-1 rounded-md px-1.5',
            value === option.value && 'border border-input bg-background active:bg-background web:hover:bg-background',
          )}
        >
          <Text className={cn('text-center text-[12px] font-body-semibold', value === option.value ? 'text-accent-foreground' : 'text-secondaryText')}>
            {option.label}
          </Text>
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
