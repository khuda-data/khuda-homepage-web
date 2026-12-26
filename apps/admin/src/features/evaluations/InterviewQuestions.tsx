import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useInterviewQuestionMutations, useInterviewQuestions, type InterviewQuestion } from "./api";
import { Panel, PanelTitle, SharedHint } from "./Panel";

const textareaClass =
  "w-full rounded-xl border border-border bg-background px-3.5 py-3 text-sm leading-relaxed outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-400/30";

const errorText = (e: unknown) => (e instanceof Error ? e.message : "요청에 실패했습니다.");

const QuestionItem = ({ question, applicationId }: { question: InterviewQuestion; applicationId: string }) => {
  const { update, remove } = useInterviewQuestionMutations(applicationId);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(question.content);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    setError(null);
    try {
      await update.mutateAsync({ questionId: question.id, content: draft });
      setEditing(false);
    } catch (e) {
      setError(errorText(e));
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("이 면접 질문을 삭제할까요?")) return;
    setError(null);
    try {
      await remove.mutateAsync(question.id);
    } catch (e) {
      setError(errorText(e));
    }
  };

  return (
    <li className="rounded-xl bg-[#F8F9FA] px-4 py-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-muted-foreground">
          {question.author_name || "운영진"}
          {question.mine && <span className="ml-1 text-primary">(나)</span>}
        </p>
        {question.mine && !editing && (
          <div className="flex gap-1">
            <button
              onClick={() => {
                setDraft(question.content);
                setEditing(true);
              }}
              className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
              aria-label="질문 수정"
            >
              <Pencil className="size-3.5" />
            </button>
            <button
              onClick={handleDelete}
              disabled={remove.isPending}
              className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-background hover:text-[#f04452]"
              aria-label="질문 삭제"
            >
              <Trash2 className="size-3.5" />
            </button>
          </div>
        )}
      </div>
      {editing ? (
        <div className="mt-2 space-y-2">
          <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={3} className={textareaClass} />
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="outline" onClick={() => setEditing(false)}>
              취소
            </Button>
            <Button size="sm" onClick={handleSave} disabled={!draft.trim() || update.isPending}>
              저장
            </Button>
          </div>
        </div>
      ) : (
        <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-[#333d4b]">{question.content}</p>
      )}
      {error && <p className="mt-2 text-xs text-[#f04452]">{error}</p>}
    </li>
  );
};

// 지원자에게 물어볼 면접 질문. 모든 운영진이 작성자 이름과 함께 본다.
export const InterviewQuestions = ({ applicationId, allowAdd = true }: { applicationId: string; allowAdd?: boolean }) => {
  const { data: questions, isLoading } = useInterviewQuestions(applicationId);
  const { add } = useInterviewQuestionMutations(applicationId);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleAdd = async () => {
    setError(null);
    try {
      await add.mutateAsync(draft);
      setDraft("");
    } catch (e) {
      setError(errorText(e));
    }
  };

  return (
    <Panel>
      <PanelTitle right={<span className="text-xs text-muted-foreground">{questions?.length ?? 0}개</span>}>
        면접 질문
      </PanelTitle>

      {isLoading ? (
        <Skeleton className="h-16 w-full" />
      ) : questions && questions.length > 0 ? (
        <ul className="space-y-3">
          {questions.map((q) => (
            <QuestionItem key={q.id} question={q} applicationId={applicationId} />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">아직 등록된 질문이 없습니다.</p>
      )}

      {allowAdd && (
        <div className="mt-4 space-y-2">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={3}
            placeholder="면접에서 물어볼 질문을 적어 주세요"
            className={textareaClass}
          />
          <div className="flex items-start justify-between gap-3">
            <SharedHint>질문은 다른 운영진에게 이름과 함께 보입니다.</SharedHint>
            <Button size="sm" onClick={handleAdd} disabled={!draft.trim() || add.isPending} className="shrink-0">
              질문 추가
            </Button>
          </div>
          {error && <p className="text-xs text-[#f04452]">{error}</p>}
        </div>
      )}
    </Panel>
  );
};
