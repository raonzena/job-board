import type { Job, SourceResult } from "../types";
import { fetchJson } from "../http";
import { isOpenJob, parseDeadline, recencySortKey } from "../parse";

type WantedJob = {
  id: number;
  status?: string;
  position?: string;
  due_time?: string | null;
  annual_from?: number | null;
  annual_to?: number | null;
  company?: { name?: string };
  logo_img?: { thumb?: string; origin?: string };
  address?: {
    location?: string;
    district?: string;
    full_location?: string;
  };
  category_tags?: { parent_id: number; id: number }[];
};

type WantedResponse = { data?: WantedJob[] };

export async function collectWanted(params: {
  keyword: string;
  wantedTag?: number;
  wantedLocation?: string;
  years?: number;
}): Promise<SourceResult> {
  const source = "wanted" as const;
  try {
    const qs = new URLSearchParams({
      country: "kr",
      job_sort: "job.latest_order",
      years: String(params.years ?? -1),
      limit: "50",
      locations: params.wantedLocation ?? "all",
    });
    if (params.wantedTag) qs.set("tag_type_ids", String(params.wantedTag));
    else if (params.keyword) qs.set("keyword", params.keyword);

    const payload = await fetchJson<WantedResponse>(
      `https://www.wanted.co.kr/api/v4/jobs?${qs.toString()}`,
    );
    const jobs: Job[] = [];

    for (const [index, row] of (payload.data ?? []).entries()) {
      if (!row.id) continue;
      const locParts = [row.address?.location, row.address?.district].filter(Boolean);
      const location = locParts.join(" ") || row.address?.full_location || null;
      const from = row.annual_from ?? null;
      const to = row.annual_to ?? null;
      const deadline = parseDeadline(row.due_time);
      const closed = row.status != null && row.status !== "active";
      const newcomer = from === 0;
      jobs.push({
        id: `wanted:${row.id}`,
        source,
        url: `https://www.wanted.co.kr/wd/${row.id}`,
        title: row.position ?? "",
        company: row.company?.name ?? "",
        logoUrl: row.logo_img?.thumb || row.logo_img?.origin || null,
        location,
        experienceLabel: experienceLabel(from, to),
        experienceMin: from,
        experienceMax: to,
        experienceIrrelevant: from == null && to == null,
        newcomer,
        salaryLabel: null,
        salaryMin: null,
        salaryMax: null,
        tags: [],
        postedAt: null,
        deadline,
        isOpen: isOpenJob(deadline, undefined, closed),
        sortKey: recencySortKey(null, index),
      });
    }

    return { source, jobs };
  } catch (error) {
    return { source, jobs: [], error: errorMessage(error) };
  }
}

function experienceLabel(from: number | null, to: number | null): string | null {
  if (from == null && to == null) return null;
  if (from === 0 && (to == null || to === 0)) return "신입";
  if (from === 0) return `신입–경력 ${to}년`;
  if (from != null && to != null) return `경력 ${from}–${to}년`;
  if (from != null) return `경력 ${from}년↑`;
  return `경력 ~${to}년`;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "원티드 조회 실패";
}
