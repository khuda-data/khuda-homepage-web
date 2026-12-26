import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiDelete, apiGet, apiPatch, apiPost, apiPut } from "@/lib/apiClient";

// 채점 API(khuda-homepage-api docs/api/EVALUATIONS.md)의 응답 형태와 훅.

export type Stage = "document" | "interview";

export const STAGE_LABEL: Record<Stage, string> = {
  document: "서류",
  interview: "면접",
};

export interface Criterion {
  key: string;
  label: string;
  min: number;
  max: number;
}

export interface StageLock {
  stage: Stage;
  locked: boolean;
  locked_by?: string;
  locked_at?: string;
}

export interface EvaluationConfig {
  criteria: Record<Stage, Criterion[]>;
  max_totals: Record<Stage, number>;
  note_max_len: number;
  stage_weights: Record<Stage, number>;
  evaluated_applicant_types: string[];
  locks: StageLock[];
}

export interface Evaluation {
  evaluator_email: string;
  evaluator_name?: string;
  stage: Stage;
  scores: Record<string, number>;
  // 항목 점수의 합
  total: number;
  // 100점 환산 점수
  score: number;
  comment?: string;
  note?: string;
  updated_at?: string;
}

// 다른 운영진의 평가. 점수는 오지 않는다.
export interface EvaluationComment {
  evaluator_name?: string;
  stage: Stage;
  comment?: string;
  note?: string;
  updated_at?: string;
}

export interface ApplicationEvaluations {
  application_id: number;
  mine: Evaluation[];
  comments: EvaluationComment[];
  // 최종 관리자에게만 온다.
  all?: Evaluation[];
}

export interface InterviewQuestion {
  id: number;
  application_id: number;
  author_name?: string;
  content: string;
  mine: boolean;
  created_at: string;
  updated_at?: string;
}

export interface StageScore {
  average?: number;
  count: number;
}

export interface RankingRow {
  rank?: number;
  application_id: number;
  name?: string;
  track?: string;
  status: string;
  document: StageScore;
  interview: StageScore;
  final_score?: number;
  evaluations: Evaluation[];
}

export type RankingSort = "final" | "document";

export interface Ranking {
  sort: RankingSort;
  track?: string;
  rows: RankingRow[];
  total: number;
}

export const APPLICATION_STATUSES = ["submitted", "reviewing", "accepted", "rejected"] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];
export const STATUS_LABEL: Record<string, string> = {
  submitted: "접수",
  reviewing: "검토 중",
  accepted: "합격",
  rejected: "불합격",
};

const configKey = ["evaluation-config"];
const myEvaluationsKey = ["my-evaluations"];
const evaluationsKey = (id: string) => ["evaluations", id];
const questionsKey = (id: string) => ["interview-questions", id];

export function useEvaluationConfig() {
  return useQuery({
    queryKey: configKey,
    queryFn: () => apiGet<EvaluationConfig>("/api/admin/evaluations/config"),
    // 마감 여부가 바뀔 수 있으니 오래 캐시하지 않는다.
    staleTime: 1000 * 30,
  });
}

export function isLocked(config: EvaluationConfig | undefined, stage: Stage): boolean {
  return Boolean(config?.locks.find((l) => l.stage === stage)?.locked);
}

export interface MyEvaluationStatus {
  application_id: number;
  stage: Stage;
  updated_at?: string;
}

// 내가 평가를 남긴 지원서와 단계. 지원서 목록의 "내 평가" 열에 쓴다.
// 반환값: { 지원서 id: 평가를 남긴 단계 집합 }
export function useMyEvaluations() {
  return useQuery({
    queryKey: myEvaluationsKey,
    queryFn: async () => {
      const data = await apiGet<{ evaluations: MyEvaluationStatus[] }>("/api/admin/evaluations/mine");
      const byApplication: Record<string, Set<Stage>> = {};
      for (const e of data.evaluations) {
        (byApplication[String(e.application_id)] ??= new Set()).add(e.stage);
      }
      return byApplication;
    },
    staleTime: 1000 * 30,
    retry: false,
  });
}

export function useApplicationEvaluations(id: string, enabled = true) {
  return useQuery({
    queryKey: evaluationsKey(id),
    queryFn: () => apiGet<ApplicationEvaluations>(`/api/admin/applications/${id}/evaluations`),
    enabled: Boolean(id) && enabled,
    staleTime: 1000 * 30,
  });
}

export interface SaveEvaluationInput {
  scores: Record<string, number>;
  comment: string;
  note: string;
}

export function useSaveEvaluation(id: string, stage: Stage) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SaveEvaluationInput) =>
      apiPut<ApplicationEvaluations>(`/api/admin/applications/${id}/evaluations/${stage}`, input),
    onSuccess: (data) => {
      queryClient.setQueryData(evaluationsKey(id), data);
      queryClient.invalidateQueries({ queryKey: ["rankings"] });
      queryClient.invalidateQueries({ queryKey: myEvaluationsKey });
    },
  });
}

export function useInterviewQuestions(id: string, enabled = true) {
  return useQuery({
    queryKey: questionsKey(id),
    queryFn: () =>
      apiGet<{ questions: InterviewQuestion[] }>(`/api/admin/applications/${id}/interview-questions`).then(
        (d) => d.questions
      ),
    enabled: Boolean(id) && enabled,
    staleTime: 1000 * 30,
  });
}

export function useInterviewQuestionMutations(id: string) {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: questionsKey(id) });
  return {
    add: useMutation({
      mutationFn: (content: string) =>
        apiPost<InterviewQuestion>(`/api/admin/applications/${id}/interview-questions`, { content }),
      onSuccess: refresh,
    }),
    update: useMutation({
      mutationFn: ({ questionId, content }: { questionId: number; content: string }) =>
        apiPatch<InterviewQuestion>(`/api/admin/interview-questions/${questionId}`, { content }),
      onSuccess: refresh,
    }),
    remove: useMutation({
      mutationFn: (questionId: number) => apiDelete<unknown>(`/api/admin/interview-questions/${questionId}`),
      onSuccess: refresh,
    }),
  };
}

export function useRanking(sort: RankingSort, track: string | null) {
  const params = new URLSearchParams({ sort });
  if (track) params.set("track", track);
  return useQuery({
    queryKey: ["rankings", sort, track],
    queryFn: () => apiGet<Ranking>(`/api/admin/rankings?${params.toString()}`),
    staleTime: 1000 * 15,
  });
}

export function useSetLock() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ stage, locked }: { stage: Stage; locked: boolean }) =>
      apiPut<unknown>(`/api/admin/evaluations/locks/${stage}`, { locked }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: configKey }),
  });
}

export function useUpdateStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ applicationId, status }: { applicationId: number; status: ApplicationStatus }) =>
      apiPatch<unknown>(`/api/admin/applications/${applicationId}/status`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rankings"] });
      queryClient.invalidateQueries({ queryKey: ["applications"] });
    },
  });
}

// 점수 표시: 소수 첫째 자리까지, 없으면 "-"
export const formatScore = (value: number | null | undefined) =>
  value == null ? "-" : (Math.round(value * 10) / 10).toFixed(1);
