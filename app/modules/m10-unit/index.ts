/** M10 · Mảng B Unit tiếng Anh + trình chạy bài 7 bước dùng chung — xem MODULE.md. */
export * from './types';
export { LessonPlayer, ResultCard, loadLesson, AI_TUTOR_URL } from './player';
export { UNITS, REVIEW_AFTER, UnitList, unitsOf, currentUnit, useCovers } from './units';
export { ReviewPlayer, reviewAfter, reviewUnits, reviewId, pickReview, absolutize } from './review';
export { ExamPlayer, EXAMS, examId, partScore, starsOf } from './exam';
export const M10_VERSION = 'm10-v0.1';
