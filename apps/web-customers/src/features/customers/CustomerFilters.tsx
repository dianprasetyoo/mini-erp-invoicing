'use client';

import { Input, Select } from '@mini-erp/ui';
import Form from 'next/form';
import { useRef } from 'react';
import type { CustomerListParams } from './list-params';
import { SORT_OPTIONS } from './sort-options';

// a GET form: the filters live in the URL, so they survive a reload and can be shared
export function CustomerFilters({ params }: { params: CustomerListParams }) {
  const form = useRef<HTMLFormElement>(null);
  const submit = () => form.current?.requestSubmit();

  return (
    <Form
      ref={form}
      action="/"
      className="flex flex-col gap-3 border-b border-gray-100 px-5 py-4 sm:flex-row sm:items-center"
    >
      <div className="sm:max-w-sm sm:flex-1">
        <label htmlFor="search" className="sr-only">
          Search customers
        </label>
        <Input
          id="search"
          name="search"
          type="search"
          defaultValue={params.search}
          placeholder="Search name, email, phone or code"
        />
      </div>

      <div className="flex items-center gap-3 sm:ml-auto">
        <label className="flex items-center gap-2 text-sm whitespace-nowrap text-gray-600">
          <input
            type="checkbox"
            name="archived"
            value="1"
            defaultChecked={params.archived}
            onChange={submit}
            className="size-4 rounded border-gray-300 accent-brand-600"
          />
          Show archived
        </label>
        <label htmlFor="sort" className="sr-only">
          Sort by
        </label>
        <Select
          id="sort"
          name="sort"
          defaultValue={params.sort}
          onChange={submit}
          className="w-auto"
        >
          {Object.entries(SORT_OPTIONS).map(([value, option]) => (
            <option key={value} value={value}>
              {option.label}
            </option>
          ))}
        </Select>
      </div>
    </Form>
  );
}
