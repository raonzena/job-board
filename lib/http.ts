const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

export async function fetchUpstream(
  url: string,
  init: RequestInit = {},
  timeoutMs = 12000,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      ...init,
      signal: controller.signal,
      cache: "no-store",
      headers: {
        "User-Agent": UA,
        "Accept-Language": "ko-KR,ko;q=0.9,en;q=0.8",
        ...(init.headers ?? {}),
      },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return res;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchJson<T>(url: string, timeoutMs = 12000): Promise<T> {
  const res = await fetchUpstream(
    url,
    { headers: { Accept: "application/json, text/plain, */*" } },
    timeoutMs,
  );
  return (await res.json()) as T;
}

export async function fetchHtml(url: string, timeoutMs = 14000): Promise<string> {
  const res = await fetchUpstream(
    url,
    { headers: { Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8" } },
    timeoutMs,
  );
  return await res.text();
}
