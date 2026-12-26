import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ChevronDown, FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { AnswerItem } from "@/types/application";
import { normalizeTrack } from "@/types/application";
import { useApplication } from "@/features/applications/api";
import { ApplicationTypeBadge } from "@/features/applications/ApplicationTypeBadge";
import { PYTHON_LEVELS, parseInterviewTime } from "@/features/applications/answerFormat";
import { useApplicationEvaluations, useEvaluationConfig } from "./api";
import { EvaluationPanel } from "./EvaluationPanel";
import { InterviewQuestions } from "./InterviewQuestions";
import { Panel, PanelTitle } from "./Panel";

const byKey = (key: string) => (a: AnswerItem) => a.key === key;

// 서류 평가 때 남긴 한줄평과 코멘트(내 것 포함). 점수는 보여 주지 않는다.
const DocumentOpinions = ({ applicationId }: { applicationId: string }) => {
  const { data } = useApplicationEvaluations(applicationId);
  const mine = data?.mine.find((e) => e.stage === "document");
  const opinions = [
    ...(mine && (mine.note || mine.comment) ? [{ name: "나", note: mine.note, comment: mine.comment }] : []),
    ...(data?.comments ?? [])
      .filter((c) => c.stage === "document")
      .map((c) => ({ name: c.evaluator_name || "운영진", note: c.note, comment: c.comment })),
  ];

  return (
    <Panel>
      <PanelTitle right={<span className="text-xs text-muted-foreground">{opinions.length}명</span>}>
        서류 평가 의견
      </PanelTitle>
      {opinions.length === 0 ? (
        <p className="text-sm text-muted-foreground">서류 평가에서 남긴 의견이 없습니다.</p>
      ) : (
        <ul className="space-y-3">
          {opinions.map((o, i) => (
            <li key={`${o.name}-${i}`} className="rounded-xl bg-[#F8F9FA] px-4 py-3">
              <p className="text-xs font-semibold text-muted-foreground">{o.name}</p>
              {o.note && <p className="mt-1 text-sm font-semibold text-[#333d4b]">{o.note}</p>}
              {o.comment && <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-[#4e5968]">{o.comment}</p>}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
};

// 자기소개서는 접어 두고, 필요할 때 펼쳐 본다.
const EssayList = ({ essays }: { essays: AnswerItem[] }) => {
  const [open, setOpen] = useState(false);
  if (essays.length === 0) return null;
  return (
    <Panel>
      <button onClick={() => setOpen((v) => !v)} className="flex w-full items-center justify-between text-left">
        <h2 className="text-[15px] font-bold">자기소개서</h2>
        <ChevronDown className={cn("size-4 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="mt-4 space-y-5">
          {essays.map((a) => (
            <div key={a.questionId}>
              <p className="text-sm font-semibold leading-relaxed text-[#333d4b]">{a.question}</p>
              <div className="mt-2 whitespace-pre-wrap rounded-xl bg-[#F8F9FA] px-4 py-3.5 text-sm leading-[1.75] text-[#4e5968]">
                {a.value || "-"}
              </div>
            </div>
          ))}
        </div>
      )}
    </Panel>
  );
};

// 지원자별 면접 페이지: 면접 중 필요한 정보와 내 면접 평가만 모은다.
export const InterviewPage = () => {
  const { id = "" } = useParams();
  const { data: application, isLoading, isError } = useApplication(id);
  const { data: config } = useEvaluationConfig();

  const answers = useMemo(() => application?.answers ?? [], [application]);
  const name = answers.find(byKey("name"))?.value;
  const track = answers.find(byKey("track"))?.value;
  const python = answers.find((a) => a.fieldType === "python")?.value;
  const interviewTime = answers.find((a) => a.fieldType === "interview_time")?.value;
  const slots = parseInterviewTime(interviewTime ?? "");
  const essays = answers.filter((a) => a.fieldType === "textarea");

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }
  if (isError || !application) {
    return <p className="py-16 text-center text-sm text-muted-foreground">지원서를 찾을 수 없습니다.</p>;
  }
  if (config && !config.evaluated_applicant_types.includes(application.applicationType)) {
    return <p className="py-16 text-center text-sm text-muted-foreground">면접 평가 대상이 아닌 지원서입니다.</p>;
  }

  return (
    <div className="animate-fade-up space-y-4">
      <Panel>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">면접</span>
          <h1 className="truncate text-xl font-bold tracking-tight sm:text-2xl">{name || "이름 미상"}</h1>
          <ApplicationTypeBadge type={application.applicationType} />
          {track && <span className="text-sm font-medium text-muted-foreground">{normalizeTrack(track)}</span>}
          <Button asChild size="sm" variant="outline" className="ml-auto">
            <Link to={`/applications/${id}`}>
              <FileText className="size-4" />
              지원서 전문 보기
            </Link>
          </Button>
        </div>
        <div className="mt-5 grid grid-cols-1 gap-4 border-t border-border pt-5 sm:grid-cols-2">
          <div>
            <p className="text-xs text-muted-foreground">파이썬 활용 단계</p>
            <p className="mt-1 text-[15px] font-medium">
              {python ? `${PYTHON_LEVELS[python] ?? python} (${python}단계)` : "-"}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">면접 가능 시간</p>
            {Object.keys(slots).length === 0 ? (
              <p className="mt-1 text-[15px]">-</p>
            ) : (
              <div className="mt-1 space-y-1">
                {Object.entries(slots).map(([date, times]) => (
                  <p key={date} className="text-sm">
                    <span className="font-semibold">{date}</span>{" "}
                    <span className="text-muted-foreground">{times.join(", ") || "-"}</span>
                  </p>
                ))}
              </div>
            )}
          </div>
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(360px,440px)] lg:items-start">
        <div className="min-w-0 space-y-4">
          <InterviewQuestions applicationId={id} />
          <DocumentOpinions applicationId={id} />
          <EssayList essays={essays} />
        </div>
        <div className="lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto lg:pb-4">
          <EvaluationPanel applicationId={id} stage="interview" />
        </div>
      </div>
    </div>
  );
};
