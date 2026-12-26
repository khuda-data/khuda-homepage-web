// 지원서 답변 값을 화면에 보여 주기 위한 도우미. 지원서 상세와 면접 페이지가 함께 쓴다.

// 파이썬 활용 단계: 저장 값(숫자)을 운영진이 이해할 수 있는 라벨로 보여준다.
export const PYTHON_LEVELS: Record<string, string> = {
  "1": "기본 문법",
  "2": "기본 프로그래밍",
  "3": "데이터 분석",
  "4": "모델 학습",
  "5": "프로젝트 수행",
};

// 면접 가능 시간 답변({날짜: [시간]})을 읽는다. 형식이 다르면 빈 값.
export function parseInterviewTime(value: string): Record<string, string[]> {
  try {
    const parsed = JSON.parse(value || "{}");
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const result: Record<string, string[]> = {};
      for (const [date, times] of Object.entries(parsed)) {
        result[date] = Array.isArray(times) ? times.map(String) : [];
      }
      return result;
    }
  } catch {
    // 무시
  }
  return {};
}
