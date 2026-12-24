import { beforeEach, describe, expect, it, vi } from 'vitest';
import { emit } from '../app/core';
import { _resetEvents } from '../app/core/events';
import * as I from '../app/modules/m16-insights/insights';
import { setBetaMode } from '../app/core/flags';

const posts: any[] = [];
beforeEach(() => {
  localStorage.clear(); posts.length = 0; _resetEvents();
  I._setUrl('https://vietkids-english-insights.tsphuc.workers.dev');
  (globalThis as any).fetch = vi.fn(async (_u: string, o: any) => { posts.push(JSON.parse(o.body)); return new Response('ok'); });
});

describe('Thống kê ẩn danh', () => {
  it('chưa đồng ý thì không ghi gì', () => {
    I.track('lesson', { childId: 'cmx1', id: 'g3-u1' });
    expect(I.load().q).toHaveLength(0);
  });
  it('đồng ý: ghi bằng mã ẩn danh, gửi rồi xóa hàng đợi; tắt thì xóa sạch', async () => {
    I.setConsent(true);
    I.track('lesson', { childId: 'cmxAAA', id: 'g3-u1', score: 0.8 });
    I.track('lesson', { childId: 'cmxBBB', id: 'g1-u2', score: 1 });
    const q = I.load().q;
    expect(q.map((e) => e.c)).toEqual([undefined, 'c1', 'c2']);
    expect(JSON.stringify(q)).not.toContain('cmx');
    await I.flush();
    expect(posts[0]).toMatchObject({ kind: 'events', events: expect.any(Array) });
    expect(posts[0].events).toHaveLength(3);
    expect(I.load().q).toHaveLength(0);
    I.track('open', {}); I.setConsent(false);
    expect(I.load().q).toHaveLength(0);
  });
  it('nghe sự kiện học của app', () => {
    I.setConsent(true);
    const stop = I.startInsights();
    emit('study:done', { childId: 'k1', lessonId: 'm-g1-add10', strand: 'C', score: 0.5, minutes: 3, missedWords: [] });
    emit('lesson:quit', { where: '/lesson/g3-u1 Words', index: 2, total: 7 });
    const t = I.load().q.map((e) => e.t);
    expect(t).toEqual(expect.arrayContaining(['consent', 'open', 'lesson', 'quit']));
    stop();
  });
  it('góp ý gửi ngay, không cần bật thống kê', async () => {
    expect(await I.sendFeedback({ rating: 5, text: 'Con rất thích' })).toBe(true);
    expect(posts[0]).toMatchObject({ kind: 'feedback', rating: 5, text: 'Con rất thích' });
  });
  it('góp ý: chặn gửi dồn và làm sạch chữ', async () => {
    expect(await I.sendFeedback({ rating: 4, text: 'Lần một' })).toBe(true);
    expect(await I.sendFeedback({ rating: 4, text: 'Lần hai ngay sau' })).toBe('wait');
    expect(I.feedbackWait()).toBeGreaterThan(0);
    expect(I.feedbackWait(Date.now() + I.FB_GAP_MS + 1000)).toBe(0);
    expect(I.clean('=IMPORTXML("http://x")', 100)).toBe('\'=IMPORTXML("http://x")');
    expect(I.clean('  +84 912  ', 100)).toBe("'+84 912");
    expect(I.clean('a\u0000b\u202ec', 100)).toBe('abc');
    expect(I.clean('x'.repeat(50), 10)).toHaveLength(10);
  });
});

describe('Đếm máy dùng', () => {
  it('máy mới: mã gửi đi lần đầu là mã được giữ lại cho các lần sau', async () => {
    await I.sendFeedback({ rating: 5, text: 'Con thích' });
    await I.ping();
    expect(new Set([...posts.filter((p) => p.inst).map((p) => p.inst), I.load().inst]).size).toBe(1);
  });
  it('gửi mỗi ngày một lần kể cả khi chưa bật chia sẻ, không kèm mã máy, tỉnh hay dữ liệu con', async () => {
    I.setProvince('Thái Nguyên');
    await new Promise((r) => setTimeout(r, 10));
    await I.ping(); await I.ping();
    expect(posts).toHaveLength(1);
    expect(posts[0]).toMatchObject({ kind: 'count' });
    expect(posts[0].inst ?? posts[0].prov).toBeUndefined();
    expect(posts[0].events).toBeUndefined();
    expect(I.PROVINCES).toHaveLength(35);
  });
});

describe('Nơi nhận không báo đã nhận', () => {
  for (const [name, reply] of [
    ['trang lỗi của Google (mã 200)', async () => new Response('<title>Error</title>Script function not found: doPost')],
    ['nơi nhận báo bận', async () => new Response('slow')],
    ['mất mạng', async () => { throw new TypeError('Failed to fetch'); }],
  ] as const) {
    it(`${name}: giữ nguyên số liệu, gửi lại được`, async () => {
      const good = globalThis.fetch;
      (globalThis as any).fetch = vi.fn(reply);
      I.setConsent(true);
      I.track('open', {});
      await I.flush(); await I.ping();
      expect(I.load()).toMatchObject({ sent: 0 });
      expect(I.load().q).toHaveLength(2);
      expect(I.load().pinged).toBeUndefined();
      expect(await I.sendFeedback({ rating: 5, text: 'Con thích' })).toBe(false);
      expect(I.feedbackWait()).toBe(0);
      (globalThis as any).fetch = good;
      await I.flush(); await I.ping();
      expect(I.load().q).toHaveLength(0);
      expect(posts.map((p) => p.kind)).toEqual(['events', 'count']);
    });
  }
});

describe('Đếm không mã máy', () => {
  it('gửi mỗi ngày một lần, không có mã máy; lần đầu là máy mới', async () => {
    setBetaMode(true);
    await I.ping(); await I.ping();
    expect(posts).toHaveLength(1);
    expect(Object.keys(posts[0]).sort()).toEqual(['beta', 'day', 'isnew', 'kind', 'lang', 'os', 'v']);
    expect(posts[0]).toMatchObject({ kind: 'count', isnew: 1 });
    setBetaMode(false);
  });
});
