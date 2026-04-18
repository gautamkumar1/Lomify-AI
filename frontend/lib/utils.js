// lib/utils.js
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export const tokenPercent = (used, total) => Math.min(Math.round((used / total) * 100), 100)
