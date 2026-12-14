/** M6 · Bộ trò chơi dùng chung — xem MODULE.md. */
export * from './types';
export { ActivityView, Ask, Pic, isEmoji, type Ctx } from './activities';
export { Runner, type RunnerProps } from './runner';
export const M06_VERSION = 'm06-v0.1';
export { getProgress, listProgress, saveStep, finishLesson, type Progress } from './progress';
