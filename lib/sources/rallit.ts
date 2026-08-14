import type { Job, SourceResult } from "../types";
import { RALLIT_REGION } from "../constants";
import { fetchJson } from "../http";
import { isOpenJob, parseDeadline, parsePostedAt, recencySortKey } from "../parse";

type RallitItem = {
  id: number;
  title?: string;
  companyName?: string;
  companyRepresentativeImage?: string;
  addressRegion?: string;
  startedAt?: string;
  endedAt?: string;
  jobLevel?: string;
  jobLevels?: string[];
  jobSkillKeywords?: string[];
  status?: { code?: string; name?: string };
  url?: string;
};

type RallitResponse = {
  data?: { items?: RallitItem[]; totalPage?: number };
};

export async function collectRallit(params: {
  keyword: string;
}): Promise<SourceResult> {
  const source = "rallit" as const;
  try {
    const rows: RallitItem[] = [];
    for (const page of [1, 2]) {
      const qs = new URLSearchParams({
        pageNumber: String(page),
        pageSize: "30",
      });
      if (params.keyword) qs.set("keyword", params.keyword);
      const payload = await fetchJson<RallitResponse>(
        `https://www.rallit.com/api/v1/position?${qs.toString()}`,
      );
      const batch = payload.data?.items ?? [];
      rows.push(...batch);
      if (batch.length < 30) break;
    }

    const jobs: Job[] = [];
    const seen = new Set<number>();

    for (const [index, row] of rows.entries()) {
      if (!row.id || seen.has(row.id)) continue;
      seen.add(row.id);
      const levels = row.jobLevels?.length ? row.jobLevels : row.jobLevel ? [row.jobLevel] : [];
      const exp = rallitExperience(levels);
      const deadline = parseDeadline(row.endedAt);
      const postedAt = parsePostedAt(row.startedAt);
      const closed = row.status?.code != null && row.status.code !== "HIRING";
      const region = row.addressRegion
        ? RALLIT_REGION[row.addressRegion] ?? row.addressRegion
        : null;

      jobs.push({
        id: `rallit:${row.id}`,
        source,
        url: row.url || `https://www.rallit.com/positions/${row.id}`,
        title: row.title ?? "",
        company: row.companyName ?? "",
        logoUrl: row.companyRepresentativeImage || null,
        location: region,
        experienceLabel: exp.label,
        experienceMin: exp.min,
        experienceMax: exp.max,
        experienceIrrelevant: exp.irrelevant,
        newcomer: exp.newcomer,
        salaryLabel: null,
        salaryMin: null,
        salaryMax: null,
        tags: (row.jobSkillKeywords ?? []).slice(0, 6),
        postedAt,
        deadline,
        isOpen: isOpenJob(deadline, undefined, closed),
        sortKey: recencySortKey(postedAt, index),
      });
    }

    return { source, jobs };
  } catch (error) {
    return {
      source,
      jobs: [],
      error: error instanceof Error ? error.message : "랠릿 조회 실패",
    };
  }
}

function rallitExperience(levels: string[]): {
  label: string | null;
  min: number | null;
  max: number | null;
  irrelevant: boolean;
  newcomer: boolean;
} {
  const set = new Set(levels);
  const irrelevant = set.has("IRRELEVANT") || set.size === 0;
  const newcomer = set.has("BEGINNER") || set.has("INTERN");
  const ranges: [number, number][] = [];
  if (set.has("INTERN") || set.has("BEGINNER")) ranges.push([0, 0]);
  if (set.has("JUNIOR")) ranges.push([1, 3]);
  if (set.has("MIDDLE")) ranges.push([4, 7]);
  if (set.has("SENIOR")) ranges.push([8, 99]);
  if (irrelevant && ranges.length === 0) {
    return { label: "경력무관", min: null, max: null, irrelevant: true, newcomer };
  }
  const min = ranges.length ? Math.min(...ranges.map((r) => r[0])) : null;
  const max = ranges.length ? Math.max(...ranges.map((r) => r[1])) : null;
  const labels = levels
    .map((l) => ({
      INTERN: "인턴",
      BEGINNER: "신입",
      JUNIOR: "주니어",
      MIDDLE: "미들",
      SENIOR: "시니어",
      IRRELEVANT: "경력무관",
    }[l] ?? l))
    .filter(Boolean);
  return {
    label: labels.join("·") || null,
    min,
    max,
    irrelevant,
    newcomer,
  };
}
