import type { ExamData, GradingSheetRecord } from '@/lib/api/gradingTypes';
import { answerKeyOf, equalScoring, sheetConfigOf } from './exam';
import { gradeSheet, readSheet } from './omr/grade';
import { buildGradingTemplate, templateForLayout } from './omr/layout';
import { needsReview } from './review';

export function gradeRecord(data: ExamData, record: GradingSheetRecord) {
  const config = sheetConfigOf(data);
  const template = templateForLayout(buildGradingTemplate(config), record.data.layout);
  const readings = readSheet(template, record.data.fills ?? {}, record.data.overrides ?? {});
  const grade = gradeSheet(readings, answerKeyOf(data), config, equalScoring(data), record.data.codeOverride);
  return {
    grade,
    record: { ...record, score: grade.score, studentId: grade.studentId, code: grade.keyCode ?? grade.code, needsReview: needsReview(grade) },
  };
}
