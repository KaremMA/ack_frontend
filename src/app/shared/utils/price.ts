export const CURRENCY = 'د.ل';

const priceFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 });

export function formatPrice(value: string | number): string {
  return `${priceFormat.format(Number(value))} ${CURRENCY}`;
}
