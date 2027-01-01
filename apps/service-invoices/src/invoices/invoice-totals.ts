import { Prisma } from '../generated/prisma/client.js';

type Decimal = Prisma.Decimal;
type DecimalInput = Decimal | string | number;

export interface PricedItem {
  quantity: number;
  unitPrice: DecimalInput;
}

// money columns are DECIMAL(18,2), so every result is rounded to cents the usual way (half up)
const toCents = (value: Decimal): Decimal => value.toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);

export function lineAmount({ quantity, unitPrice }: PricedItem): Decimal {
  return toCents(new Prisma.Decimal(unitPrice).times(quantity));
}

export function invoiceTotal(items: readonly PricedItem[]): Decimal {
  return items.reduce((total, item) => total.plus(lineAmount(item)), new Prisma.Decimal(0));
}

// API responses carry money as a string, e.g. "1250000.00"
export function toMoney(value: DecimalInput): string {
  return new Prisma.Decimal(value).toFixed(2);
}

// DECIMAL(18,2) holds 16 digits before the point
const MAX_MONEY = new Prisma.Decimal('9999999999999999.99');

export function fitsMoneyColumn(value: Decimal): boolean {
  return value.lte(MAX_MONEY);
}
