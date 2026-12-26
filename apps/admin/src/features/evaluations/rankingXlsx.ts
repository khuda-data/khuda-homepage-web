import ExcelJS from "exceljs";
import { normalizeTrack } from "@/types/application";
import { STATUS_LABEL, STAGE_LABEL, type EvaluationConfig, type Ranking } from "./api";

const HEADER_FILL = "FF3182F6"; // KHUDA 블루

const round1 = (v: number | null | undefined) => (v == null ? "" : Math.round(v * 10) / 10);

function styleHeader(sheet: ExcelJS.Worksheet) {
  const header = sheet.getRow(1);
  header.font = { bold: true, color: { argb: "FFFFFFFF" } };
  header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: HEADER_FILL } };
  header.alignment = { vertical: "middle", horizontal: "center" };
  sheet.views = [{ state: "frozen", ySplit: 1 }];
}

// 종합 순위를 엑셀로 내려받는다. 시트 1: 순위표, 시트 2: 평가자별 점수.
export async function exportRankingXlsx(ranking: Ranking, config: EvaluationConfig | undefined, filename: string) {
  const labelOf = (stage: string, key: string) =>
    config?.criteria[stage as keyof EvaluationConfig["criteria"]]?.find((c) => c.key === key)?.label ?? key;

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "KHUDA Admin";

  const summary = workbook.addWorksheet("순위");
  summary.columns = [
    { header: "순위", key: "rank", width: 8 },
    { header: "이름", key: "name", width: 12 },
    { header: "트랙", key: "track", width: 16 },
    { header: "서류 점수", key: "doc", width: 11 },
    { header: "서류 평가자 수", key: "docCount", width: 14 },
    { header: "면접 점수", key: "int", width: 11 },
    { header: "면접 평가자 수", key: "intCount", width: 14 },
    { header: "최종 점수", key: "final", width: 11 },
    { header: "상태", key: "status", width: 10 },
  ];
  for (const row of ranking.rows) {
    summary.addRow({
      rank: row.rank ?? "",
      name: row.name ?? "",
      track: normalizeTrack(row.track),
      doc: round1(row.document.average),
      docCount: row.document.count,
      int: round1(row.interview.average),
      intCount: row.interview.count,
      final: round1(row.final_score),
      status: STATUS_LABEL[row.status] ?? row.status,
    });
  }
  styleHeader(summary);

  const detail = workbook.addWorksheet("평가자별 점수");
  detail.columns = [
    { header: "이름", key: "name", width: 12 },
    { header: "단계", key: "stage", width: 8 },
    { header: "평가자", key: "evaluator", width: 14 },
    { header: "항목 점수", key: "scores", width: 40 },
    { header: "합계", key: "total", width: 8 },
    { header: "100점 환산", key: "score", width: 11 },
    { header: "한줄평", key: "note", width: 30 },
    { header: "코멘트", key: "comment", width: 50 },
  ];
  for (const row of ranking.rows) {
    for (const e of row.evaluations) {
      detail.addRow({
        name: row.name ?? "",
        stage: STAGE_LABEL[e.stage] ?? e.stage,
        evaluator: e.evaluator_name || e.evaluator_email,
        scores: Object.entries(e.scores)
          .map(([k, v]) => `${labelOf(e.stage, k)} ${v}`)
          .join(", "),
        total: e.total,
        score: round1(e.score),
        note: e.note ?? "",
        comment: e.comment ?? "",
      });
    }
  }
  styleHeader(detail);

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
