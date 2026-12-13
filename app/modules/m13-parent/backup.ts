/** Sao lưu / khôi phục bằng file (M13): toàn bộ dữ liệu gia đình trong máy → một file .json. */
import { db, updateSettings } from '../../core';

export async function makeBackup(): Promise<{ name: string; blob: Blob; text: string }> {
  const dump = await db.dumpAll();
  const text = JSON.stringify(dump);
  const d = new Date();
  const name = `vietkids-sao-luu-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}.json`;
  return { name, text, blob: new Blob([text], { type: 'application/json' }) };
}

/** Tải file sao lưu về máy (hoặc chia sẻ trên điện thoại nếu được). */
export async function downloadBackup(): Promise<string> {
  const b = await makeBackup();
  const file = new File([b.blob], b.name, { type: 'application/json' });
  const nav = navigator as any;
  if (nav.canShare?.({ files: [file] })) {
    try { await nav.share({ files: [file], title: 'Sao lưu VietKids English' }); } catch (e: any) { if (e?.name === 'AbortError') throw e; }
  } else {
    const url = URL.createObjectURL(b.blob);
    const a = Object.assign(document.createElement('a'), { href: url, download: b.name });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
  await updateSettings({ lastBackupAt: new Date().toISOString() });
  return b.name;
}

/** Đọc file sao lưu, kiểm tra, rồi thay toàn bộ dữ liệu trong máy. */
export async function restoreFromText(text: string): Promise<{ children: number }> {
  let dump: db.Dump;
  try { dump = JSON.parse(text); } catch { throw new Error('File không đọc được, hãy chọn đúng file sao lưu VietKids English (.json).'); }
  await db.restoreAll(dump);
  return { children: (dump.stores?.children ?? []).length };
}

/** Số ngày từ lần sao lưu gần nhất (null nếu chưa bao giờ). */
export function daysSince(iso: string | null, now = Date.now()): number | null {
  return iso ? Math.floor((now - Date.parse(iso)) / 864e5) : null;
}
