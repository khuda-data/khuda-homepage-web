import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { Download, Lock, LockOpen, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAuth } from "@/auth/AuthContext";
import { TRACK_OPTIONS, normalizeTrack } from "@/types/application";
import {
  APPLICATION_STATUSES,
  STAGE_LABEL,
  STATUS_LABEL,
  formatScore,
  isLocked,
  useEvaluationConfig,
  useRanking,
  useSetLock,
  useUpdateStatus,
  type ApplicationStatus,
  type RankingSort,
  type Stage,
} from "./api";
import { exportRankingXlsx } from "./rankingXlsx";

const STATUS_STYLE: Record<string, string> = {
  accepted: "text-[#1b64da]",
  rejected: "text-[#f04452]",
  reviewing: "text-[#333d4b]",
  submitted: "text-muted-foreground",
};

const LockToggle = ({ stage }: { stage: Stage }) => {
  const { data: config } = useEvaluationConfig();
  const setLock = useSetLock();
  const locked = isLocked(config, stage);

  const toggle = async () => {
    const message = locked
      ? `${STAGE_LABEL[stage]} 채점 마감을 풀까요? 운영진이 다시 점수를 고칠 수 있게 됩니다.`
      : `${STAGE_LABEL[stage]} 채점을 마감할까요? 마감하면 운영진이 이 단계 점수를 고칠 수 없습니다.`;
    if (!window.confirm(message)) return;
    try {
      await setLock.mutateAsync({ stage, locked: !locked });
    } catch (e) {
      window.alert(e instanceof Error ? e.message : "요청에 실패했습니다.");
    }
  };

  return (
    <Button variant={locked ? "secondary" : "outline"} onClick={toggle} disabled={!config || setLock.isPending}>
      {locked ? <Lock className="size-4" /> : <LockOpen className="size-4" />}
      {STAGE_LABEL[stage]} {locked ? "마감됨 (풀기)" : "채점 마감"}
    </Button>
  );
};

const StatusSelect = ({ applicationId, status }: { applicationId: number; status: string }) => {
  const update = useUpdateStatus();
  return (
    <Select
      value={status}
      onValueChange={(v) => update.mutate({ applicationId, status: v as ApplicationStatus })}
      disabled={update.isPending}
    >
      <SelectTrigger className={cn("h-8 w-24 text-xs font-semibold", STATUS_STYLE[status])}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {APPLICATION_STATUSES.map((s) => (
          <SelectItem key={s} value={s}>
            {STATUS_LABEL[s]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};

const ScoreCell = ({ average, count }: { average?: number; count: number }) => (
  <span className="tabular-nums">
    {formatScore(average)}
    <span className="ml-1 text-xs text-muted-foreground">({count}명)</span>
  </span>
);

// 최종 관리자 전용 종합 순위
export const RankingPage = () => {
  const { isSuper } = useAuth();
  const [sort, setSort] = useState<RankingSort>("final");
  const [track, setTrack] = useState<string>("all");
  const { data, isLoading, isError, error, refetch, isFetching } = useRanking(sort, track === "all" ? null : track);
  const { data: config } = useEvaluationConfig();

  if (!isSuper) return <Navigate to="/applications" replace />;

  const rows = data?.rows ?? [];
  const trackLabel = track === "all" ? "전체" : normalizeTrack(track);

  return (
    <div className="animate-fade-up space-y-5">
      <div>
        <h1 className="text-xl font-bold">종합 순위</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          YB 지원자 {data?.total ?? 0}명 · 점수는 100점 환산 평균 · 최종 = 서류 50% + 면접 50%
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Select value={sort} onValueChange={(v) => setSort(v as RankingSort)}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="final">최종 점수 순</SelectItem>
            <SelectItem value="document">서류 점수 순</SelectItem>
          </SelectContent>
        </Select>
        <Select value={track} onValueChange={setTrack}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">전체 트랙</SelectItem>
            {TRACK_OPTIONS.map((t) => (
              <SelectItem key={t.id} value={t.id}>
                {t.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button variant="outline" onClick={() => refetch()} disabled={isFetching}>
          <RefreshCw className={cn("size-4", isFetching && "animate-spin")} />
          새로고침
        </Button>
        <Button
          variant="outline"
          disabled={rows.length === 0}
          onClick={() => data && exportRankingXlsx(data, config, `khuda-ranking-${sort}-${trackLabel}.xlsx`)}
        >
          <Download className="size-4" />
          엑셀 내보내기
        </Button>
        <div className="flex flex-wrap gap-2 sm:ml-auto">
          <LockToggle stage="document" />
          <LockToggle stage="interview" />
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-16 text-center">순위</TableHead>
              <TableHead>이름</TableHead>
              <TableHead>트랙</TableHead>
              <TableHead className="text-right">서류</TableHead>
              <TableHead className="text-right">면접</TableHead>
              <TableHead className="text-right">최종</TableHead>
              <TableHead className="w-28">상태</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell colSpan={7}>
                    <Skeleton className="h-6 w-full" />
                  </TableCell>
                </TableRow>
              ))
            ) : isError ? (
              <TableRow>
                <TableCell colSpan={7} className="py-12 text-center text-sm text-[#f04452]">
                  {error instanceof Error ? error.message : "순위를 불러오지 못했습니다."}
                </TableCell>
              </TableRow>
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-12 text-center text-sm text-muted-foreground">
                  {trackLabel} 트랙에 채점 대상 지원서가 없습니다.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row) => (
                <TableRow key={row.application_id}>
                  <TableCell className="text-center font-bold tabular-nums">{row.rank ?? "-"}</TableCell>
                  <TableCell>
                    <Link to={`/applications/${row.application_id}`} className="font-medium hover:underline">
                      {row.name || "이름 미상"}
                    </Link>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{normalizeTrack(row.track) || "-"}</TableCell>
                  <TableCell className="text-right">
                    <ScoreCell {...row.document} />
                  </TableCell>
                  <TableCell className="text-right">
                    <ScoreCell {...row.interview} />
                  </TableCell>
                  <TableCell className="text-right font-bold tabular-nums">{formatScore(row.final_score)}</TableCell>
                  <TableCell>
                    <StatusSelect applicationId={row.application_id} status={row.status} />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <p className="text-xs text-muted-foreground">
        점수가 같으면 같은 순위입니다. 최종 점수 순에서는 서류와 면접 점수가 모두 있어야 순위가 매겨지고, 점수가
        없는 지원자는 맨 아래에 놓입니다.
      </p>
    </div>
  );
};
