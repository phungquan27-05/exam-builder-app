import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

const merge = extendTailwindMerge({
  extend: { classGroups: { 'font-family': [{ font: ['body-medium', 'body-semibold', 'body-bold', 'display'] }] } },
});

export function cn(...values: ClassValue[]) {
  return merge(clsx(values));
}
