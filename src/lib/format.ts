export function formatSize(bytes: number, locale?: string): string {
  const nf = (digits: number) =>
    new Intl.NumberFormat(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  if (bytes < 1024) return `${nf(0).format(bytes)} B`;
  if (bytes < 1024 * 1024) return `${nf(1).format(bytes / 1024)} KB`;
  return `${nf(2).format(bytes / (1024 * 1024))} MB`;
}
