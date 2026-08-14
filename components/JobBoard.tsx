"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ALL_SOURCES, SOURCE_META } from "@/lib/constants";
import type { JobSource, JobsResponse } from "@/lib/types";
import { FilterBar } from "./FilterBar";
import { JobCard } from "./JobCard";
import { Pagination } from "./Pagination";

const EMPTY: JobsResponse = {
  jobs: [],
  total: 0,
  page: 1,
  pageSize: 12,
  totalPages: 1,
  sources: {
    jobkorea: { ok: true, count: 0 },
    saramin: { ok: true, count: 0 },
    rallit: { ok: true, count: 0 },
    jumpit: { ok: true, count: 0 },
    wanted: { ok: true, count: 0 },
  },
};

export function JobBoard() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filters = useMemo(() => parseFilters(searchParams), [searchParams]);
  const requestKey = searchParams.toString();
  const [data, setData] = useState<JobsResponse>(EMPTY);
  const [fetchedKey, setFetchedKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const loading = fetchedKey !== requestKey;

  const updateParams = useCallback(
    (patch: Record<string, string | number | string[]>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(patch)) {
        const raw = Array.isArray(value) ? value.join(",") : String(value);
        if (!raw || raw === "all" || (key === "page" && raw === "1")) next.delete(key);
        else next.set(key, raw);
      }
      if (!("page" in patch)) next.delete("page");
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: true });
    },
    [pathname, router, searchParams],
  );

  useEffect(() => {
    const controller = new AbortController();
    const qs = new URLSearchParams({
      category: filters.category,
      experience: filters.experience,
      location: filters.location,
      salary: filters.salary,
      page: String(filters.page),
      sources: filters.sources.join(","),
    });

    fetch(`/api/jobs?${qs.toString()}`, { signal: controller.signal })
      .then(async (res) => {
        const json = (await res.json()) as JobsResponse & { error?: string };
        if (!res.ok) throw new Error(json.error || "공고를 불러오지 못했습니다.");
        setData(json);
        setError(null);
        setFetchedKey(requestKey);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "공고를 불러오지 못했습니다.");
        setFetchedKey(requestKey);
      });

    return () => controller.abort();
  }, [filters, requestKey]);

  const failedSources = ALL_SOURCES.filter((s) => data.sources[s] && !data.sources[s].ok);

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-16 pt-8 sm:px-6 lg:px-8">
      <header className="mb-8">
        <p className="mb-2 text-sm font-semibold tracking-wide text-blue-600">열린 공고만 · 최신순</p>
        <h1 className="text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">공고모아</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-500 sm:text-base">
          잡코리아, 사람인, 랠릿, 점핏, 원티드에서 진행 중인 채용공고를 한곳에서 확인하세요.
        </p>
      </header>

      <FilterBar
        value={filters}
        onChange={(next) =>
          updateParams({
            category: next.category,
            experience: next.experience,
            location: next.location,
            salary: next.salary,
            sources: next.sources,
            page: 1,
          })
        }
      />

      <div className="mt-6 mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <p className="text-sm text-stone-600">
          {loading ? (
            "공고를 모으는 중입니다…"
          ) : (
            <>
              열린 공고 <span className="font-semibold text-stone-900">{data.total.toLocaleString()}</span>
              건 · 페이지당 12개
            </>
          )}
        </p>
        {failedSources.length > 0 && !loading ? (
          <p className="text-xs text-amber-700">
            {failedSources.map((s) => SOURCE_META[s].label).join(", ")} 응답이 지연되어 제외했습니다.
          </p>
        ) : null}
      </div>

      {error ? (
        <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-10 text-center text-sm text-red-700">
          {error}
        </div>
      ) : loading ? (
        <JobGridSkeleton />
      ) : data.jobs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white px-4 py-16 text-center">
          <p className="text-base font-semibold text-stone-800">조건에 맞는 열린 공고가 없습니다.</p>
          <p className="mt-1 text-sm text-stone-500">직군이나 지역 조건을 조금 넓혀 다시 검색해 보세요.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {data.jobs.map((job) => (
            <JobCard key={job.id} job={job} />
          ))}
        </div>
      )}

      <div className="mt-10">
        <Pagination
          page={data.page}
          totalPages={data.totalPages}
          onChange={(page) => updateParams({ page })}
        />
      </div>
    </div>
  );
}

function JobGridSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: 12 }).map((_, i) => (
        <div
          key={i}
          className="h-64 animate-pulse rounded-2xl border border-stone-200 bg-white p-5"
        >
          <div className="mb-4 flex items-center gap-3">
            <div className="h-11 w-11 rounded-xl bg-stone-100" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-24 rounded bg-stone-100" />
              <div className="h-3 w-16 rounded bg-stone-100" />
            </div>
          </div>
          <div className="mb-3 h-4 w-11/12 rounded bg-stone-100" />
          <div className="mb-6 h-4 w-2/3 rounded bg-stone-100" />
          <div className="flex gap-2">
            <div className="h-6 w-16 rounded bg-stone-100" />
            <div className="h-6 w-20 rounded bg-stone-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

function parseFilters(searchParams: URLSearchParams) {
  const sources = (searchParams.get("sources")?.split(",") ?? ALL_SOURCES).filter(
    (s): s is JobSource => ALL_SOURCES.includes(s as JobSource),
  );
  return {
    category: searchParams.get("category") ?? "all",
    experience: searchParams.get("experience") ?? "all",
    location: searchParams.get("location") ?? "all",
    salary: searchParams.get("salary") ?? "all",
    page: Number(searchParams.get("page") ?? "1") || 1,
    sources: sources.length ? sources : ALL_SOURCES,
  };
}
