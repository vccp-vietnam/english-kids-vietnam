import { describe, it, expect } from 'vitest';
import { levelOf, showTextOf, rolePlay, weakSteps, unitStars, redoSteps } from '../app/modules/m10-unit/types';
import { checkPack } from './lesson-pack';
import { UNITS } from '../app/modules/m10-unit/units';

describe('M10 Unit tiếng Anh', () => {
  it('mức chấm theo lớp', () => {
    expect(levelOf('k')).toBe('kinder'); expect(levelOf('g2')).toBe('easy'); expect(levelOf('g4')).toBe('normal');
    expect(showTextOf('g1')).toBe(false); expect(showTextOf('g3')).toBe(true);
  });
  it('20 Unit lớp 3, Unit 16 có gói', () => {
    expect(UNITS.g3).toHaveLength(20);
    expect(UNITS.g3![15]).toMatchObject({ n: 16, title: 'My pets', pack: 'g3-u16-pets' });
  });
  it('Unit 16 đủ 6 bước học + dữ liệu hợp lệ', () => {
    const L = checkPack('content/english/g3-u16-pets/');
    expect(L.steps.map((s) => s.kind).filter((k) => k !== 'listening' && k !== 'reading' && k !== 'writing' && k !== 'grammar')).toEqual(['warmup', 'vocab', 'patterns', 'phonics', 'speak', 'game']);
    expect(L.id).toBe('g3-u16');
  });
  it('nhập vai lấy đúng lời của vai', () => {
    const a = rolePlay([{ who: 'pu', text: 'Hi' }, { who: 'sam', text: 'Hello' }, { who: 'pu', text: 'Bye' }], 'pu');
    expect(a.map((x) => x.type === 'speak' && x.say)).toEqual(['Hi', 'Bye']);
  });
  it('bước yếu: dưới 0.6, bỏ qua bước chỉ có thẻ/chant', () => {
    const steps = [{ kind: 'warmup', icon: '', title: '', vi: '' }, { kind: 'game', icon: '', title: '', vi: '', activities: [{ id: 'x', type: 'number' as const, answer: 1 }] }];
    expect(weakSteps({ warmup: 0, game: 0.5 }, steps).map((s) => s.kind)).toEqual(['game']);
    expect(weakSteps({ game: 0.8 }, steps)).toEqual([]);
  });
});

describe('sao của Unit', () => {
  const steps = ['a', 'b', 'c', 'd'].map((kind) => ({ kind, title: kind, vi: kind, icon: '' })) as never;
  it('tính theo mọi bước: làm tốt một bước không đủ 3 sao', () => {
    expect(unitStars({ a: 0.1, b: 0.1, c: 0.1, d: 1 }, steps).stars).toBe(1);
    expect(unitStars({ d: 1 }, steps).stars).toBe(1);
    expect(unitStars({ a: 1, b: 1, c: 0.8, d: 0.8 }, steps).stars).toBe(3);
  });
  it('chưa đủ 3 sao thì luôn chỉ ra bước nên học lại', () => {
    expect(redoSteps({ a: 1, b: 0.3, c: 1 }, steps).map((s) => s.kind)).toEqual(['b', 'd']);
    expect(redoSteps({ a: 0.7, b: 0.65, c: 0.8, d: 0.8 }, steps).map((s) => s.kind)).toEqual(['b']);
    expect(redoSteps({ a: 1, b: 1, c: 1, d: 1 }, steps)).toEqual([]);
  });
});
