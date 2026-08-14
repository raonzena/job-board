"use client";

import { SOURCE_META } from "@/lib/constants";
import type { Job } from "@/lib/types";

export function JobCard({ job }: { job: Job }) {
  const meta = SOURCE_META[job.source];
  const posted = formatPosted(job.postedAt);
  const deadline = formatDeadline(job.deadline);

  return (
    <article className="group flex h-full flex-col rounded-2xl border border-stone-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(28,25,23,0.04)] transition hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-[0_12px_30px_rgba(28,25,23,0.08)]">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <CompanyMark name={job.company} logoUrl={job.logoUrl} />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-stone-800">{job.company}</p>
            <p className="truncate text-xs text-stone-500">{job.location ?? "지역 미기재"}</p>
          </div>
        </div>
        <span
          className="shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold"
          style={{ color: meta.color, background: meta.bg }}
        >
          {meta.label}
        </span>
      </div>

      <h2 className="mb-3 line-clamp-2 min-h-12 text-[15px] font-semibold leading-6 text-stone-900">
        {job.title}
      </h2>

      <div className="mb-3 flex flex-wrap gap-1.5 text-xs text-stone-600">
        {job.experienceLabel ? <MetaChip>{job.experienceLabel}</MetaChip> : null}
        <MetaChip>{job.salaryLabel ?? "연봉 미공개"}</MetaChip>
      </div>

      {job.tags.length > 0 ? (
        <p className="mb-4 line-clamp-1 text-xs text-stone-400">
          {job.tags.slice(0, 4).join(" · ")}
        </p>
      ) : (
        <div className="mb-4" />
      )}

      <div className="mt-auto flex items-center justify-between gap-2 border-t border-stone-100 pt-3">
        <p className="text-[11px] text-stone-400">
          {posted}
          {deadline ? ` · ${deadline}` : ""}
        </p>
        <a
          href={job.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center rounded-full bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white transition group-hover:bg-blue-600"
        >
          공고 보기
        </a>
      </div>
    </article>
  );
}

function MetaChip({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-md bg-stone-50 px-2 py-1 text-stone-600 ring-1 ring-stone-200/80">
      {children}
    </span>
  );
}

function CompanyMark({ name, logoUrl }: { name: string; logoUrl: string | null }) {
  const letter = name.trim().charAt(0) || "?";
  return (
    <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-stone-100 ring-1 ring-stone-200/80">
      <span className="text-sm font-bold text-stone-500">{letter}</span>
      {logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={logoUrl}
          alt=""
          className="absolute inset-0 h-full w-full bg-white object-contain p-1"
        />
      ) : null}
    </div>
  );
}

function formatPosted(postedAt: string | null): string {
  if (!postedAt) return "최근 등록";
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  if (postedAt === today) return "오늘 등록";
  const [y, m, d] = postedAt.split("-");
  if (y === today.slice(0, 4)) return `${Number(m)}/${Number(d)} 등록`;
  return `${postedAt.replaceAll("-", ".")} 등록`;
}

function formatDeadline(deadline: string | null): string | null {
  if (!deadline) return "상시채용";
  const [y, m, d] = deadline.split("-");
  const year = new Date().getFullYear().toString();
  return y === year ? `~ ${Number(m)}/${Number(d)}` : `~ ${deadline.replaceAll("-", ".")}`;
}
