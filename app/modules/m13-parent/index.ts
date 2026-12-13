/** M13 · Sổ liên lạc — xem MODULE.md. */
export * from './log';
export * from './backup';
export { ParentBook, ChildReport, lessonName, hasNews, restartApp } from './ui';
export * from './transfer';
export { SendTransfer, ReceiveTransfer, WipeDevice } from './transfer-ui';
export const M13_VERSION = 'm13-v0.1';
