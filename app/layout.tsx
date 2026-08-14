import type { Metadata } from "next";
import { Noto_Sans_KR } from "next/font/google";
import "./globals.css";

const notoSansKr = Noto_Sans_KR({
  variable: "--font-noto-sans-kr",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "공고모아 — 열린 채용공고를 한곳에서",
  description:
    "잡코리아, 사람인, 랠릿, 점핏, 원티드의 진행 중인 채용공고를 직군·연차·지역·연봉으로 모아 봅니다.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${notoSansKr.variable} h-full antialiased`}>
      <body className="min-h-full bg-[#f4f1ea] font-sans text-stone-900">{children}</body>
    </html>
  );
}
