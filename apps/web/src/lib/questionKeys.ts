import type { Question } from "@/lib/api";

// 서버가 문항에 붙여 주는 역할(key). 문항 문구가 바뀌어도 같은 문항을 찾을 수 있다.
// 값은 khuda-homepage-api의 QuestionKey와 같아야 한다.
export const QUESTION_KEY = {
  NAME: "name",
  PHONE: "phone",
  EMAIL: "email",
  TRACK: "track",
  STUDY_INTENT: "study_intent",
  STUDY_DETAIL: "study_detail",
} as const;

export type QuestionKey = (typeof QUESTION_KEY)[keyof typeof QUESTION_KEY];

// 역할 대신 문항 종류(field_type)로 구분되는 문항.
export const FIELD_TYPE = {
  CONSENT: "consent",
  PYTHON: "python",
  INTERVIEW_DATE: "interview_date",
  INTERVIEW_TIME: "interview_time",
} as const;

export const hasKey = (question: Question, key: QuestionKey) => question.key === key;

export const findByKey = (questions: Question[], key: QuestionKey) =>
  questions.find((q) => q.key === key);

export const findByFieldType = (questions: Question[], fieldType: string) =>
  questions.find((q) => q.field_type === fieldType);
