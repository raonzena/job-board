import {
  ALL_SOURCES,
  CATEGORIES,
  EXPERIENCES,
  LOCATIONS,
  PAGE_SIZE,
  SALARIES,
} from "./constants";
import { matchesLocation, rangesOverlap } from "./parse";
import { collectJobkorea } from "./sources/jobkorea";
import { collectJumpit } from "./sources/jumpit";
import { collectRallit } from "./sources/rallit";
import { collectSaramin } from "./sources/saramin";
import { collectWanted } from "./sources/wanted";
import type { Job, JobSource, JobsResponse, SourceResult } from "./types";

export type JobQuery = {
  category: string;
  experience: string;
  location: string;
  salary: string;
  page: number;
  sources: JobSource[];
};

const cache = new Map<string, { at: number; results: SourceResult[] }>();
const CACHE_TTL_MS = 4 * 60 * 1000;

export async function queryJobs(input: Partial<JobQuery>): Promise<JobsResponse> {
  const query = normalizeQuery(input);
  const category = CATEGORIES.find((c) => c.value === query.category) ?? CATEGORIES[0];
  const experience = EXPERIENCES.find((e) => e.value === query.experience) ?? EXPERIENCES[0];
  const location = LOCATIONS.find((l) => l.value === query.location) ?? LOCATIONS[0];
  const salary = SALARIES.find((s) => s.value === query.salary) ?? SALARIES[0];

  const results = await collectAll({
    keyword: category.keyword,
    wantedTag: category.wantedTag,
    wantedLocation: location.wanted,
    years: experience.value === "newbie" ? 0 : -1,
    sources: query.sources,
  });

  const merged = dedupe(
    results.flatMap((r) => r.jobs).filter((job) => job.isOpen && job.title && job.company),
  );

  const filtered = merged.filter((job) => {
    if (!matchesExperience(job, experience)) return false;
    if (!matchesLocation(job.location, location.value)) return false;
    if (!matchesSalary(job, salary)) return false;
    return true;
  });

  filtered.sort((a, b) => b.sortKey - a.sortKey);

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(1, query.page), totalPages);
  const start = (page - 1) * PAGE_SIZE;

  const sources = Object.fromEntries(
    ALL_SOURCES.map((source) => {
      const row = results.find((r) => r.source === source);
      return [
        source,
        {
          ok: Boolean(row && !row.error),
          count: row?.jobs.length ?? 0,
          error: row?.error,
        },
      ];
    }),
  ) as JobsResponse["sources"];

  return {
    jobs: filtered.slice(start, start + PAGE_SIZE),
    total,
    page,
    pageSize: PAGE_SIZE,
    totalPages,
    sources,
  };
}

async function collectAll(params: {
  keyword: string;
  wantedTag?: number;
  wantedLocation?: string;
  years: number;
  sources: JobSource[];
}): Promise<SourceResult[]> {
  const key = JSON.stringify({
    keyword: params.keyword,
    wantedTag: params.wantedTag ?? null,
    wantedLocation: params.wantedLocation ?? null,
    years: params.years,
    sources: [...params.sources].sort(),
  });
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.results;

  const tasks: Promise<SourceResult>[] = [];
  if (params.sources.includes("wanted")) {
    tasks.push(
      collectWanted({
        keyword: params.keyword,
        wantedTag: params.wantedTag,
        wantedLocation: params.wantedLocation,
        years: params.years,
      }),
    );
  }
  if (params.sources.includes("jumpit")) tasks.push(collectJumpit({ keyword: params.keyword }));
  if (params.sources.includes("rallit")) tasks.push(collectRallit({ keyword: params.keyword }));
  if (params.sources.includes("jobkorea")) tasks.push(collectJobkorea({ keyword: params.keyword }));
  if (params.sources.includes("saramin")) tasks.push(collectSaramin({ keyword: params.keyword }));

  const settled = await Promise.all(tasks);
  cache.set(key, { at: Date.now(), results: settled });
  return settled;
}

function matchesExperience(
  job: Job,
  experience: (typeof EXPERIENCES)[number],
): boolean {
  if (experience.value === "all") return true;
  if (job.experienceIrrelevant) return true;
  if (experience.value === "newbie" && job.newcomer) return true;
  if (job.experienceMin == null && job.experienceMax == null) return true;
  return rangesOverlap(job.experienceMin, job.experienceMax, experience.min, experience.max);
}

function matchesSalary(job: Job, salary: (typeof SALARIES)[number]): boolean {
  if (salary.value === "all") return true;
  if (job.salaryMin == null && job.salaryMax == null) return true;
  return rangesOverlap(job.salaryMin, job.salaryMax, salary.min, salary.max);
}

function dedupe(jobs: Job[]): Job[] {
  const seen = new Set<string>();
  const out: Job[] = [];
  for (const job of jobs) {
    const key = `${job.source}:${job.url}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(job);
  }
  return out;
}

function normalizeQuery(input: Partial<JobQuery>): JobQuery {
  const sources = (input.sources ?? ALL_SOURCES).filter((s) => ALL_SOURCES.includes(s));
  return {
    category: input.category || "all",
    experience: input.experience || "all",
    location: input.location || "all",
    salary: input.salary || "all",
    page: Number(input.page) > 0 ? Number(input.page) : 1,
    sources: sources.length ? sources : ALL_SOURCES,
  };
}
