const REGION_RE =
  /(서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주|원격|재택)/;

export function todayKst(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function kstIso(date: string, endOfDay = false): string {
  return `${date}T${endOfDay ? "23:59:59" : "00:00:00"}+09:00`;
}

export function parseExperience(raw: string | null | undefined): {
  label: string | null;
  min: number | null;
  max: number | null;
  irrelevant: boolean;
  newcomer: boolean;
} {
  if (!raw) {
    return { label: null, min: null, max: null, irrelevant: false, newcomer: false };
  }
  const text = raw.replace(/\s+/g, "");
  const irrelevant = /경력무관|학력무관경력무관|무관/.test(text) && /경력무관|연차무관|무관/.test(text);
  const newcomer = /신입|인턴/.test(text);

  if (/경력무관/.test(text) && !/\d+년/.test(text)) {
    return { label: "경력무관", min: null, max: null, irrelevant: true, newcomer };
  }
  if (/^신입$/.test(text) || text === "신입채용") {
    return { label: "신입", min: 0, max: 0, irrelevant: false, newcomer: true };
  }

  const range = text.match(/경력(\d+)\s*[~\-–]\s*(\d+)년/);
  if (range) {
    const min = Number(range[1]);
    const max = Number(range[2]);
    return {
      label: newcomer ? `신입·경력 ${min}–${max}년` : `경력 ${min}–${max}년`,
      min: newcomer ? 0 : min,
      max,
      irrelevant,
      newcomer,
    };
  }

  const minOnly = text.match(/경력(\d+)년[↑이상]/) || text.match(/(\d+)년↑/);
  if (minOnly) {
    const min = Number(minOnly[1]);
    return {
      label: newcomer ? `신입·경력 ${min}년↑` : `경력 ${min}년↑`,
      min: newcomer ? 0 : min,
      max: 99,
      irrelevant,
      newcomer,
    };
  }

  if (newcomer && !/\d+년/.test(text)) {
    return { label: /인턴/.test(text) ? "인턴" : "신입", min: 0, max: 0, irrelevant, newcomer: true };
  }

  return { label: raw.trim() || null, min: null, max: null, irrelevant, newcomer };
}

export function parseSalary(raw: string | null | undefined): {
  label: string | null;
  min: number | null;
  max: number | null;
} {
  if (!raw) return { label: null, min: null, max: null };
  const text = raw.replace(/,/g, "");
  if (/회사내규|면접\s*후|협의|급여협의/.test(text)) {
    return { label: "협의", min: null, max: null };
  }
  const range = text.match(/(\d+)\s*[~\-–]\s*(\d+)\s*만원/);
  if (range) {
    return {
      label: `연봉 ${Number(range[1]).toLocaleString()}–${Number(range[2]).toLocaleString()}만원`,
      min: Number(range[1]),
      max: Number(range[2]),
    };
  }
  const minOnly = text.match(/(\d+)\s*만원\s*[~이상↑]/) || text.match(/연봉\s*(\d+)\s*만원~/);
  if (minOnly) {
    const min = Number(minOnly[1]);
    return { label: `연봉 ${min.toLocaleString()}만원~`, min, max: null };
  }
  const single = text.match(/연봉\s*(\d+)\s*만원/) || text.match(/(\d+)\s*만원/);
  if (single) {
    const min = Number(single[1]);
    if (min < 1000 && !/연봉/.test(text)) {
      return { label: null, min: null, max: null };
    }
    return { label: `연봉 ${min.toLocaleString()}만원`, min, max: min };
  }
  return { label: raw.trim() || null, min: null, max: null };
}

export function parseDeadline(raw: string | null | undefined, today = todayKst()): string | null {
  if (!raw) return null;
  const s = String(raw).trim();
  if (/상시|수시|채용시|공고시|always/i.test(s)) return null;
  if (/9999/.test(s) || s.startsWith("1970-01-01")) return null;

  const iso = s.match(/(20\d{2})[-./](\d{1,2})[-./](\d{1,2})/);
  if (iso) {
    return `${iso[1]}-${iso[2].padStart(2, "0")}-${iso[3].padStart(2, "0")}`;
  }

  const dMinus = s.match(/D-\s*(\d+)/i);
  if (dMinus) {
    const d = addDays(today, Number(dMinus[1]));
    return d;
  }
  if (/오늘\s*마감/.test(s)) return today;
  if (/내일\s*마감/.test(s)) return addDays(today, 1);

  const md = s.match(/~?\s*(\d{1,2})[./](\d{1,2})/);
  if (md) {
    const year = Number(today.slice(0, 4));
    let date = `${year}-${md[1].padStart(2, "0")}-${md[2].padStart(2, "0")}`;
    if (date < today) date = `${year + 1}-${md[1].padStart(2, "0")}-${md[2].padStart(2, "0")}`;
    return date;
  }
  return null;
}

export function parsePostedAt(raw: string | null | undefined, today = todayKst()): string | null {
  if (!raw) return null;
  const s = String(raw).trim();
  if (/오늘/.test(s)) return today;
  if (/어제/.test(s)) return addDays(today, -1);
  const hours = s.match(/(\d+)\s*시간\s*전/);
  if (hours) return today;
  const days = s.match(/(\d+)\s*일\s*전/);
  if (days) return addDays(today, -Number(days[1]));
  const ymd = s.match(/등록일\s*(\d{2})[./](\d{2})[./](\d{2})/);
  if (ymd) return `20${ymd[1]}-${ymd[2]}-${ymd[3]}`;
  const iso = s.match(/(20\d{2})[-./](\d{1,2})[-./](\d{1,2})/);
  if (iso) {
    return `${iso[1]}-${iso[2].padStart(2, "0")}-${iso[3].padStart(2, "0")}`;
  }
  if (/^\d{4}-\d{2}-\d{2}/.test(s) && !s.startsWith("1970-01-01") && !s.startsWith("9999")) {
    return s.slice(0, 10);
  }
  return null;
}

export function isOpenJob(deadline: string | null, today = todayKst(), extraClosed = false): boolean {
  if (extraClosed) return false;
  if (!deadline) return true;
  return deadline >= today;
}

export function extractRegion(text: string | null | undefined): string | null {
  if (!text) return null;
  const m = REGION_RE.exec(text);
  return m ? m[1].replace("재택", "원격") : text.trim() || null;
}

export function matchesLocation(jobLocation: string | null, selected: string): boolean {
  if (selected === "all") return true;
  const loc = jobLocation ?? "";
  if (selected === "원격") return /원격|재택|remote|전국/i.test(loc);
  if (selected === "경기") return /경기|판교|분당|수원|성남|고양|용인|안양|부천/.test(loc);
  if (selected === "서울") return /서울/.test(loc);
  return loc.includes(selected);
}

export function recencySortKey(postedAt: string | null, index: number, today = todayKst()): number {
  const base = postedAt ?? today;
  return Date.parse(`${base}T12:00:00+09:00`) - index;
}

export function rangesOverlap(
  aMin: number | null,
  aMax: number | null,
  bMin: number | null,
  bMax: number | null,
): boolean {
  const a0 = aMin ?? 0;
  const a1 = aMax ?? 99;
  const b0 = bMin ?? 0;
  const b1 = bMax ?? 99;
  return a0 <= b1 && b0 <= a1;
}

function addDays(ymd: string, days: number): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}
