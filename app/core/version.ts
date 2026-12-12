/** Số phiên bản. APP_VERSION lấy từ package.json lúc build. */
export const APP_VERSION: string = (import.meta.env?.VITE_APP_VERSION as string) ?? '0.0.0';
/** Phiên bản module Lõi. Đổi thành m01-v1.0 khi anh duyệt và đóng băng. */
export const CORE_VERSION = 'm01-v1.0';
