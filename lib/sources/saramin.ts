import * as cheerio from "cheerio";
import type { Job, SourceResult } from "../types";
import { fetchHtml } from "../http";
import {
  extractRegion,
  isOpenJob,
  parseDeadline,
  parseExperience,
  parsePostedAt,
  parseSalary,
  recencySortKey,
  todayKst,
} from "../parse";

export async function collectSaramin(params: {
  keyword: string;
}): Promise<SourceResult> {
  const source = "saramin" as const;
  try {
    const q = encodeURIComponent(params.keyword || "채용");
    const html = await fetchHtml(
      `https://www.saramin.co.kr/zf_user/search/recruit?searchword=${q}&recruitSort=reg_dt&recruitPageCount=40`,
    );
    const $ = cheerio.load(html);
    const jobs: Job[] = [];
    const seen = new Set<string>();

    $(".item_recruit").each((index, el) => {
      const $el = $(el);
      const link = $el.find(".job_tit a").first();
      const href = link.attr("href") || "";
      const rec =
        href.match(/rec_idx=(\d+)/)?.[1] || $el.attr("value") || "";
      if (!rec || seen.has(rec)) return;
      seen.add(rec);

      const title = (link.attr("title") || link.text()).trim();
      if (!title) return;

      const company = $el.find(".corp_name a").first().text().trim();
      const conditions = $el
        .find(".job_condition span")
        .map((_, span) => $(span).text().replace(/\s+/g, " ").trim())
        .get()
        .filter(Boolean);
      const postedRaw =
        $el.find(".job_day").first().text().trim() ||
        $el.text().match(/등록일\s*\d{2}[./]\d{2}[./]\d{2}/)?.[0] ||
        "";
      const deadlineRaw = $el.find(".job_date .date").first().text().trim();
      const badge = $el.find(".area_badge, .badge").text();
      const postedAt = /오늘/.test(badge) ? todayKst() : parsePostedAt(postedRaw);
      const sectors = $el
        .find(".job_sector a")
        .map((_, a) => $(a).text().trim())
        .get()
        .filter(Boolean);

      const loc = conditions[0] ?? null;
      const expRaw = conditions.find((c) => /신입|경력|인턴/.test(c)) ?? null;
      const salaryRaw = conditions.find((c) => /만원|연봉|내규|면접/.test(c)) ?? null;
      const exp = parseExperience(expRaw);
      const salary = parseSalary(salaryRaw);
      const deadline = parseDeadline(deadlineRaw);
      const logo = absUrl($el.find(".area_corp img").first().attr("src"));

      jobs.push({
        id: `saramin:${rec}`,
        source,
        url: `https://www.saramin.co.kr/zf_user/jobs/relay/view?rec_idx=${rec}`,
        title,
        company,
        logoUrl: logo,
        location: extractRegion(loc),
        experienceLabel: exp.label ?? expRaw,
        experienceMin: exp.min,
        experienceMax: exp.max,
        experienceIrrelevant: exp.irrelevant,
        newcomer: exp.newcomer,
        salaryLabel: salary.label,
        salaryMin: salary.min,
        salaryMax: salary.max,
        tags: sectors.slice(0, 5),
        postedAt,
        deadline,
        isOpen: isOpenJob(deadline),
        sortKey: recencySortKey(postedAt, index),
      });
    });

    return { source, jobs };
  } catch (error) {
    return {
      source,
      jobs: [],
      error: error instanceof Error ? error.message : "사람인 조회 실패",
    };
  }
}

function absUrl(src: string | undefined): string | null {
  if (!src) return null;
  if (src.startsWith("//")) return `https:${src}`;
  return src;
}
