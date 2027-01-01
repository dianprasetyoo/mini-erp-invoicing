import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { IsISO8601, Matches } from 'class-validator';

export const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

// an empty string from a form means "no value"
export const trimOrNull = ({ value }: { value: unknown }) => {
  if (typeof value !== 'string') return value;
  return value.trim() === '' ? null : value.trim();
};

// YYYY-MM-DD only, and a real day (no 2027-02-30)
export const IsCalendarDate = () =>
  applyDecorators(
    Matches(/^\d{4}-\d{2}-\d{2}$/, { message: '$property must be a date like 2027-01-31' }),
    IsISO8601({ strict: true }, { message: '$property must be a real calendar date' }),
  );

// money comes in as a string so it never passes through a float; numbers are accepted for convenience
export const IsMoney = () =>
  applyDecorators(
    Transform(({ value }: { value: unknown }) =>
      typeof value === 'number' ? String(value) : value,
    ),
    Matches(/^\d{1,13}(\.\d{1,2})?$/, {
      message: '$property must be a positive amount with at most 2 decimals, e.g. "1500000.00"',
    }),
  );
