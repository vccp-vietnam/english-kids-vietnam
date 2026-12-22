/** Giọng nam của Thầy Mía: mọi câu thầy nói đều có trong danh sách đọc sẵn, trừ câu ghép lời riêng của bé. */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { makeBrain } from '../app/modules/m18-tutor/local/brain';
import { Talk, newMem, type Mem } from '../app/modules/m18-tutor/local/talk';
import { UnitTalk } from '../app/modules/m18-tutor/local/unit-talk';
import { key, split } from '../app/modules/m18-tutor/local/voice';

const brain = makeBrain(readFileSync('content/tutor/brain/words.txt', 'utf8').trim().split('\n'), new Int8Array(readFileSync('content/tutor/brain/vec.bin')));
const tts = (u: string): Set<string> => new Set(JSON.parse(readFileSync(`content/tutor/${u}/pack.json`, 'utf8')).tts.map((t: { file: string }) => t.file.slice(2, -4)));
const common = tts('brain');
const rng = (seed: number) => () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };

it('tách câu và mã câu', () => {
  expect(split('Hello! I am Mr. Mia. “Look!” he says. The answer is: a fox!')).toEqual(['Hello!', 'I am Mr. Mia.', '“Look!” he says.', 'The answer is:', 'a fox!']);
  expect(key('Yes!')).toBe(key('yes.')); expect(key('Really?')).not.toBe(key('Really.'));
  expect(common.has(key('Great!'))).toBe(true);
});

describe.each(readdirSync('content/tutor').filter((f) => f !== 'brain'))('%s', (u) => {
  it('mọi lời thầy đều có giọng nam đọc sẵn', () => {
    const d = JSON.parse(readFileSync(`content/tutor/${u}/tutor.json`, 'utf8')), own = tts(u), miss = new Set<string>();
    const junk = ['banana', "I don't know", 'yes', 'no', '', 'em không biết', 'I go to the moon', 'again', 'slowly', 'I am sad', 'my leg hurts', 'thank you', 'hello', ...d.askme ?? ['How often do you do yoga?', 'what is yoga'], `what is ${d.acts[0].say}`, d.acts[1].say];
    for (let i = 0; i < 240; i++) {
      const r = rng(i * 7919 + 1), mem: Mem = newMem();
      const t = d.beats ? new UnitTalk(d, brain, 'Su', mem, r) : new Talk(d, brain, 'Su', mem, r);
      let x = t.start((['chat', 'riddle', 'story', 'chat'] as const)[i % 4]);
      for (let n = 0; n < 60; n++) {
        // Câu được sửa và hoạt động bé tự kể (the moon) là lời riêng của bé
        for (const s of x.say) if (s.en !== x.target) for (const p of split(s.en.replace(', Su!', '!'))) if (!/the moon/.test(p) && !common.has(key(p)) && !own.has(key(p))) miss.add(p);
        if (x.end) break;
        x = r() < 0.05 ? t.skip() : t.hear([r() < 0.75 ? (x.target ?? x.chips[Math.floor(r() * x.chips.length)]?.en ?? 'hello there') : junk[Math.floor(r() * junk.length)]]);
      }
    }
    expect([...miss]).toEqual([]);
  }, 30000);
});
