'use client';

import { Input, Select } from '@mini-erp/ui';
import type { FormEvent } from 'react';
import { type CustomerListParams, SORT_OPTIONS } from './list-params';

interface CustomerFiltersProps {
  params: CustomerListParams;
  onChange: (changes: Partial<CustomerListParams>) => void;
}

export function CustomerFilters({ params, onChange }: CustomerFiltersProps) {
  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const search = String(new FormData(event.currentTarget).get('search') ?? '').trim();
    onChange({ search, page: 1 });
  };

  return (
    <div className="flex flex-col gap-3 border-b border-gray-100 px-5 py-4 sm:flex-row sm:items-center">
      <form role="search" onSubmit={submitSearch} className="sm:max-w-sm sm:flex-1">
        <label htmlFor="search" className="sr-only">
          Search customers
        </label>
        {/* keyed on the value, so going back in history refills the box */}
        <Input
          key={params.search}
          id="search"
          name="search"
          type="search"
          defaultValue={params.search}
          placeholder="Search name, email, phone or code"
        />
      </form>

      <div className="flex items-center gap-3 sm:ml-auto">
        <label className="flex items-center gap-2 text-sm whitespace-nowrap text-gray-600">
          <input
            type="checkbox"
            checked={params.archived}
            onChange={(event) => onChange({ archived: event.target.checked, page: 1 })}
            className="size-4 rounded border-gray-300 accent-brand-600"
          />
          Show archived
        </label>
        <label htmlFor="sort" className="sr-only">
          Sort by
        </label>
        <Select
          id="sort"
          value={params.sort}
          onChange={(event) =>
            onChange({ sort: event.target.value as CustomerListParams['sort'], page: 1 })
          }
          className="w-auto"
        >
          {Object.entries(SORT_OPTIONS).map(([value, option]) => (
            <option key={value} value={value}>
              {option.label}
            </option>
          ))}
        </Select>
      </div>
    </div>
  );
}
