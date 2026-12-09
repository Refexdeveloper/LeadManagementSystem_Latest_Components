import { useMemo } from 'react';

export const PT_TABLE_PAGE_SIZE = 10;

/** Sorted unique page indices with gaps filled visually via ellipsis in the UI */
export function compactPageIndices(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const set = new Set([1, total, current, current - 1, current + 1, current - 2, current + 2]);
  return [...set].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b);
}

/**
 * Shared table footer pagination — same UX as ProjectDashboardPage tables.
 */
export default function TablePaginationBar({
  total,
  page,
  onPageChange,
  pageSize = PT_TABLE_PAGE_SIZE,
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const pageStart = total === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const pageEnd = Math.min(safePage * pageSize, total);
  const pageIndexList = useMemo(
    () => compactPageIndices(safePage, totalPages),
    [safePage, totalPages],
  );

  if (total <= 0) return null;

  return (
    <div className="lead-table-foot flex flex-col items-center justify-between gap-2 border-t border-[#b7c9d2] bg-[#f4f8fa] px-2 py-2.5 sm:flex-row sm:gap-3 sm:px-5 sm:py-3 lg:items-stretch">
        <p className="w-full text-center text-xs text-slate-500 sm:w-auto sm:text-left">
        Showing <span className="font-semibold text-slate-700">{pageStart}</span>–
        <span className="font-semibold text-slate-700">{pageEnd}</span> of{' '}
        <span className="font-semibold text-slate-700">{total}</span>
        {totalPages > 1 ? <span className="text-slate-400"> · {pageSize} per page</span> : null}
      </p>
      <div className="flex w-full max-w-md flex-wrap items-center justify-center gap-0.5 sm:w-auto sm:max-w-none sm:gap-1 lg:justify-end">
        <button
          type="button"
          aria-label="First page"
          disabled={safePage <= 1}
          onClick={() => onPageChange(1)}
          className="flex h-11 min-w-11 items-center justify-center rounded-xl border border-[#8aa0ad] bg-white text-sm text-[#1b2533] shadow-sm transition hover:bg-[#e7f6f8] disabled:cursor-not-allowed disabled:opacity-40 xl:h-8 xl:min-w-8 xl:rounded-lg xl:text-xs"
        >
          «
        </button>
        <button
          type="button"
          aria-label="Previous page"
          disabled={safePage <= 1}
          onClick={() => onPageChange(Math.max(1, safePage - 1))}
          className="flex h-11 min-w-11 items-center justify-center rounded-xl border border-[#8aa0ad] bg-white text-sm text-[#1b2533] shadow-sm transition hover:bg-[#e7f6f8] disabled:cursor-not-allowed disabled:opacity-40 xl:h-8 xl:min-w-8 xl:rounded-lg xl:text-xs"
        >
          ‹
        </button>
        {pageIndexList.map((n, idx) => (
          <span key={n} className="flex items-center">
            {idx > 0 && pageIndexList[idx - 1] !== n - 1 ? (
              <span className="px-1.5 text-xs font-medium text-slate-400" aria-hidden>
                …
              </span>
            ) : null}
            <button
              type="button"
              aria-label={`Page ${n}`}
              aria-current={n === safePage ? 'page' : undefined}
              onClick={() => onPageChange(n)}
              className={`flex h-11 min-w-11 items-center justify-center rounded-xl border px-2 text-sm font-semibold shadow-sm transition xl:h-8 xl:min-w-8 xl:rounded-lg xl:px-2 xl:text-xs ${
                n === safePage
                  ? 'border-[#0f6b7a] bg-[#0f6b7a] text-white'
                  : 'border-[#8aa0ad] bg-white text-[#1b2533] hover:bg-[#e7f6f8]'
              }`}
            >
              {n}
            </button>
          </span>
        ))}
        <button
          type="button"
          aria-label="Next page"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(Math.min(totalPages, safePage + 1))}
          className="flex h-11 min-w-11 items-center justify-center rounded-xl border border-[#8aa0ad] bg-white text-sm text-[#1b2533] shadow-sm transition hover:bg-[#e7f6f8] disabled:cursor-not-allowed disabled:opacity-40 xl:h-8 xl:min-w-8 xl:rounded-lg xl:text-xs"
        >
          ›
        </button>
        <button
          type="button"
          aria-label="Last page"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(totalPages)}
          className="flex h-11 min-w-11 items-center justify-center rounded-xl border border-[#8aa0ad] bg-white text-sm text-[#1b2533] shadow-sm transition hover:bg-[#e7f6f8] disabled:cursor-not-allowed disabled:opacity-40 xl:h-8 xl:min-w-8 xl:rounded-lg xl:text-xs"
        >
          »
        </button>
      </div>
    </div>
  );
}
