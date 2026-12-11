import { cn } from '@/lib/utils';
import { Platform, TextInput } from 'react-native';

function Input({ className, ...props }: React.ComponentProps<typeof TextInput>) {
  return (
    <TextInput
      className={cn(
        'dark:bg-input/30 border-input bg-background text-foreground flex h-[50px] w-full min-w-0 flex-row items-center rounded-xl border px-3.5 py-1 font-sans text-[14.5px] leading-5 shadow-sm shadow-black/5 sm:h-[50px]',
        props.editable === false &&
        cn(
          'opacity-50',
          Platform.select({ web: 'disabled:pointer-events-none disabled:cursor-not-allowed' })
        ),
        Platform.select({
          web: cn(
            'placeholder:text-subtle selection:bg-primary selection:text-primary-foreground text-[16px] md:text-[14.5px] outline-none transition-[color,box-shadow]',
            'focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]',
            'aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive'
          ),
          native: 'placeholder:text-subtle',
        }),
        className
      )}
      {...props}
    />
  );
}

export { Input };
