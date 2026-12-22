import { describe, expect, it } from 'vitest';
import 'fake-indexeddb/auto';
import { db } from '../app/core';
import { listProgress, saveStep } from '../app/modules/m06-games/progress';
import { currentUnit } from '../app/modules/m10-unit/units';

const pr = (lessonId: string, stars: number, lastDoneAt = '2026-12-01') => ({ lessonId, stars, lastDoneAt }) as any;

describe('Bài "Học tiếp"', () => {
  it('chưa học gì: Unit 1; xong Unit 1, 2: Unit 3', () => {
    expect(currentUnit('g1', [])?.n).toBe(1);
    expect(currentUnit('g1', [pr('g1-u1', 3), pr('g1-u2', 1)])?.n).toBe(3);
  });
  it('đang dở Unit 7: vào lại Unit 7, lấy bài dở gần nhất', () => {
    expect(currentUnit('g3', [pr('g3-u7', 0, '2026-12-03'), pr('g3-u2', 0, '2026-12-01')])?.n).toBe(7);
  });
  it('quay lại học tiếp Unit cũ thì "Học tiếp" chỉ Unit đó', async () => {
    await db.openDb('cur-unit');
    const wait = () => new Promise((r) => setTimeout(r, 5));
    await saveStep('c', 'g3-u2', 'B', 'warmup', 1); await wait();
    await saveStep('c', 'g3-u7', 'B', 'warmup', 1); await wait();
    expect(currentUnit('g3', await listProgress('c'))?.n).toBe(7);
    await saveStep('c', 'g3-u2', 'B', 'vocab', 1);
    expect(currentUnit('g3', await listProgress('c'))?.n).toBe(2);
  });
  it('bài của lớp khác không tính', () => {
    expect(currentUnit('g2', [pr('g1-u1', 3), pr('g1-u4', 0)])?.n).toBe(1);
  });
});
