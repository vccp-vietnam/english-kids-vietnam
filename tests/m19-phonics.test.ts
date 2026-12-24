import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { STAGES } from '../app/modules/m19-phonics/data';

const ALL: Record<string, string> = { 'ph-1': 'satpin', 'ph-2': 'mdgock', 'ph-3': 'ckeurhbfl', 'ph-4': 'jvwxyzqu', 'ph-5': 'shchthngeeooaror' };
for (const [pid, order] of Object.entries(ALL)) suite(pid, order);

function suite(pid: string, order: string) {
const dir = join(process.cwd(), 'content/phonics', pid);
const pack = JSON.parse(readFileSync(join(dir, 'pack.json'), 'utf8'));
const lesson = JSON.parse(readFileSync(join(dir, 'lesson.json'), 'utf8'));
const files = new Set<string>(pack.tts.map((t: { file: string }) => t.file));
const before = Object.entries(ALL).filter(([k]) => k < pid).map(([, v]) => v).join('');

describe('M19 Phonics ' + pid, () => {
  it('mỗi âm có file âm cắt sẵn, từ mẫu và nét tô', () => {
    expect(lesson.letters.map((l: { l: string }) => l.l).join('')).toBe(order);
    for (const l of lesson.letters) {
      expect(files.has(`audio/w-${l.word}.mp3`)).toBe(true);
      expect(files.has(`audio/s-${l.l}.mp3`)).toBe(false); // âm đơn KHÔNG do máy đọc ký hiệu (sẽ chèn nguyên âm)
      expect(existsSync(join(dir, `audio/s-${l.l}.mp3`))).toBe(true);
      for (const c of before.replace('q', '')) expect(existsSync(join(dir, `audio/s-${c}.mp3`))).toBe(true); // chạm chữ cũ trong từ ghép phải có tiếng
      expect(l.strokes.length).toBeGreaterThan(0);
      expect(l.l.length > 1 || l.l === 'x' ? l.word.includes(l.l) : l.word.startsWith(l.l)).toBe(true);
    }
    if (pid === 'ph-1') expect(lesson.letters.find((l: { l: string }) => l.l === 'i').word).not.toBe('insect');
  });
  it('từ ghép dùng đúng 6 âm đã học, mỗi từ có hình riêng, có file ghép liền và mốc thời gian', () => {
    const learned = new Set([...before, ...lesson.letters.map((l: { l: string }) => l.l)]);
    const emojis = new Set<string>();
    for (const b of lesson.blends) {
      expect((b.g ?? [...b.w]).every((c: string) => learned.has(c))).toBe(true);
      expect(files.has(`audio/w-${b.w}.mp3`)).toBe(true);
      expect(existsSync(join(dir, `audio/b-${b.w}.mp3`))).toBe(true);
      expect(b.t.length).toBe((b.g ?? [...b.w]).length);
      expect(emojis.has(b.emoji)).toBe(false); // hai từ cùng hình thì bé không chọn được
      emojis.add(b.emoji);
    }
  });
  it('từ vô nghĩa thật sự: chỉ dùng âm đã học, không phải từ tiếng Anh thường gặp, đáp án nhiễu cũng vô nghĩa, có phiên âm ép', () => {
    const learned = new Set([...before, ...lesson.letters.map((l: { l: string }) => l.l)]);
    const ban = new Set('sap sip sit sat nip nit tip tin tan pin pan pat pit nap map mop mat man dog dig dad did cat cap cot cop pot pig pod god gap got kid kit kin dip dim din mad mid mom pop pod nod nog cod cog tog'.split(' '));
    for (const n of lesson.nonsense) {
      for (const [w, u] of [[n.w, n.g], [n.d, n.dg]] as [string, string[] | undefined][]) { expect((u ?? [...w]).every((c: string) => learned.has(c))).toBe(true); expect(ban.has(w)).toBe(false); expect(lesson.blends.some((b: { w: string }) => b.w === w)).toBe(false); }
      expect(n.w).not.toBe(n.d);
      const t = pack.tts.find((x: { file: string }) => x.file === `audio/w-${n.w}.mp3`);
      if (t) expect(t.text).toContain(`[${n.w}](/`); // từ ghép bằng phonics_cut.py (tas) không có dòng đọc máy
      else expect(existsSync(join(dir, `audio/w-${n.w}.mp3`))).toBe(true);
    }
  });
  const np = spawnSync('python3', ['-I', '-c', 'import numpy']);
  (spawnSync('ffmpeg', ['-version']).status === 0 && np.status === 0 ? it : it.skip)('từ và câu nhắc không có lặng thừa đầu/cuối (>0,1 s làm bé chờ)', () => {
    const r = spawnSync('python3', ['-I', '-c', `
import subprocess,sys,numpy as np,os
d=sys.argv[1];bad=[]
for f in sorted(os.listdir(d)):
    if not f.startswith(('w-','cue-','s-','b-','t-')): continue
    x=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',os.path.join(d,f),'-f','s16le','-ac','1','-ar','24000','-']),dtype=np.int16).astype(float)/32768
    l=np.where(abs(x)>0.02*abs(x).max())[0]
    if l[0]/24000>0.1 or (len(x)-l[-1])/24000>0.12: bad.append(f)
print('BAD',bad)`, join(dir, 'audio')], { encoding: 'utf8' });
    expect(r.stdout.trim()).toBe('BAD []');
  }, 60000);
  it('có 5 chặng, chặng 1–2 có gói', () => { expect(STAGES.length).toBe(5); expect(STAGES[0].pack).toBe('ph-1'); expect(STAGES[1].pack).toBe('ph-2'); });
  const ff = spawnSync('ffmpeg', ['-version']);
  (ff.status === 0 && np.status === 0 ? it : it.skip)('đo âm đơn: phụ âm không dính nguyên âm, nguyên âm không trượt, không lặng thừa', () => {
    const r = spawnSync('python3', ['-I', join(process.cwd(), 'tools/qa/phonics_sounds.py'), join(dir, 'audio'), pid === 'ph-5' ? 'sh,ch,th,ng,ee,oo,ar,or' : order.replace('ck', '').replace('qu', 'q')], { encoding: 'utf8' });
    expect(r.stdout).toContain('Đạt');
    expect(r.status).toBe(0);
  });
});
}

describe('M19 Âm riêng của Unit lớp 1–2', () => {
  it('lời máy đọc không còn ký hiệu âm lẻ sai ("bə", "mm"); mọi dòng có trường sound đã ghép âm sạch (md5 khớp)', () => {
    const built = JSON.parse(readFileSync(join(process.cwd(), 'content/phonics/unit-built.json'), 'utf8'));
    const base = join(process.cwd(), 'content/english');
    let n = 0;
    for (const d of readdirSync(base).filter((x) => /^g[12]-/.test(x))) {
      const pk = JSON.parse(readFileSync(join(base, d, 'pack.json'), 'utf8'));
      for (const t of pk.tts as { file: string; text: string; sound?: string }[]) {
        if (/\]\(\/(bə|mm|ll|ss|ff|vv|zz|ʃʃ|tə|də|ɡə|pə|kə|hə|wə|nn|ʤə|ɹə|kwə|ks|jə)\//.test(t.text)) throw new Error(`${d}/${t.file} còn ký hiệu âm lẻ`);
        if (!t.sound) continue;
        n++;
        const f = join(base, d, t.file);
        expect(createHash('md5').update(readFileSync(f)).digest('hex'), `${d}/${t.file} chưa ghép âm`).toBe(built[`content/english/${d}/${t.file}`]);
      }
    }
    expect(n).toBeGreaterThan(40);
  });
});

describe('M19 Từ khó học thuộc', () => {
  for (const id of ['ph-1', 'ph-2', 'ph-3', 'ph-4', 'ph-5']) {
    it(`${id}: mỗi từ khó có từ, nghĩa, câu mẫu và được khai giọng đọc (w-, t-)`, () => {
      const dir = join(process.cwd(), 'content/phonics', id);
      const lesson = JSON.parse(readFileSync(join(dir, 'lesson.json'), 'utf8'));
      const files = new Set((JSON.parse(readFileSync(join(dir, 'pack.json'), 'utf8')).tts as { file: string }[]).map((t) => t.file));
      expect(lesson.tricky.length).toBeGreaterThanOrEqual(2);
      for (const t of lesson.tricky) {
        expect(t.w && t.vi && t.s).toBeTruthy();
        expect(files.has(`audio/w-${t.w}.mp3`) && files.has(`audio/t-${t.w}.mp3`), t.w).toBe(true);
      }
    });
  }
});

describe('M19 Chữ hoa và ôn từ khó', () => {
  it('cap viết hoa chữ đầu (cả cặp chữ)', async () => {
    const { cap } = await import('../app/modules/m19-phonics/data');
    expect(cap('a')).toBe('A');
    expect(cap('sh')).toBe('Sh');
  });
  it('ôn từ khó: chỉ lấy từ đã học, có 2 lựa chọn, đáp án đúng, khóa hộp nhớ là w:<từ>', async () => {
    const { trickyReview } = await import('../app/modules/m19-phonics/session');
    const t = (w: string) => ({ w, vi: w, s: w, pk: 'ph-2' });
    const all = [t('to'), t('no'), t('go')];
    const acts = trickyReview({ tricky: all, learnedTricky: [all[0], all[1]], st: { box: {} } as any }, 2);
    expect(acts.length).toBe(2);
    for (const a of acts as any[]) {
      expect(['w:to', 'w:no']).toContain(a.id.split('|')[1]);
      expect(a.choices.length).toBe(2);
      expect(a.choices[a.answer].text).toBe(a.id.split('|')[1].slice(2));
    }
    expect(trickyReview({ tricky: all, learnedTricky: [], st: { box: {} } as any }, 2)).toEqual([]);
  });
});

describe('âm trong từ của bài (mẫu pan)', () => {
  it('chữ của từ đều có file âm trong gói ph-1 và từ có tiếng trong gói bài', async () => {
    const { SOUND_WORDS } = await import('../app/modules/m19-phonics/soundword');
    const fs = await import('node:fs');
    for (const [lesson, d] of Object.entries(SOUND_WORDS)) {
      expect(d.letters.join('')).toBe(d.word);
      for (const l of [...d.letters, d.lead]) expect(fs.existsSync(`content/phonics/ph-5/audio/s-${l}.mp3`), `s-${l}`).toBe(true);
      const dir = fs.readdirSync('content/english').find((x) => x.startsWith(lesson + '-'))!;
      expect(fs.existsSync(`content/english/${dir}/audio/w-${d.word}.mp3`)).toBe(true);
    }
  });
});

describe('chant của mẫu âm trong từ', () => {
  it('chant-p.mp3 có sẵn, dài 9–11 giây, lặng đầu ≤0,15 s', () => {
    const f = 'content/phonics/ph-1/audio/chant-p.mp3';
    expect(existsSync(f)).toBe(true);
    const r = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]);
    if (r.stdout) { // máy chủ kiểm không có ffprobe thì bỏ phần đo độ dài
      const d = Number(r.stdout.toString());
      expect(d).toBeGreaterThan(9); expect(d).toBeLessThan(11);
    }
    expect(readFileSync(f).length).toBeGreaterThan(20000);
  });
});

describe('khẩu hình mẫu pan', () => {
  it('có chữ hướng dẫn cho từng âm, /p/ nói "mím môi" không nói "chụm môi"', async () => {
    const { MOUTH_TIP } = await import('../app/modules/m19-phonics/mouths');
    expect(Object.keys(MOUTH_TIP).sort()).toEqual(['a', 'm', 'n', 'p', 's', 't', 'u']);
    expect(MOUTH_TIP.p).toContain('Mím môi');
    for (const t of Object.values(MOUTH_TIP)) expect(t).not.toMatch(/chụm/i);
  });
});
