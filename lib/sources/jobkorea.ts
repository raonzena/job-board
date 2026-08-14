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

export async function collectJobkorea(params: {
  keyword: string;
}): Promise<SourceResult> {
  const source = "jobkorea" as const;
  try {
    const q = encodeURIComponent(params.keyword || "채용");
    const html = await fetchHtml(`https://www.jobkorea.co.kr/Search/?stext=${q}`);
    const $ = cheerio.load(html);
    const jobs: Job[] = [];
    const seen = new Set<string>();

    const cards = $('[data-sentry-component="CardJob"], div.shadow-list');
    cards.each((index, el) => {
      const $el = $(el);
      const href =
        $el.find('a[href*="GI_Read"]').first().attr("href") ||
        $el.find("a[href*='/Recruit/GI_Read']").first().attr("href") ||
        "";
      const idMatch = href.match(/GI_Read\/(\d+)/);
      if (!idMatch) return;
      const gid = idMatch[1];
      if (seen.has(gid)) return;
      seen.add(gid);

      const title =
        $el.find('[data-sentry-component="Title"] span').first().text().trim() ||
        $el.find("a[href*='GI_Read'] span").first().text().trim();
      if (!title) return;

      const logo = $el.find("img").first();
      const logoUrl = absUrl(logo.attr("src"));
      const companyFromAlt = (logo.attr("alt") || "").replace(/\s*로고$/, "").trim();
      const company =
        companyFromAlt ||
        $el.find("a[href*='GI_Read'] span").eq(1).text().trim() ||
        "";

      const text = $el.text().replace(/\s+/g, " ").trim();
      const salaryRaw = text.match(/연봉\s?[\d,]+\s?~?\s?[\d,]*\s?만원|회사내규|면접\s?후\s?결정/)?.[0];
      const expRaw =
        text.match(/신입·경력\d+년↑|신입|경력무관|경력\d+\s*[~\-–]\s*\d+년|경력\d+년↑|경력\d+년/)?.[0] ??
        null;
      const locRaw =
        text.match(
          /(서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주)(?:\s?[가-힣]+[시군구])?/,
        )?.[0] ?? null;
      const deadlineRaw =
        text.match(/D-\d+|오늘마감|내일마감|상시채용|상시|~\s?\d{1,2}[./]\d{1,2}/)?.[0] ?? null;
      const postedRaw = text.match(/오늘|어제|\d+시간 전|\d+일 전|등록일\s*\d{2}[./]\d{2}[./]\d{2}/)?.[0] ?? null;
      const salary = parseSalary(salaryRaw);
      const exp = parseExperience(expRaw);
      const deadline = parseDeadline(deadlineRaw);
      const postedAt = /오늘/.test(text) ? todayKst() : parsePostedAt(postedRaw);
      const closed = /마감/.test(text) && !/오늘마감|내일마감/.test(text);

      const tags =
        text
          .match(/[가-힣A-Za-z·]+(?:개발|엔지니어|디자이너|기획|마케팅|영업)/g)
          ?.slice(0, 4) ?? [];

      jobs.push({
        id: `jobkorea:${gid}`,
        source,
        url: `https://www.jobkorea.co.kr/Recruit/GI_Read/${gid}`,
        title,
        company,
        logoUrl,
        location: extractRegion(locRaw),
        experienceLabel: exp.label,
        experienceMin: exp.min,
        experienceMax: exp.max,
        experienceIrrelevant: exp.irrelevant,
        newcomer: exp.newcomer,
        salaryLabel: salary.label,
        salaryMin: salary.min,
        salaryMax: salary.max,
        tags,
        postedAt,
        deadline,
        isOpen: isOpenJob(deadline, undefined, closed),
        sortKey: recencySortKey(postedAt, index),
      });
    });

    return { source, jobs };
  } catch (error) {
    return {
      source,
      jobs: [],
      error: error instanceof Error ? error.message : "잡코리아 조회 실패",
    };
  }
}

function absUrl(src: string | undefined): string | null {
  if (!src) return null;
  if (src.startsWith("//")) return `https:${src}`;
  if (src.startsWith("/")) return `https://www.jobkorea.co.kr${src}`;
  return src;
}
