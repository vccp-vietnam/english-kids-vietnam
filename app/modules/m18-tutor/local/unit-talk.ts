/**
 * Buổi trò chuyện cho các Unit không nói về "hoạt động lúc rảnh" (nghề nghiệp, trường lớp, sức khỏe, chuyện đã qua…):
 * câu hỏi, hướng trả lời và câu hỏi nối tiếp đều nằm trong dữ liệu Unit (beats). Đố, truyện, hát, an toàn dùng chung với Talk.
 */
import { bestMatch, normalize } from '../../m03-speech/match';
import type { Brain } from './brain';
import { MAX_BEATS, Talk, cap, line, type Chip, type Mem, type Say, type Turn } from './talk';
import type { Act, Beat, Line, TutorData, UnitData } from './types';
import { findKw, fixGrammar, type Fix, type Heard } from './understand';

const SAFE = ['distress', 'sad', 'self', 'unkind', 'danger', 'rude', 'loss'];
/** Đáp trung tính khi bé nói ý phủ định hoặc ý ngoài dự kiến: không khen, không nói ngược. */
const SEEN = 'I see. Thank you for telling me.|Thầy hiểu rồi. Cảm ơn em đã kể.';
const NOT = /\b(not|never|no|hate|dislike|nobody|nothing|\w+n't)\b/i;
const SMALL = new Set(['a', 'an', 'the', 'i', 'you', 'it', 'is', 'am', 'are', 'my', 'to', 'in', 'on', 'at', 'and', 'of', 'do', 'not', 'yes', 'no', 'we', 'he', 'she', 'they', 'like', 'would', 'have', 'very', 'was', 'were', 'did', 'will', 'can', 'because', 'with', 'for', 'this', 'that', 'there', 'go', 'be']);
type Got = { act: Act } | { opt: NonNullable<Beat['opts']>[number] } | { any: true } | null;

export class UnitTalk extends Talk {
  private u: UnitData;
  private beat!: Beat;
  private todo: Beat[] = [];
  private told: Line[] = [];
  private keep: { say: string; vi: string } | null = null;

  constructor(u: UnitData, brain: Brain, name: string, mem: Mem, rnd?: () => number) {
    super(u as unknown as TutorData, brain, name, mem, rnd);
    this.u = u;
  }

  protected plan() {
    // Buổi đầu theo thứ tự bài học; buổi sau xáo phần giữa cho khác đi. Câu cuối luôn là câu kể dài.
    const all = this.u.beats.filter((b) => !b.sub), mid = all.slice(1, -1);
    if (this.mem.sessions > 0) mid.sort(() => this.rnd() - 0.5);
    this.todo = [all[0], ...mid, all[all.length - 1]];
    this.queue = [...this.todo.map(() => 'beat' as const)];
    this.queue.splice(3, 0, 'offer'); this.queue.splice(6, 0, 'askme');
  }
  protected recall(l: NonNullable<Mem['last']>): Line {
    return line(`Hello again, ${this.name}! Last time you told me: ${l.say}|Chào ${this.name}! Lần trước em kể với thầy: ${l.vi}`);
  }

  protected next(before: Say[]): Turn {
    // Hết lượt thì nhảy tới câu kể dài cuối buổi rồi tạm biệt.
    if (this.beats >= MAX_BEATS && this.todo.length > 1) { this.todo = this.todo.slice(-1); this.queue = ['beat']; this.beats = MAX_BEATS - 1; }
    return super.next(before);
  }

  protected ask(before: Say[], o: Partial<Turn> = {}): Turn {
    const w = this.want;
    if (w === 'beat') this.beat = this.todo.shift()!;
    const a = this.act;
    if (w === 'q') this.asked.add('q' + a!.say);
    const q: Line = w === 'beat' ? this.beat.q[this.mem.sessions <= 1 ? 0 : Math.floor(this.rnd() * this.beat.q.length)]
      : w === 'q' ? { en: a!.q!, vi: a!.qVi! }
      : w === 'askme' ? line('Now you ask me a question!|Giờ em hỏi thầy một câu nhé!')
      : line('Time for a riddle! Do you want to play?|Giờ câu đố! Em muốn chơi không?');
    this.lastAsk = [q];
    return this.turn({ say: [...before, q], chips: this.chips(), hint: w === 'beat' ? this.beat.hint : undefined, pic: w === 'q' ? a!.emoji : undefined, ...o });
  }

  private bank(cat: string): Act[] { return this.d.acts.filter((a) => a.cat === cat); }
  protected chips(): Chip[] {
    const b = this.beat;
    if (this.want === 'askme') return this.u.askme.map((en) => ({ en })).sort(() => this.rnd() - 0.5).slice(0, 3);
    if (this.want !== 'beat') return this.want === 'say' ? [] : [{ en: 'Yes!', emoji: '👍' }, { en: 'No.', emoji: '👎' }];
    if (b.opts) return b.opts.map((x) => ({ en: x.en, emoji: x.emoji }));
    const weak = (a: Act) => +this.mem.weak.includes(a.say);
    return this.bank(b.cat!).map((a) => [a, this.rnd()] as const).sort((x, y) => weak(y[0]) - weak(x[0]) || x[1] - y[1]).slice(0, 3)
      .map(([a]) => ({ en: b.say!.replace('{a}', a.say), emoji: a.emoji }));
  }

  /** Câu bé nói khớp hướng nào của câu hỏi đang chờ. */
  private got(h: Heard): Got {
    const b = this.beat, t = h.toks.filter((w) => !['a', 'an', 'the', 'my', 'some', 'our', 'your', 'his', 'her'].includes(w)), s = h.toks.join(' ');
    if (b.cat) { const a = h.acts.find((x) => x.cat === b.cat); if (a) return { act: a }; }
    if (b.opts) {
      let best: Got = null, top = 0;
      for (const opt of b.opts) {
        const yn = (opt.kw.includes('yes') && h.yes === true) || (opt.kw.includes('no') && h.yes === false);
        const exact = NOT.test(opt.en) === h.neg && bestMatch([h.raw], opt.en, 'easy').score >= 0.9 ? 9 : 0;
        const v = exact + (yn ? 1.5 : 0) + Math.max(0, ...opt.kw.filter((k) => k !== 'yes' && k !== 'no' && findKw(t, k) >= 0).map((k) => 1 + k.split(' ').length));
        if (v > top) { top = v; best = { opt }; }
      }
      // Bé nói phủ định mà hướng khớp là khẳng định (hoặc ngược lại): đáp trung tính, không nói ngược ý bé.
      if (best && top < 9 && 'opt' in best && !best.opt.kw.includes('no') && !best.opt.kw.includes('yes') && NOT.test(best.opt.en) !== h.neg) return { any: true };
      if (best) return best;
    }
    if (b.open?.some((o) => s.startsWith(o) && h.toks.length > o.split(' ').length)) return { any: true };
    const key = t.filter((w) => !SMALL.has(w) && this.brain.has(w));
    const near = b.cat ? this.bank(b.cat).flatMap((a) => a.say.toLowerCase().split(' ')) : b.opts!.flatMap((o) => o.kw.flatMap((k) => k.replace('*', '').split(' ')));
    const seeds = near.filter((w) => !SMALL.has(w) && this.brain.has(w));
    return key.length && seeds.length && key.some((w) => this.brain.sim([w], seeds) > 0.55) ? { any: true } : null;
  }

  protected meta(h: Heard): Turn | null {
    // "I am tired." có thể chính là câu trả lời ("What's the matter?"), không phải xin nghỉ.
    if (h.intent && this.want === 'beat' && this.mode === 'chat' && !SAFE.includes(h.intent) && !['idk', 'repeat', 'howsay', 'meaning', 'vietnamese'].includes(h.intent)) {
      const g = this.got(h);
      if (g && ('act' in g || ('opt' in g && h.intent !== 'hurt'))) return null;
    }
    return super.meta(h);
  }
  protected fit(h: Heard): number {
    if (h.intent && h.intent !== 'bye') return super.fit(h);
    if (this.want !== 'beat' || this.mode !== 'chat') return super.fit(h);
    const g = this.got(h);
    return !g ? 0 : 'any' in g ? 1.5 : 3;
  }

  protected heardAnswer(h: Heard): Turn {
    const w = this.want, a = h.acts.find((x) => x.id);
    if (w === 'offer') {
      if (h.yes === true) { this.resume = true; return this.startRiddles([line('Yes! Listen carefully.|Chơi nào! Nghe kỹ nhé.')], 2); }
      if (h.yes === false) return this.next([line("OK, let's keep talking.|Được, mình nói chuyện tiếp nhé.")]);
      return this.confused();
    }
    if (w === 'q') {
      const y = h.yes ?? (h.neg ? false : h.toks.length >= 2 ? true : undefined);
      if (y == null) return this.confused();
      return this.close([y ? { en: this.act!.yes!, vi: this.act!.yesVi! } : { en: this.act!.no!, vi: this.act!.noVi! }], h);
    }
    const b = this.beat, g = this.got(h);
    if (!g) {
      if (h.neg && h.toks.length >= 3 || /^(maybe|perhaps|nothing|nobody|nowhere|no one)\b/.test(h.toks.join(' '))) return this.close([line(SEEN)], h);
      if (a && h.toks.length <= 3) return this.confused([line(`${cap(a.say)}! Good word. Now listen to my question.|${cap(a.vi)}! Từ hay lắm. Giờ em nghe câu hỏi của thầy nhé.`)]);
      if (h.yes === false && h.toks.length <= 2) return this.giveUp([line('OK, no problem.|Được, không sao.')]);
      // Câu kể thật của bé, dù không có trong danh sách: ghi nhận rồi hỏi câu sau, không bắt nói lại.
      if (h.toks.length >= 3 && /^(i|we|my|the|it|he|she|they|there|because|when|sometimes|yesterday)\b/.test(h.toks.join(' '))) return this.close([line(SEEN)], h);
      if (h.toks.length >= 3 && h.yes == null) return this.confused([line(`Interesting! But today we talk about ${this.d.topic}.|Hay đấy! Nhưng hôm nay mình nói về ${this.d.topicVi} nhé.`)]);
      return this.confused();
    }
    if ('any' in g) return this.close([h.neg ? line(SEEN) : b.any], h);
    if ('opt' in g) {
      const nx = g.opt.next && this.u.beats.find((x) => x.id === g.opt.next);
      if (nx) { this.todo.unshift(nx); this.queue.unshift('beat'); }
      return this.close([g.opt.r], h);
    }
    // Bé nói một từ của Unit
    const s = h.toks.join(' '), said = normalize(g.act.say).filter((w) => !SMALL.has(w)).every((w) => h.toks.includes(w));
    // "I don't want to be a doctor": phủ định đứng trước từ; "I have a fever and Dad is not home" thì không.
    const no = NOT.exec(s);
    if (no && (g.act.kw ?? []).some((k) => { const at = findKw(h.toks, k); return at >= 0 && no.index < h.toks.slice(0, at).join(' ').length; })) return this.close([line('I see. That is OK.|Thầy hiểu. Không sao cả.')], h);
    this.act = g.act;
    const full = b.say!.replace('{a}', g.act.say);
    if (said && (/^(i|we|it|yes|because)\b/.test(s) || h.toks.length <= g.act.say.split(' ').length + 1)) this.note(b, g.act);
    if (g.act.q && !this.asked.has('q' + g.act.say)) this.queue.unshift('q');
    const out: Say[] = [{ en: g.act.c!, vi: g.act.cVi! }];
    // Bé chỉ nói một từ: mời nói cả câu (một lần mỗi buổi)
    if (!this.stretched && said && h.toks.length <= g.act.say.split(' ').length) {
      this.stretched = true; this.fails = 0;
      return this.askSay([...out, line('Now say the full sentence.|Giờ em nói cả câu nhé.')], full, '');
    }
    return this.close(out, h);
  }

  private note(b: Beat, a: Act) {
    if (!b.you) return;
    const f = { en: b.you.en.replace('{a}', a.say), vi: b.you.vi.replace('{a}', a.vi) };
    if (!this.told.some((x) => x.en === f.en)) this.told.push(f);
    this.keep ??= { say: f.en, vi: f.vi };
  }
  private close(out: Say[], h: Heard): Turn {
    this.fails = 0;
    const fix = this.fixOf(h);
    return fix && this.sinceFix >= 2 ? this.fixTurn(out, h, fix) : this.next(out);
  }
  protected fixOf(h: Heard): Fix | null { return fixGrammar(h.toks, this.u, this.want === 'beat' && !!this.beat.past); }

  /** Bé hỏi thầy: chỉ trả lời điều đã soạn và nghĩa của từ trong bài. */
  protected heardQuestion(h: Heard): Turn {
    const s = h.toks.join(' '), a = h.acts.find((x) => x.id);
    let ans = h.isQ ? this.faq(h.raw) : null;
    if (!ans && a && /^do you like\b/.test(s)) ans = { en: a.c!, vi: a.cVi! };
    if (!ans && a?.what && /^what (is|are|does)\b/.test(s) && !/\byour?\b/.test(s)) ans = { en: `${cap(a.say)}: ${a.what}.`, vi: `${cap(a.vi)}: ${a.whatVi}.` };
    if (this.want === 'askme') {
      if (ans) return this.next([line('Good question!|Câu hỏi hay!'), ans]);
      if (h.isQ) return this.next([line(`Good question! But I only talk about ${this.d.topic} today.|Câu hỏi hay! Nhưng hôm nay thầy chỉ nói về ${this.d.topicVi} thôi.`)]);
      if (this.miss++ === 0) return this.again({ showVi: true }, [line('Now YOU ask ME. Choose a question below.|Giờ EM hỏi THẦY. Em chọn một câu hỏi bên dưới nhé.')]);
      return this.next([line('OK, my turn again!|Được, lại đến lượt thầy!')]);
    }
    if (ans) return this.again({}, [ans]);
    // "When I grow up, I'd like to…" không phải câu hỏi.
    if (this.want === 'beat' && !/\?/.test(h.raw) && !/\byou\b/.test(s) && this.got(h)) return this.heardAnswer(h);
    return this.again({}, [line(`Good question! But today we talk about ${this.d.topic}.|Câu hỏi hay! Nhưng hôm nay mình nói về ${this.d.topicVi} nhé.`)]);
  }

  protected get riddleText() { return this.u.riddleText; }
  protected answerName(a: Act) { return a.say; }
  protected wrongs(a: Act) { const same = this.bank(a.cat).filter((x) => x.id !== a.id); return same.length > 1 ? same : super.wrongs(a); }
  protected keepFacts(): Line[] {
    if (this.keep) this.mem.last = this.keep;
    return this.told.slice(0, 4);
  }
}
