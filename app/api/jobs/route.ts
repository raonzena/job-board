import { NextRequest, NextResponse } from "next/server";
import { queryJobs } from "@/lib/aggregate";
import { ALL_SOURCES } from "@/lib/constants";
import type { JobSource } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const sourcesParam = searchParams.get("sources");
  const sources = sourcesParam
    ? (sourcesParam.split(",").filter((s): s is JobSource =>
        ALL_SOURCES.includes(s as JobSource),
      ) as JobSource[])
    : ALL_SOURCES;

  try {
    const data = await queryJobs({
      category: searchParams.get("category") ?? "all",
      experience: searchParams.get("experience") ?? "all",
      location: searchParams.get("location") ?? "all",
      salary: searchParams.get("salary") ?? "all",
      page: Number(searchParams.get("page") ?? "1"),
      sources,
    });
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json(
      {
        jobs: [],
        total: 0,
        page: 1,
        pageSize: 12,
        totalPages: 1,
        sources: {},
        error: error instanceof Error ? error.message : "공고를 불러오지 못했습니다.",
      },
      { status: 500 },
    );
  }
}
