import type { IsoDate, IsoDateTime, Money } from '@mini-erp/contracts';

// English words, Indonesian number style: Rp 1.500.000,50
const LOCALE = 'en-ID';
const CURRENCY = 'IDR';
// timestamps are shown in Jakarta time; calendar dates (issue/due) have no time zone
const TIME_ZONE = 'Asia/Jakarta';

const money = new Intl.NumberFormat(LOCALE, {
  style: 'currency',
  currency: CURRENCY,
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const wholeMoney = new Intl.NumberFormat(LOCALE, {
  style: 'currency',
  currency: CURRENCY,
  maximumFractionDigits: 0,
});
const compactMoney = new Intl.NumberFormat(LOCALE, {
  style: 'currency',
  currency: CURRENCY,
  notation: 'compact',
  maximumFractionDigits: 1,
});
const number = new Intl.NumberFormat(LOCALE);
const date = new Intl.DateTimeFormat(LOCALE, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});
const dateTime = new Intl.DateTimeFormat(LOCALE, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: TIME_ZONE,
});
// en-US, because en-ID writes September as "Sept" and the chart's month labels would be uneven
const month = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});
const monthShort = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' });

// money arrives as a decimal string and Intl formats strings exactly, so no float rounding;
// cents are only shown when there are some
export function formatMoney(value: Money): string {
  const hasCents = /\.\d*[1-9]/.test(value);
  return (hasCents ? money : wholeMoney).format(value as Intl.StringNumericLiteral);
}

// for dashboard cards: Rp 207,3M
export function formatMoneyCompact(value: Money): string {
  return compactMoney.format(value as Intl.StringNumericLiteral);
}

export function formatNumber(value: number): string {
  return number.format(value);
}

// 2027-01-31 → 31 Jan 2027
export function formatDate(value: IsoDate): string {
  return date.format(new Date(`${value.slice(0, 10)}T00:00:00.000Z`));
}

export function formatDateTime(value: IsoDateTime): string {
  return dateTime.format(new Date(value));
}

// 2027-01 → Jan 2027, for the revenue chart
export function formatMonth(value: string): string {
  return month.format(new Date(`${value}-01T00:00:00.000Z`));
}

// 2027-01 → Jan
export function formatMonthShort(value: string): string {
  return monthShort.format(new Date(`${value}-01T00:00:00.000Z`));
}
