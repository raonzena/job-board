import type { Job, SourceResult } from "../types";
import { fetchJson } from "../http";
import { isOpenJob, parseDeadline, recencySortKey } from "../parse";

type JumpitPosition = {
  id: number;
  title?: string;
  companyName?: string;
  logo?: string;
  jobCategory?: string;
  techStacks?: string[];
  locations?: string[];
  newcomer?: boolean;
  minCareer?: number | null;
  maxCareer?: number | null;
  alwaysOpen?: boolean;
  closedAt?: string | null;
};

type JumpitResponse = {
  result?: { positions?: JumpitPosition[] };
};

export async function collectJumpit(params: {
  keyword: string;
}): Promise<SourceResult> {
  const source = "jumpit" as const;
  try {
    const pages = [1, 2];
    const rows: JumpitPosition[] = [];
    for (const page of pages) {
      const qs = new URLSearchParams({
        sort: "reg_dt",
        highlight: "false",
        page: String(page),
        size: "30",
      });
      if (params.keyword) qs.set("keyword", params.keyword);
      const payload = await fetchJson<JumpitResponse>(
        `https://jumpit-api.saramin.co.kr/api/positions?${qs.toString()}`,
      );
      const batch = payload.result?.positions ?? [];
      rows.push(...batch);
      if (batch.length < 30) break;
    }

    const jobs: Job[] = [];
    const seen = new Set<number>();

    for (const [index, row] of rows.entries()) {
      if (!row.id || seen.has(row.id)) continue;
      seen.add(row.id);
      const deadline = row.alwaysOpen ? null : parseDeadline(row.closedAt);
      const min = row.minCareer ?? null;
      const max = row.maxCareer ?? null;
      const newcomer = Boolean(row.newcomer);
      jobs.push({
        id: `jumpit:${row.id}`,
        source,
        url: `https://jumpit.saramin.co.kr/position/${row.id}`,
        title: stripHighlight(row.title ?? ""),
        company: row.companyName ?? "",
        logoUrl: row.logo || null,
        location: (row.locations ?? []).join(", ") || null,
        experienceLabel: jumpitExperience(newcomer, min, max),
        experienceMin: newcomer ? 0 : min,
        experienceMax: max,
        experienceIrrelevant: min == null && max == null && !newcomer,
        newcomer,
        salaryLabel: null,
        salaryMin: null,
        salaryMax: null,
        tags: [
          ...(row.jobCategory ? row.jobCategory.split(",").map((s) => s.trim()) : []),
          ...(row.techStacks ?? []),
        ].filter(Boolean).slice(0, 6),
        postedAt: null,
        deadline,
        isOpen: isOpenJob(deadline),
        sortKey: recencySortKey(null, index),
      });
    }

    return { source, jobs };
  } catch (error) {
    return {
      source,
      jobs: [],
      error: error instanceof Error ? error.message : "점핏 조회 실패",
    };
  }
}

function stripHighlight(title: string): string {
  return title.replace(/<\/?span[^>]*>/g, "");
}

function jumpitExperience(
  newcomer: boolean,
  min: number | null,
  max: number | null,
): string | null {
  if (newcomer && (min == null || min === 0) && (max == null || max === 0)) return "신입";
  if (min == null && max == null) return newcomer ? "신입" : null;
  if (newcomer) {
    if (min != null && max != null) return `신입·경력 ${min}–${max}년`;
    if (min != null) return `신입·경력 ${min}년↑`;
  }
  if (min != null && max != null) return `경력 ${min}–${max}년`;
  if (min != null) return `경력 ${min}년↑`;
  return null;
}
