import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDateTime } from "@/lib/format";
import { useAuth } from "@/auth/AuthContext";
import {
  STAGE_LABEL,
  formatScore,
  isLocked,
  useApplicationEvaluations,
  useEvaluationConfig,
  useSaveEvaluation,
  type Criterion,
  type Evaluation,
  type Stage,
} from "./api";
import { LockedBadge, Panel, PanelTitle, SharedHint } from "./Panel";

// 점수 범위가 좁으면(1~5점) 버튼으로, 넓으면(0~50점) 숫자 입력과 슬라이더로 받는다.
const BUTTON_RANGE_LIMIT = 10;

const ScoreInput = ({
  criterion,
  value,
  disabled,
  onChange,
}: {
  criterion: Criterion;
  value: number | undefined;
  disabled: boolean;
  onChange: (v: number | undefined) => void;
}) => {
  const { min, max } = criterion;

  if (max - min < BUTTON_RANGE_LIMIT) {
    const options = Array.from({ length: max - min + 1 }, (_, i) => min + i);
    return (
      <div className="flex gap-1.5">
        {options.map((n) => (
          <button
            key={n}
            type="button"
            disabled={disabled}
            onClick={() => onChange(n)}
            aria-pressed={value === n}
            className={cn(
              "h-9 w-9 rounded-lg border text-sm font-semibold tabular-nums transition-colors disabled:cursor-not-allowed disabled:opacity-60",
              value === n
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-background hover:border-primary/60"
            )}
          >
            {n}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <input
        type="range"
        min={min}
        max={max}
        value={value ?? min}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-2 flex-1 cursor-pointer accent-[#3182f6] disabled:cursor-not-allowed"
        aria-label={criterion.label}
      />
      <Input
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={value ?? ""}
        disabled={disabled}
        placeholder="-"
        onChange={(e) => {
          const raw = e.target.value;
          if (raw === "") return onChange(undefined);
          const n = Math.round(Number(raw));
          if (Number.isFinite(n)) onChange(Math.min(max, Math.max(min, n)));
        }}
        className="h-9 w-20 text-right tabular-nums"
      />
    </div>
  );
};

// 최종 관리자용: 이 단계의 모든 평가자 점수 표
const AllScoresTable = ({ criteria, evaluations }: { criteria: Criterion[]; evaluations: Evaluation[] }) => {
  if (evaluations.length === 0) return <p className="text-sm text-muted-foreground">아직 평가가 없습니다.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border text-xs text-muted-foreground">
            <th className="py-2 pr-3 text-left font-medium">평가자</th>
            {criteria.map((c) => (
              <th key={c.key} className="px-2 py-2 text-right font-medium" title={c.label}>
                {c.label}
              </th>
            ))}
            <th className="py-2 pl-2 text-right font-medium">100점 환산</th>
          </tr>
        </thead>
        <tbody>
          {evaluations.map((e) => (
            <tr key={e.evaluator_email} className="border-b border-border/60 last:border-0">
              <td className="py-2 pr-3">{e.evaluator_name || e.evaluator_email}</td>
              {criteria.map((c) => (
                <td key={c.key} className="px-2 py-2 text-right tabular-nums">
                  {e.scores[c.key] ?? "-"}
                </td>
              ))}
              <td className="py-2 pl-2 text-right font-semibold tabular-nums">{formatScore(e.score)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

interface Props {
  applicationId: string;
  stage: Stage;
}

// 한 단계(서류 또는 면접)의 내 평가 입력, 다른 운영진 의견, (최종 관리자) 전체 점수
export const EvaluationPanel = ({ applicationId, stage }: Props) => {
  const { isSuper } = useAuth();
  const { data: config, isLoading: configLoading } = useEvaluationConfig();
  const { data, isLoading } = useApplicationEvaluations(applicationId);
  const save = useSaveEvaluation(applicationId, stage);

  const criteria = useMemo(() => config?.criteria[stage] ?? [], [config, stage]);
  const maxTotal = config?.max_totals[stage] ?? 0;
  const noteMax = config?.note_max_len ?? 200;
  const locked = isLocked(config, stage);
  // 한줄평은 면접 평가에서만 받는다. 서류 평가는 코멘트 하나로 충분하다.
  const showNote = stage === "interview";
  const mine = data?.mine.find((e) => e.stage === stage);

  const [scores, setScores] = useState<Record<string, number | undefined>>({});
  const [comment, setComment] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);

  // 저장된 내 평가가 바뀌면(처음 불러올 때, 저장한 뒤) 입력칸을 맞춘다.
  const mineVersion = mine?.updated_at ?? "";
  useEffect(() => {
    setScores(mine ? { ...mine.scores } : {});
    setComment(mine?.comment ?? "");
    setNote(mine?.note ?? "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mineVersion, applicationId, stage]);

  const filled = criteria.every((c) => scores[c.key] !== undefined);
  const total = criteria.reduce((sum, c) => sum + (scores[c.key] ?? 0), 0);
  const dirty =
    !mine ||
    criteria.some((c) => scores[c.key] !== mine.scores[c.key]) ||
    comment.trim() !== (mine.comment ?? "") ||
    note.trim() !== (mine.note ?? "");

  const others = (data?.comments ?? []).filter((c) => c.stage === stage);
  const all = (data?.all ?? []).filter((e) => e.stage === stage);

  const handleSave = async () => {
    if (!filled) return;
    setError(null);
    try {
      const payload: Record<string, number> = {};
      criteria.forEach((c) => (payload[c.key] = scores[c.key] as number));
      await save.mutateAsync({ scores: payload, comment, note });
      setSavedAt(new Date().toISOString());
    } catch (e) {
      setError(e instanceof Error ? e.message : "저장에 실패했습니다.");
    }
  };

  if (configLoading || isLoading) {
    return (
      <Panel>
        <Skeleton className="h-5 w-24" />
        <Skeleton className="mt-4 h-24 w-full" />
      </Panel>
    );
  }

  return (
    <div className="space-y-4">
      <Panel>
        <PanelTitle right={locked ? <LockedBadge /> : mine ? <span className="text-xs text-muted-foreground">평가 완료</span> : null}>
          내 {STAGE_LABEL[stage]} 평가
        </PanelTitle>

        <div className="space-y-4">
          {criteria.map((c) => (
            <div key={c.key}>
              <div className="mb-1.5 flex items-baseline justify-between">
                <span className="text-sm font-semibold text-[#333d4b]">{c.label}</span>
                <span className="text-xs text-muted-foreground">
                  {c.min}~{c.max}점
                </span>
              </div>
              <ScoreInput
                criterion={c}
                value={scores[c.key]}
                disabled={locked}
                onChange={(v) => setScores((prev) => ({ ...prev, [c.key]: v }))}
              />
            </div>
          ))}
        </div>

        <div className="mt-5 flex items-baseline justify-between rounded-xl bg-muted px-4 py-3">
          <span className="text-sm text-muted-foreground">합계</span>
          <span className="text-sm">
            <b className="text-base tabular-nums">{filled ? total : "-"}</b>
            <span className="text-muted-foreground"> / {maxTotal}점</span>
            {filled && maxTotal > 0 && (
              <span className="ml-2 text-muted-foreground">(100점 환산 {formatScore((total / maxTotal) * 100)})</span>
            )}
          </span>
        </div>

        {showNote && (
        <div className="mt-5">
          <div className="flex items-baseline justify-between">
            <label className="text-sm font-semibold text-[#333d4b]" htmlFor={`note-${stage}`}>
              한줄평
            </label>
            <span className="text-xs tabular-nums text-muted-foreground">
              {note.length} / {noteMax}
            </span>
          </div>
          <Input
            id={`note-${stage}`}
            value={note}
            maxLength={noteMax}
            disabled={locked}
            onChange={(e) => setNote(e.target.value)}
            placeholder="특이사항을 한 줄로 남겨 주세요"
            className="mt-1.5"
          />
        </div>
        )}

        <div className={showNote ? "mt-4" : "mt-5"}>
          <label className="text-sm font-semibold text-[#333d4b]" htmlFor={`comment-${stage}`}>
            코멘트
          </label>
          <textarea
            id={`comment-${stage}`}
            value={comment}
            disabled={locked}
            onChange={(e) => setComment(e.target.value)}
            rows={4}
            placeholder="평가 근거를 자유롭게 적어 주세요"
            className="mt-1.5 w-full rounded-xl border border-border bg-background px-3.5 py-3 text-sm leading-relaxed outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-400/30 disabled:opacity-60"
          />
          <SharedHint>
            {showNote ? "한줄평과 코멘트는" : "코멘트는"} 다른 운영진에게 이름과 함께 보입니다. 점수는 본인과 최종 관리자만
            봅니다.
          </SharedHint>
        </div>

        {error && <p className="mt-3 text-sm text-[#f04452]">{error}</p>}

        <div className="mt-4 flex items-center justify-end gap-3">
          {savedAt && !dirty && <span className="text-xs text-muted-foreground">저장했습니다</span>}
          {mine?.updated_at && dirty && (
            <span className="text-xs text-muted-foreground">마지막 저장 {formatDateTime(mine.updated_at)}</span>
          )}
          <Button onClick={handleSave} disabled={locked || !filled || !dirty || save.isPending}>
            {save.isPending ? "저장 중..." : mine ? "수정 저장" : "평가 저장"}
          </Button>
        </div>
        {locked && (
          <p className="mt-2 text-right text-xs text-muted-foreground">
            최종 관리자가 {STAGE_LABEL[stage]} 채점을 마감해 수정할 수 없습니다.
          </p>
        )}
      </Panel>

      <Panel>
        <PanelTitle right={<span className="text-xs text-muted-foreground">{others.length}명</span>}>
          다른 운영진 의견
        </PanelTitle>
        {others.length === 0 ? (
          <p className="text-sm text-muted-foreground">아직 남긴 의견이 없습니다.</p>
        ) : (
          <ul className="space-y-3">
            {others.map((c, i) => (
              <li key={`${c.evaluator_name}-${i}`} className="rounded-xl bg-[#F8F9FA] px-4 py-3">
                <p className="text-xs font-semibold text-muted-foreground">{c.evaluator_name || "운영진"}</p>
                {c.note && <p className="mt-1 text-sm font-semibold text-[#333d4b]">{c.note}</p>}
                {c.comment && (
                  <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-[#4e5968]">{c.comment}</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {isSuper && (
        <Panel>
          <PanelTitle right={<span className="text-xs text-muted-foreground">최종 관리자만 보임</span>}>
            전체 {STAGE_LABEL[stage]} 점수
          </PanelTitle>
          <AllScoresTable criteria={criteria} evaluations={all} />
        </Panel>
      )}
    </div>
  );
};
