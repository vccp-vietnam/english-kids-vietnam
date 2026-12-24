import 'fake-indexeddb/auto';
import { beforeAll, describe, expect, it } from 'vitest';
import { db } from '../app/core';
import { getProgress, saveStep } from '../app/modules/m06-games/progress';
import { graded, type ActivityResult } from '../app/modules/m06-games/types';

const r = (noMic?: boolean): ActivityResult => ({ id: 'x', type: 'speak', firstTry: true, tries: 1, noMic });

describe('bước nói chưa chấm', () => {
  beforeAll(async () => { await db.openDb('t'); });
  it('toàn câu chưa bật micro thì không chấm được; có câu chấm được thì chấm', () => {
    expect(graded([r(true), r(true)])).toBe(false);
    expect(graded([r(true), r()])).toBe(true);
  });
  it('làm lại có chấm thì lấy điểm thật; chấm rồi thì lần không micro không xóa điểm', async () => {
    await saveStep('c', 'L', 'B', 'speak', 1, false);
    expect((await getProgress('c', 'L'))?.ungraded).toEqual(['speak']);
    await saveStep('c', 'L', 'B', 'speak', 0.6);
    expect(await getProgress('c', 'L')).toMatchObject({ steps: { speak: 0.6 }, ungraded: [] });
    await saveStep('c', 'L', 'B', 'speak', 1, false);
    expect(await getProgress('c', 'L')).toMatchObject({ steps: { speak: 0.6 }, ungraded: [] });
  });
});
