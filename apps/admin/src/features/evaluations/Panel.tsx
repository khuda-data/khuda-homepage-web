import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

// 채점 화면에서 쓰는 카드와 제목. 지원서 상세 화면의 카드와 모양을 맞춘다.
export const Panel = ({ children, className }: { children: ReactNode; className?: string }) => (
  <section className={cn("rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6", className)}>
    {children}
  </section>
);

export const PanelTitle = ({ children, right }: { children: ReactNode; right?: ReactNode }) => (
  <div className="mb-4 flex items-center justify-between gap-2">
    <h2 className="text-[15px] font-bold text-foreground">{children}</h2>
    {right}
  </div>
);

export const LockedBadge = () => (
  <span className="rounded-md bg-[#fff0f1] px-2 py-0.5 text-xs font-semibold text-[#f04452]">마감됨</span>
);

export const SharedHint = ({ children }: { children: ReactNode }) => (
  <p className="mt-1 text-xs text-muted-foreground">{children}</p>
);
