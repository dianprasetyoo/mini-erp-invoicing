export type PageItem = number | 'gap';

// 1 … 4 5 6 … 20: first, last and the pages around the current one
export function pageWindow(page: number, totalPages: number, around = 1): PageItem[] {
  const near = (p: number) =>
    p >= 1 && p <= totalPages && (p === 1 || p === totalPages || Math.abs(p - page) <= around);
  // a gap hiding a single page takes as much room as the page number, so show the number
  const shown = (p: number) => near(p) || (near(p - 1) && near(p + 1));

  const items: PageItem[] = [];
  for (let p = 1; p <= totalPages; p++) {
    if (shown(p)) items.push(p);
    else if (items.at(-1) !== 'gap') items.push('gap');
  }
  return items;
}
