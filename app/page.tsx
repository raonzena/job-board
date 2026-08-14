import { Suspense } from "react";
import { JobBoard } from "@/components/JobBoard";

export default function Home() {
  return (
    <div className="flex min-h-full flex-col">
      <Suspense fallback={<BoardFallback />}>
        <JobBoard />
      </Suspense>
      <footer className="mt-auto border-t border-stone-200/80 px-4 py-6 text-center text-xs text-stone-400">
        공고 정보는 각 채용 사이트의 공개 목록을 기준으로 하며, 지원은 원문 페이지에서 진행됩니다.
      </footer>
    </div>
  );
}

function BoardFallback() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-16 pt-8 sm:px-6 lg:px-8">
      <div className="mb-8 h-20 animate-pulse rounded-2xl bg-white/60" />
      <div className="mb-6 h-36 animate-pulse rounded-3xl bg-white" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 12 }).map((_, i) => (
          <div key={i} className="h-64 animate-pulse rounded-2xl bg-white" />
        ))}
      </div>
    </div>
  );
}
