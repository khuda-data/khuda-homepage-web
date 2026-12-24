import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { RECRUITMENT_SCHEDULE } from "@/lib/constants";
import Apply from "@/views/Apply";

// 모집 기간에만 접근을 허용하므로 요청마다 날짜를 확인한다.
export const dynamic = "force-dynamic";

const DESCRIPTION = "KHUDA 지원하기. 모집 일정과 지원 절차를 확인하고 지원서를 작성하세요.";

export const metadata: Metadata = {
  title: "지원하기",
  description: DESCRIPTION,
  alternates: { canonical: "/apply" },
  openGraph: { title: "지원하기 | KHUDA", description: DESCRIPTION, url: "/apply" },
};

const breadcrumbJsonLd = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "홈", item: "https://www.khuda.co.kr" },
    { "@type": "ListItem", position: 2, name: "지원하기", item: "https://www.khuda.co.kr/apply" },
  ],
};

export default function Page() {
  // 모집 기간(시작 ~ 마감) 밖이면 404 처리한다.
  // 점검용으로 모집 기간과 상관없이 여는 경우는 두 가지뿐이다.
  // - 로컬: `next dev`에서 APPLY_PREVIEW=true로 띄울 때. 배포 빌드는 NODE_ENV가 production이라 해당하지 않는다.
  // - Vercel 미리보기 배포(PR마다 생기는 주소). VERCEL_ENV는 Vercel이 넣어 주며, 실제 사이트는 "production"이다.
  const isLocalPreview =
    (process.env.NODE_ENV !== "production" && process.env.APPLY_PREVIEW === "true") ||
    process.env.VERCEL_ENV === "preview";
  const now = Date.now();
  const start = new Date(RECRUITMENT_SCHEDULE.application.startISO).getTime();
  const end = new Date(RECRUITMENT_SCHEDULE.application.deadlineISO).getTime();
  if (!isLocalPreview && (now < start || now > end)) {
    notFound();
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify([breadcrumbJsonLd]) }}
      />
      <Suspense fallback={<div className="min-h-screen bg-background" />}>
        <Apply />
      </Suspense>
    </>
  );
}
