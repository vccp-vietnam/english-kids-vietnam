/** Giả lập Google Apps Script (SpreadsheetApp, CacheService…) đủ để chạy tools/insights/Code.gs trong thử tự động. */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

class Sheet {
  rows: any[][] = [];
  maxCols = 26;
  name: string;
  constructor(name: string) { this.name = name; }
  getName() { return this.name; }
  getLastRow() { return this.rows.length; }
  getLastColumn() { return this.rows.reduce((m, r) => Math.max(m, r.length), 0); }
  getMaxColumns() { return this.maxCols; }
  insertColumnsAfter(_a: number, n: number) { this.maxCols += n; }
  setFrozenRows() {}
  appendRow(v: any[]) { this.rows.push([...v]); }
  getRange(r: number, c: number, nr = 1, nc = 1) {
    const sh = this;
    const cell = (i: number, j: number) => sh.rows[r - 1 + i]?.[c - 1 + j] ?? '';
    return {
      setValues(v: any[][]) {
        if (c - 1 + v[0].length > sh.maxCols) throw new Error('quá số cột');
        v.forEach((row, i) => { const R = (sh.rows[r - 1 + i] ??= []); row.forEach((x, j) => { if (typeof x === 'string' && x.length > 50000) throw new Error('ô quá 50000'); R[c - 1 + j] = x; }); });
        return this;
      },
      getValues() { return Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => cell(i, j))); },
      getValue() { return cell(0, 0); },
      setValue(x: any) { (sh.rows[r - 1] ??= [])[c - 1] = x; return this; },
      setFontWeight() { return this; },
      setNumberFormat() { return this; },
      createTextFinder(t: string) {
        let whole = false;
        return {
          matchEntireCell(b: boolean) { whole = b; return this; },
          findNext() {
            for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) { const v = String(cell(i, j)); if (whole ? v === t : v.includes(t)) return { getRow: () => r + i }; }
            return null;
          },
        };
      },
    };
  }
}

export function makeGas() {
  const sheets: Sheet[] = [new Sheet('Trang tính1')];
  const cache = new Map<string, string>();
  const book = {
    getSheets: () => sheets,
    getSheetByName: (n: string) => sheets.find((s) => s.name === n) ?? null,
    insertSheet: (n: string) => { const s = new Sheet(n); sheets.push(s); return s; },
  };
  const g: any = {
    SpreadsheetApp: { openById: () => book },
    CacheService: { getScriptCache: () => ({ get: (k: string) => cache.get(k) ?? null, put: (k: string, v: string) => cache.set(k, v) }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (s: string) => ({ s, setMimeType() { return this; } }) },
    Utilities: { formatDate: (d: Date, _tz: string, f: string) => (f.length > 8 ? d.toISOString().slice(0, 16) : d.toISOString().slice(0, 10)) },
  };
  const src = readFileSync(resolve(process.cwd(), 'tools/insights/Code.gs'), 'utf8');
  const fn = new Function(...Object.keys(g), src + '\nreturn { doPost, doGet };');
  const api = fn(...Object.values(g)) as { doPost: (e: any) => { s: string } };
  /** fetch giả: gửi thẳng vào doPost. */
  const fetch = async (_url: string, init: any) => new Response(api.doPost({ postData: { contents: String(init.body) } }).s);
  return { fetch, sheets, book, cache, doPost: api.doPost };
}
