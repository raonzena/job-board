"use client";

export function Pagination({
  page,
  totalPages,
  onChange,
}: {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}) {
  if (totalPages <= 1) return null;

  const items = pageItems(page, totalPages);

  return (
    <nav className="flex flex-wrap items-center justify-center gap-1.5" aria-label="페이지">
      <PageButton disabled={page <= 1} onClick={() => onChange(page - 1)}>
        이전
      </PageButton>
      {items.map((item, index) =>
        item === "…" ? (
          <span key={`e-${index}`} className="px-2 text-sm text-stone-400">
            …
          </span>
        ) : (
          <PageButton
            key={item}
            active={item === page}
            onClick={() => onChange(item)}
          >
            {item}
          </PageButton>
        ),
      )}
      <PageButton disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        다음
      </PageButton>
    </nav>
  );
}

function PageButton({
  children,
  onClick,
  disabled,
  active,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`min-w-9 rounded-lg px-3 py-2 text-sm font-medium transition ${
        active
          ? "bg-stone-900 text-white"
          : "bg-white text-stone-700 ring-1 ring-stone-200 hover:bg-stone-50"
      } disabled:cursor-not-allowed disabled:opacity-40`}
    >
      {children}
    </button>
  );
}

function pageItems(page: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const set = new Set([1, total, page, page - 1, page + 1, page - 2, page + 2]);
  const nums = [...set].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b);
  const out: (number | "…")[] = [];
  for (const n of nums) {
    const prev = out[out.length - 1];
    if (typeof prev === "number" && n - prev > 1) out.push("…");
    out.push(n);
  }
  return out;
}
