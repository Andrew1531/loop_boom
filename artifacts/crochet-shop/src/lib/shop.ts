import { useEffect } from 'react';

/** The shop's name. Change it here (and in the title tags of index.html). */
export const SHOP_NAME = 'Loop & Bloom';

export const MAX_QUANTITY = 10;
export const MAX_LINES = 20;

const money = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

export function formatMoney(cents: number): string {
  return money.format(cents / 100);
}

export function imageSrc(imagePath: string): string {
  return `/api/storage${imagePath}`;
}

const TONES = ['bg-rose', 'bg-lilac', 'bg-mint', 'bg-butter', 'bg-sky', 'bg-peach'];

/** Every item keeps the same yarn color wherever it appears. */
export function toneFor(id: number): string {
  return TONES[Math.abs(id) % TONES.length];
}

export function errorStatus(error: unknown): number | null {
  if (typeof error === 'object' && error !== null && 'status' in error) {
    return typeof error.status === 'number' ? error.status : null;
  }
  return null;
}

export function errorMessage(error: unknown, fallback: string): string {
  if (typeof error === 'object' && error !== null && 'data' in error) {
    const data = error.data;
    if (typeof data === 'object' && data !== null && 'error' in data) {
      if (typeof data.error === 'string' && data.error) return data.error;
    }
  }
  return fallback;
}

export function usePageTitle(title?: string) {
  useEffect(() => {
    document.title = title
      ? `${title} | ${SHOP_NAME}`
      : `${SHOP_NAME} | Handmade crocheted dolls and figures`;
  }, [title]);
}
