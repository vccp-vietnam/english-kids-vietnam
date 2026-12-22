import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';

// Từ đơn máy nghe ra khác (kiểu "egg" → "leg") phải sửa, hoặc nghe kiểm rồi ghi lý do vào tools/qa/words-reviewed.json.
const np = spawnSync('python3', ['-c', 'import numpy']);
describe('Phát âm từ đơn', () => {
  (np.status === 0 ? it : it.skip)('không còn từ nào máy nghi ngờ mà chưa ai xét', () => {
    const r = spawnSync('python3', ['tools/qa/words.py', 'check'], { encoding: 'utf8' });
    expect(r.stdout).toContain(' 0 nghi ngờ chưa xét');
    expect(r.status).toBe(0);
  });
});
