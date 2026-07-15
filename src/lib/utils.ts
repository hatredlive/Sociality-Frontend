import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatRelativeTime(value: string | number | Date): string {
  const now = Date.now();
  const parsedTime = value instanceof Date ? value.getTime() : new Date(value).getTime();

  if (Number.isNaN(parsedTime)) {
    const fallbackMatch = String(value).match(
      /(\d+)\s*(s|sec|secs|second|seconds|m|min|mins|minute|minutes|h|hr|hrs|hour|hours|d|day|days)/i
    );
    if (!fallbackMatch) {
      return 'just now';
    }

    const amount = Number(fallbackMatch[1]);
    const unit = fallbackMatch[2].toLowerCase();
    if (unit.startsWith('s')) return `${amount} second${amount === 1 ? '' : 's'} ago`;
    if (unit.startsWith('m')) return `${amount} minute${amount === 1 ? '' : 's'} ago`;
    if (unit.startsWith('h')) return `${amount} hour${amount === 1 ? '' : 's'} ago`;
    if (unit.startsWith('d')) return `${amount} day${amount === 1 ? '' : 's'} ago`;
  }

  const diffMs = now - parsedTime;
  const diffSeconds = Math.floor(diffMs / 1000);

  if (diffSeconds < 1) return 'just now';
  if (diffSeconds < 60) return `${diffSeconds} second${diffSeconds === 1 ? '' : 's'} ago`;

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes} minute${diffMinutes === 1 ? '' : 's'} ago`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} hour${diffHours === 1 ? '' : 's'} ago`;

  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays} day${diffDays === 1 ? '' : 's'} ago`;
}

// TODO: Add utility functions for image URLs
// Hint: TMDB returns relative paths, you need to construct full image URLs
// Reference: https://developer.themoviedb.org/docs/image-basics

export function getImageUrl(path: string, size: string = 'original'): string {
  const baseUrl = import.meta.env.VITE_TMDB_IMAGE_BASE_URL || 'https://image.tmdb.org/t/p';
  return `${baseUrl}/${size}${path}`;
}

// TODO: Add more utility functions as needed
// Examples: formatDate, formatRuntime, etc.
