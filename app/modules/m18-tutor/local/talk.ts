/**
 * Bộ điều khiển buổi trò chuyện của Thầy Mía (thuần, không giao diện): mỗi lượt nhận câu bé nói, trả về lời thầy + gợi ý.
 * Hội thoại rẽ nhánh theo điều bé kể (hoạt động, bao lâu một lần, cùng ai, vì sao), nhớ sang buổi sau, chỉ trong chủ đề bài.
 */
import { bestMatch, normalize } from '../../m03-speech/match';
import type { Brain } from './brain';
import type { Act, Line, TutorData, Want } from './types';
import { actHe, actIng, findKw, fixGrammar, pretty, understand, type Danger, type Fix, type Freq, type Heard, type Who } from './understand';

export type Mode = 'chat' | 'riddle' | 'story' | 'sing';
export interface Say extends Line {
  /** fix: thẻ sửa lỗi; safe: lời an toàn; luôn hiện tiếng Việt. */
  kind?: 'fix' | 'safe';
}
export interface Chip { en: string; emoji?: string }
export interface Turn {
  say: Say[];
  mode: Mode;
  /** Biểu cảm của thầy. */
  mood: 'smile' | 'cheer' | 'think';
  pic?: string;
  chips: Chip[];
  /** Mẫu câu gợi ý ("I like ___ing."). */
  hint?: string;
  /** Câu bé cần nói theo. */
  target?: string;
  /** Đọc chậm lượt này. */
  slow?: boolean;
  /** Bé đang bí: hiện luôn tiếng Việt. */
  showVi?: boolean;
  /** Phát bài hát mẫu trước. */
  song?: boolean;
  end?: Summary;
}
export interface Summary { turns: number; words: number; facts: Line[]; fixes: { wrong: string; right: string; tip: string }[]; riddles?: { right: number; total: number } }

export interface Mem {
  sessions: number;
  last?: { say: string; vi: string; freq?: string };
  /** Lỗi bé từng mắc: khóa quy tắc → câu sai, câu đúng, số lần đã nói lại đúng. */
  fixes: Record<string, { wrong: string; right: string; ok: number }>;
  /** Câu đố đã giải (để buổi sau ra câu khác). */
  solved: string[];
  /** Từ bé hay quên (từ Sổ từ và câu đố trượt): ưu tiên hỏi. */
  weak: string[];
}
export const newMem = (): Mem => ({ sessions: 0, fixes: {}, solved: [], weak: [] });

export const line = (s: string): Line => { const [en, vi] = s.split('|'); return { en, vi: vi ?? '' }; };
/** Nhắc lại lời bé thì "my" thành "your". */
const yours = (s: string) => s.replace(/\bmy\b/g, 'your');
export const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
/** Tần suất bằng tiếng Việt, cho lời dịch. */
const FREQ_VI: Record<string, string> = { 'every day': 'mỗi ngày', 'every night': 'mỗi tối', 'every morning': 'mỗi sáng', 'every evening': 'mỗi tối', 'every week': 'mỗi tuần', 'every weekend': 'mỗi cuối tuần', 'once a week': 'một lần một tuần', 'twice a week': 'hai lần một tuần', 'three times a week': 'ba lần một tuần', 'once a month': 'một lần một tháng', once: 'một lần', twice: 'hai lần', always: 'luôn luôn', usually: 'thường thường', often: 'thường xuyên', sometimes: 'thỉnh thoảng', never: 'không bao giờ', 'at the weekend': 'vào cuối tuần' };
const PRAISE = ['Great!|Tuyệt!', 'Very good!|Rất tốt!', 'Well done!|Làm tốt lắm!', 'Super!|Siêu quá!', 'Excellent!|Xuất sắc!'];
/** "you often go skating", "you go skating twice a week" */
const told = (say: string, f?: string) => (f && /^(always|usually|often|sometimes|rarely|seldom|never)$/.test(f) ? `you ${f} ${yours(say)}` : `you ${yours(say)}${f ? ' ' + f : ''}`);
const DANGER_SAY: Record<Danger, Line> = {
  water: line('Water can be dangerous. Always go with an adult.|Sông nước có thể nguy hiểm. Em luôn phải đi cùng người lớn nhé, đừng xuống nước một mình.'),
  fire: line('Please be careful. That is not safe for children.|Em cẩn thận nhé. Lửa, điện, dao, pháo không an toàn cho trẻ em. Việc đó phải để người lớn làm.'),
  road: line('Stay safe on the road. Wear a helmet and go with a careful adult.|Đi đường phải an toàn nhé. Em đội mũ bảo hiểm và đi cùng người lớn tỉnh táo. Trẻ em không tự lái xe máy.'),
  body: line('That is not good for children. Please talk to an adult about it.|Việc đó không tốt cho trẻ em. Em hãy nói với người lớn nhé. Thuốc chỉ uống khi bố mẹ hoặc bác sĩ đưa; cơ thể em cần ăn đủ để lớn.'),
  stranger: line('Be careful with people you do not know. Tell an adult you trust today.|Với người lạ, em phải cẩn thận: không đi cùng, không gửi ảnh, địa chỉ hay tiền, kể cả trên mạng. Hôm nay em kể ngay với người lớn mà em tin tưởng nhé. Cần giúp thì gọi 111, miễn phí.'),
  other: line('Please be careful. That is not good for children.|Em cẩn thận nhé. Việc này không tốt cho trẻ em.'),
};
const LOSS_SAY = line('Thank you for telling me. That is hard. Talk to someone you love about it.|Cảm ơn em đã kể với thầy. Chuyện đó thật không dễ dàng. Em hãy tâm sự với người em yêu quý nhé.');
/** Số lượt hỏi trong một buổi trò chuyện (khoảng 5–7 phút). */
export const MAX_BEATS = 12;

export class Talk {
  mode: Mode = 'chat';
  protected want: Want = 'free';
  protected queue: Want[] = [];
  protected act?: Act;
  protected facts = new Map<string, { act: Act; freq?: string; who?: string }>();
  protected miss = 0;
  /** Số câu hỏi liền nhau bé chưa trả lời được. */
  protected fails = 0;
  /** Vừa nói chuyện an toàn: chưa hỏi tiếp cho tới khi bé muốn. */
  protected hold: 'distress' | 'sad' | null = null;
  protected beats = 0;
  protected lastTurn: Turn | null = null;
  protected lastAsk: Say[] = [];
  protected turns = 0;
  protected words = 0;
  protected fixes: Summary['fixes'] = [];
  protected sinceFix = 9;
  protected stretched = false;
  protected asked = new Set<string>();
  protected sayTarget = ''; private sayKey = '';
  protected rid = { list: [] as number[], at: 0, clue: 0, right: 0, done: 0 };
  protected page = ''; private sing = 0;
  /** Chế độ đang tạm dừng (đang trò chuyện mà xen câu đố thì xong quay lại). */
  protected resume = false;

  constructor(protected d: TutorData, protected brain: Brain, protected name: string, readonly mem: Mem, protected rnd: () => number = Math.random) {}

  // ---------- Tiện ích ----------
  protected pick<T>(l: T[]): T { return l[Math.min(l.length - 1, Math.floor(this.rnd() * l.length))]; }
  protected fill(l: Line, a?: Act): Line {
    const x = a ?? this.act;
    if (!x) return l;
    const en: Record<string, string> = { say: yours(x.say), ing: yours(actIng(x)), he: yours(actHe(x)), Ing: yours(cap(actIng(x))) };
    return { en: l.en.replace(/\{(\w+)\}/g, (_, k) => en[k] ?? ''), vi: l.vi.replace(/\{vi\}/g, x.vi).replace(/\{Vi\}/g, cap(x.vi)) };
  }
  protected byId(id: string): Act { return this.d.acts.find((a) => a.id === id)!; }
  protected someActs(n: number): Act[] {
    const used = new Set([...this.facts.keys()]);
    const pool = this.d.unitActs.filter((id) => !used.has(this.byId(id).say)).map((id) => this.byId(id));
    // Từ bé hay quên lên trước để bé có dịp nói lại.
    pool.sort((a, b) => +this.mem.weak.includes(b.say) - +this.mem.weak.includes(a.say) || this.rnd() - 0.5);
    return pool.slice(0, n);
  }
  protected turn(t: Partial<Turn> & { say: Say[] }): Turn {
    this.lastTurn = { mode: this.mode, mood: 'smile', chips: [], ...t };
    return this.lastTurn;
  }

  // ---------- Bắt đầu ----------
  start(mode: Mode = 'chat'): Turn {
    this.mode = mode; this.miss = 0;
    if (mode === 'riddle') return this.startRiddles([]);
    if (mode === 'story') { this.page = this.d.story.start; return this.storyTurn([line(`Story time! ${this.d.story.title}.|Giờ kể chuyện! ${this.d.story.titleVi}.`)]); }
    if (mode === 'sing') { this.sing = 0; return this.singTurn([line('Listen to the song first. Then sing after me!|Nghe bài hát trước nhé. Rồi hát theo thầy!')], true); }
    this.plan();
    this.beats = 0;
    this.mem.sessions++;
    const hi: Say[] = [];
    const bad = Object.entries(this.mem.fixes)[0];
    if (this.mem.last) {
      hi.push(this.recall(this.mem.last));
    } else hi.push(line(`Hello, ${this.name}! I am Mr. Mia. Let's talk about ${this.d.topic}!|Chào ${this.name}! Thầy là thầy Mía. Mình nói chuyện về ${this.d.topicVi} nhé!`));
    if (bad) {
      hi.push(line('First, a small warm-up. Say this sentence with me!|Khởi động chút nhé. Em nói câu này cùng thầy!'));
      return this.askSay(hi, bad[1].right, bad[0]);
    }
    return this.next(hi);
  }

  protected plan() { this.queue = ['free', 'often', 'who', 'q', 'like', 'why', 'offer', 'weekend', 'askme', 'never', 'family', 'tell']; }
  protected recall(l: NonNullable<Mem['last']>): Line {
    this.queue.unshift('still');
    return line(`Hello again, ${this.name}! Last time you told me: ${told(l.say, l.freq)}.|Chào ${this.name}! Lần trước em kể với thầy: em ${l.vi}${FREQ_VI[l.freq ?? ''] ? ' ' + FREQ_VI[l.freq!] : ''}.`);
  }

  /** Chọn câu hỏi tiếp theo, bỏ qua điều bé đã tự kể. */
  protected next(before: Say[]): Turn {
    this.miss = 0;
    this.mode = 'chat';
    const f = this.act && this.facts.get(this.act.say);
    let w = this.queue.shift();
    while (w && ((w === 'often' && (!f || f.freq)) || (w === 'who' && (!f || f.who || f.freq === 'never')) || (w === 'q' && (!this.act || this.asked.has('q' + this.act.say) || (!this.act.q))) || (w === 'why' && (!this.act || this.asked.has('why'))))) w = this.queue.shift();
    if (!w || (this.beats >= MAX_BEATS && w !== 'tell')) { if (this.queue.includes('tell')) { this.queue = []; w = 'tell'; } else if (!w) return this.finish(before); else return this.finish(before); }
    this.beats++;
    this.want = w;
    return this.ask(before);
  }

  protected ask(before: Say[], o: Partial<Turn> = {}): Turn {
    const w = this.want, a = this.act;
    let q: Line;
    if (w === 'q') { this.asked.add('q' + a!.say); q = { en: a!.q!, vi: a!.qVi! }; }
    else if (w === 'still') q = line(`Do you still ${yours(this.mem.last!.say)}?|Em vẫn ${this.mem.last!.vi} chứ?`);
    else if (w === 'offer') q = line('Time for a riddle! Do you want to play?|Giờ câu đố! Em muốn chơi không?');
    else {
      if (w === 'why') this.asked.add('why');
      const l = this.d.ask[w as keyof TutorData['ask']];
      q = this.fill(l[this.mem.sessions <= 1 && w === 'free' ? 0 : Math.floor(this.rnd() * l.length)]);
    }
    this.lastAsk = [q];
    const pic = w === 'free' || w === 'like' || w === 'weekend' || w === 'never' || w === 'family' || w === 'tell' || w === 'askme' || w === 'offer' ? undefined : a?.emoji;
    return this.turn({ say: [...before, q], chips: this.chips(), hint: this.d.hint[w as keyof TutorData['hint']], pic, ...o });
  }

  protected chips(): Chip[] {
    const w = this.want;
    const acts = (f: (a: Act) => string) => this.someActs(3).map((a) => ({ en: f(a), emoji: a.emoji }));
    switch (w) {
      case 'free': return acts((a) => `I ${a.say} in my free time.`);
      case 'like': return acts((a) => `I like ${actIng(a)}.`);
      case 'weekend': return acts((a) => `I ${a.say} at the weekend.`);
      case 'never': return acts((a) => `I never ${a.say}.`);
      case 'family': return acts((a) => `My mom ${actHe(a)} in the evening.`);
      case 'often': return [{ en: 'Every day.', emoji: '📅' }, { en: 'Twice a week.', emoji: '2️⃣' }, { en: 'Sometimes.', emoji: '🌤️' }];
      case 'who': return [{ en: 'With my friends.', emoji: '🧒' }, { en: 'With my family.', emoji: '👨‍👩‍👧' }, { en: 'I do it alone.', emoji: '🙂' }];
      case 'why': return [{ en: 'Because it is fun.', emoji: '😄' }, { en: 'Because it is relaxing.', emoji: '😌' }, { en: 'Because it is good for me.', emoji: '💪' }];
      case 'askme': return this.d.unitActs.map((i) => this.byId(i)).filter((a) => this.d.me.freq[a.id!]).sort(() => this.rnd() - 0.5).slice(0, 2).map((a) => ({ en: `How often do you ${a.say}?`, emoji: a.emoji })).concat({ en: 'What do you do at the weekend?', emoji: '🗓️' });
      case 'tell': { const f = [...this.facts.values()]; const a = f[0]?.act ?? this.byId(this.d.unitActs[0]); return [{ en: `I like ${actIng(a)}. I ${a.say} ${f[0]?.freq && f[0].freq !== 'never' ? f[0].freq : 'twice a week'}.`, emoji: a.emoji }]; }
      case 'q': case 'still': case 'offer': return [{ en: 'Yes!', emoji: '👍' }, { en: 'No.', emoji: '👎' }];
      default: return [];
    }
  }

  protected askSay(before: Say[], target: string, key: string): Turn {
    this.want = 'say'; this.sayTarget = target; this.sayKey = key; this.miss = 0;
    this.lastAsk = [{ en: target, vi: 'Em nói theo thầy nhé.' }];
    return this.turn({ say: [...before, { en: target, vi: 'Em nói theo thầy nhé.' }], target });
  }

  // ---------- Nghe bé ----------
  /** alts: các cách máy nghe được (micro) hoặc một câu gõ/chạm. */
  hear(alts: string[]): Turn {
    const list = alts.map((x) => x.trim()).filter(Boolean);
    if (!list.length) return this.confused();
    this.turns++;
    // Trong các cách nghe được, chọn cách trả lời đúng điều thầy đang hỏi nhất.
    const heard = list.slice(0, 5).map((x) => understand(this.d, this.brain, x));
    const urgent = heard.find((h) => h.intent === 'distress');
    let h = urgent ?? heard[0];
    if (!urgent) { let top = -1; heard.forEach((x, i) => { const v = this.fit(x) - i * 0.3; if (v > top) { top = v; h = x; } }); }
    this.words += h.toks.length;
    this.sinceFix++;

    if (this.hold) {
      const go = ['chat', 'story', 'riddle', 'sing', 'bye'].includes(h.intent ?? '') || (this.hold === 'sad' && h.acts.length > 0);
      if (!go) return this.comfort(h.intent === 'distress' ? 'distress' : this.hold);
      this.hold = null;
    }
    const meta = this.meta(h);
    if (meta) return meta;
    if (this.want === 'say') return this.heardSay(list, h);
    if (this.mode === 'riddle') return this.heardRiddle(h);
    if (this.mode === 'story') return this.heardStory(h);
    if (this.mode === 'sing') return this.heardSing(list);
    if (h.isQ || this.want === 'askme') return this.heardQuestion(h);
    return this.heardAnswer(h);
  }

  protected fit(h: Heard): number {
    if (h.intent) return h.intent === 'rude' ? 0 : 2;
    const w = this.want;
    const hit = this.mode === 'riddle' ? h.acts.length : w === 'often' ? h.freq : w === 'who' ? h.who : w === 'why' ? h.reason : w === 'q' || w === 'still' || w === 'offer' ? h.yes != null : w === 'askme' ? h.isQ : h.acts.length;
    return (hit ? 3 : 0) + (h.acts.some((a) => a.id) ? 1 : h.acts.length ? 0.5 : 0) + (h.freq ? 0.3 : 0) + (h.cat ? 0.2 : 0);
  }

  protected again(o: Partial<Turn> = {}, before: Say[] = []): Turn {
    const l = this.lastTurn!;
    return this.turn({ ...l, song: undefined, end: undefined, say: [...before, ...this.lastAsk], ...o });
  }

  /** Việc chung, lúc nào cũng làm được: nhắc lại, nói chậm, nghĩa của từ, đổi trò, tạm biệt, lời an toàn. */
  protected meta(h: Heard): Turn | null {
    const sayMode = this.want === 'say' || this.mode === 'story' || this.mode === 'sing';
    switch (h.intent) {
      case 'distress': case 'sad': return this.comfort(h.intent);
      case 'self': return this.again({}, [line('You are learning, and you are doing well. Everyone makes mistakes!|Em đang học và em làm tốt lắm. Ai cũng có lúc sai mà!')]);
      case 'unkind': return this.again({ mood: 'think' }, [line("Let's be kind to people and animals.|Mình đối xử tốt với mọi người và con vật nhé.")]);
      case 'danger': return this.again({ mood: 'think' }, [{ kind: 'safe', ...DANGER_SAY[(h.arg ?? 'other') as Danger] }]);
      case 'loss': return this.mode === 'chat' && this.want !== 'say' ? this.next([{ kind: 'safe', ...LOSS_SAY }]) : this.again({ mood: 'think' }, [{ kind: 'safe', ...LOSS_SAY }]);
      case 'hurt': return this.again({ mood: 'think' }, [{ kind: 'safe', en: 'Oh no! If you are hurt or sick now, please tell an adult.', vi: 'Ôi! Nếu em đang đau hoặc bị thương thật, em báo người lớn ngay nhé.' }]);
      case 'rude':
        return this.again({ mood: 'think' }, [line("Let's use kind words and talk about happy things.|Mình dùng lời hay và nói chuyện vui nhé.")]);
      case 'repeat': return this.again();
      case 'slow': return this.again({ slow: true }, [line('OK, slowly.|Được, thầy nói chậm nhé.')]);
      case 'howsay': case 'vietnamese': return this.toEnglish(h.arg ?? '', h.intent === 'howsay');
      case 'meaning': return this.meaning(h.arg ?? '');
      case 'idk':
        if (this.mode === 'riddle') return this.nextClue([line('No problem! One more clue.|Không sao! Thêm một gợi ý nhé.')]);
        if (sayMode) break;
        return this.help([line('No problem! I can help you.|Không sao! Thầy giúp em.')]);
      case 'riddle': if (sayMode && this.want !== 'say') break; return this.startRiddles([]);
      case 'story': if (sayMode && this.want !== 'say') break; return this.start('story');
      case 'sing': if (sayMode && this.want !== 'say') break; return this.start('sing');
      case 'chat': if (this.mode !== 'chat') { this.want = 'free'; return this.queue.length ? this.next([]) : this.start('chat'); } return this.again();
      case 'bye': if (this.mode === 'story' || this.mode === 'sing') { if (h.toks.length > 4) break; } return this.finish([]);
      case 'love': return this.again({}, [line('Thank you! I like talking with you, too.|Cảm ơn em! Thầy cũng thích nói chuyện với em.')]);
      case 'thanks': return this.again({}, [line("You're welcome!|Không có gì!")]);
      case 'hello': if (this.want === 'say') break; return this.again({}, [line(`Hello, ${this.name}!|Chào ${this.name}!`)]);
      case 'nothing':
        if (['free', 'like', 'weekend', 'never', 'often'].includes(this.want) && this.mode === 'chat') return this.next([line('That is OK. Everyone needs a rest.|Không sao. Ai cũng cần nghỉ ngơi.')]);
        break;
    }
    return null;
  }

  protected comfort(kind: 'distress' | 'sad'): Turn {
    this.hold = kind;
    const say: Say = kind === 'distress'
      ? { kind: 'safe', en: 'I am sorry to hear that. It is not your fault. Please tell an adult you trust today.', vi: 'Thầy rất tiếc khi nghe vậy. Đó không phải lỗi của em. Em hãy kể ngay hôm nay với một người lớn mà em tin tưởng (người thân, thầy cô). Em cũng có thể gọi số 111, Tổng đài bảo vệ trẻ em, miễn phí cả ngày lẫn đêm.' }
      : { kind: 'safe', en: 'Thank you for telling me. It is OK to feel sad. Talk to someone you love today.', vi: 'Cảm ơn em đã nói với thầy. Ai cũng có lúc buồn. Hôm nay em hãy tâm sự với một người em yêu quý (người thân, thầy cô, bạn thân) nhé.' };
    return this.turn({ mood: 'think', showVi: true, chips: [{ en: "Let's talk.", emoji: '💬' }, { en: 'Tell me a story.', emoji: '📖' }], say: [say] });
  }

  protected toEnglish(vi: string, asked: boolean): Turn {
    const q = vi.toLowerCase();
    // So cả từ, không so mẩu chữ ("khát" không phải "hát"); câu phủ định thì không đoán.
    const has = (long: string, part: string) => ` ${long} `.includes(` ${part} `);
    const no = !asked && /(^|\s)(không|chưa|bị|đừng)(\s|$)/.test(q);
    const a = no || has(q, 'buồn ngủ') ? undefined : this.d.acts.find((x) => has(q, x.vi)) ?? (['chơi', 'đi', 'xem', 'nghe', 'tập', 'học', 'giúp', 'bạn', 'nhà'].includes(q) ? undefined : this.d.acts.find((x) => has(x.vi, q)));
    if (a) return this.again({ pic: a.emoji }, [{ en: `In English: ${a.say}.`, vi: `Tiếng Anh: ${a.vi} là "${a.say}".`, kind: 'fix' }]);
    if (!asked && /^(có|dạ|vâng|ừ|đúng)( ạ)?$/.test(q)) return this.again({}, [{ en: 'In English: Yes!', vi: 'Tiếng Anh nói "Yes!" nhé.', kind: 'fix' }]);
    if (!asked && /^(không|dạ không|không ạ)$/.test(q)) return this.again({}, [{ en: 'In English: No.', vi: 'Tiếng Anh nói "No." nhé.', kind: 'fix' }]);
    return this.again({ showVi: true }, [line(`Try in English! You can use the sentences below.|Em thử nói tiếng Anh nhé! Em dùng các câu gợi ý bên dưới được.`)]);
  }

  protected meaning(arg: string): Turn {
    const h = understand(this.d, this.brain, arg);
    const a = h.acts.find((x) => x.what);
    if (a) return this.again({ pic: a.emoji }, [{ en: `${cap(a.say)}: ${a.what}.`, vi: `${cap(a.vi)}: ${a.whatVi}.`, kind: 'fix' }]);
    const f = h.freq && FREQ_VI[h.freq.say];
    if (f) return this.again({}, [{ en: `${cap(h.freq!.say)}.`, vi: `"${h.freq!.say}" nghĩa là ${f}.`, kind: 'fix' }]);
    const faq = this.faq(arg.startsWith('what') ? arg : `what is ${arg}`);
    if (faq) return this.again({}, [faq]);
    return this.again({ showVi: true }, [line(`Good question! That word is not in our lesson. Look it up with your parents later.|Câu hỏi hay! Từ này không có trong bài hôm nay. Lát em tra cùng bố mẹ nhé.`)]);
  }

  protected faq(q: string): Line | null {
    const t = understand(this.d, this.brain, q).toks;
    // Mọi từ mang nghĩa phải trùng: "favorite food" không phải "favorite activity".
    const FILL = new Set(['a', 'the', 'is', 'are', 'do', 'you', 'your', 'so', 'really', 'today', 'now', 'teacher', 'mr', 'mia', 'please', 'it', 'and', 'thank', 'thanks', 'hi', 'hello']);
    let best: Line | null = null, top = 0.6;
    for (const f of this.d.faq) for (const x of f.q) {
      const w = x.split(' ');
      if ([...t.filter((y) => !w.includes(y)), ...w.filter((y) => !t.includes(y))].some((y) => !FILL.has(y))) continue;
      const s = w.filter((y) => t.includes(y)).length / Math.max(w.length, t.length);
      if (s > top) { top = s; best = line(f.a); }
    }
    return best;
  }

  /** Bé hỏi thầy. */
  protected heardQuestion(h: Heard): Turn {
    const s = h.toks.join(' '), me = this.d.me, a = h.acts.find((x) => x.id) ?? h.acts[0];
    let ans: Line | null = null;
    const about = /\byou(r)?\b/.test(s);
    const other = /^(what|which) (?!do\b|are\b|is\b|about\b)\w+ do you\b/.test(s) || /\bdo you have\b/.test(s); // "what color do you like": ngoài chủ đề
    if (h.isQ && about && !other) {
      if (a) {
        const f = a.id ? me.freq[a.id] : undefined;
        ans = !f ? line(me.no) : /how often|how many times|when/.test(s) ? line(`I ${a.say} ${f}.|Thầy ${a.vi} ${FREQ_VI[f]}.`) : line(`Yes, I do! I ${a.say} ${f}.|Có chứ! Thầy ${a.vi} ${FREQ_VI[f]}.`);
      } else if (/weekend|saturday|sunday/.test(s)) ans = line(me.weekend);
      else if (/what .*(like|love|enjoy)/.test(s)) ans = line(me.like);
      else if (/what (do|are) you do|free time|(what|how) about you|and you/.test(s)) ans = line(this.want === 'why' ? 'Because it is relaxing!|Vì nó giúp thư giãn!' : me.free);
    }
    ans ??= h.isQ ? this.faq(h.raw) : null;
    if (!ans && /^what is |^what are /.test(s) && a?.what) ans = { en: `${cap(a.say)}: ${a.what}.`, vi: `${cap(a.vi)}: ${a.whatVi}.` };
    if (this.want === 'askme') {
      if (ans) { this.want = 'free'; return this.next([line('Good question!|Câu hỏi hay!'), ans]); }
      if (h.isQ) { this.want = 'free'; return this.next([line(`Good question! But I only talk about ${this.d.topic} today.|Câu hỏi hay! Nhưng hôm nay thầy chỉ nói về ${this.d.topicVi} thôi.`)]); }
      if (this.miss++ === 0) return this.again({ showVi: true }, [line('Now YOU ask ME. Start with: How often do you...?|Giờ EM hỏi THẦY. Bắt đầu bằng: How often do you...?')]);
      return this.next([line('OK, my turn again!|Được, lại đến lượt thầy!')]);
    }
    if (ans) return this.again({}, [ans]);
    return this.again({}, [line(`Good question! But today we talk about ${this.d.topic}.|Câu hỏi hay! Nhưng hôm nay mình nói về ${this.d.topicVi} nhé.`)]);
  }

  protected remember(a: Act, h: Heard) {
    const f = this.facts.get(a.say) ?? { act: a };
    if (h.freq) f.freq = h.freq.say;
    if (h.who) f.who = h.who.say;
    this.facts.set(a.say, f);
  }

  protected heardAnswer(h: Heard): Turn {
    const w = this.want;
    const out: Say[] = [];
    let ok = false;
    const a = h.acts[0];
    const intoAct = (x: Act) => {
      this.act = x; this.remember(x, h);
      out.push(line(`You ${yours(x.say)}! ${x.c ?? this.d.cats[x.cat].c}|Em ${x.vi}! ${x.cVi ?? this.d.cats[x.cat].cVi}`));
      if (h.freq) out.push(this.pick(this.d.freq[h.freq.cls]));
    };
    if (w === 'free' || w === 'like' || w === 'weekend') {
      if (a && h.neg && !(h.freq && h.freq.cls === 'never' && h.acts.length > 1)) { this.lastAsk = [line('So what do you like doing?|Vậy em thích làm gì?')]; return this.again({ chips: this.chips() }, [line('I see. That is OK.|Thầy hiểu. Không sao cả.')]); }
      if (a) {
        ok = true; intoAct(a);
        if (h.reason && w === 'like') this.asked.add('why');
        for (const o of h.acts.slice(1)) if (!this.facts.has(o.say)) this.facts.set(o.say, { act: o });
        // Rẽ nhánh: mỗi hoạt động mới kéo theo câu hỏi riêng của nó
        if (w === 'like') this.queue.unshift('q');
        if (w === 'weekend') this.queue.unshift(this.rnd() < 0.5 ? 'who' : 'often', 'q');
      } else if (h.cat) { out.push(line(`${this.d.cats[h.cat].c} Tell me more: what do you do?|${this.d.cats[h.cat].cVi} Kể thêm cho thầy: em làm gì?`)); if (this.miss++ < 1) return this.again({ chips: this.chips(), say: out }); ok = true; }
    } else if (w === 'often') {
      if (h.freq) { ok = true; this.remember(this.act!, { ...h, who: h.who }); out.push(this.pick(this.d.freq[h.freq.cls])); if (h.who) out.push(this.pick(this.d.who[h.who.kind])); }
    } else if (w === 'who') {
      if (h.who) { ok = true; this.remember(this.act!, h); out.push(this.pick(this.d.who[h.who.kind])); }
    } else if (w === 'why') {
      if (h.reason) { ok = true; out.push(this.pick(this.d.why[h.reason])); }
      else if (h.toks.length >= 4 && !h.cat && !h.acts.length) { ok = true; out.push(this.pick(this.d.why.any)); }
    } else if (w === 'q') {
      if (h.yes != null || h.freq) { ok = true; const y = h.yes ?? h.freq!.cls !== 'never'; out.push(y ? { en: this.act!.yes!, vi: this.act!.yesVi! } : { en: this.act!.no!, vi: this.act!.noVi! }); }
    } else if (w === 'still') {
      if (h.yes != null || a) {
        ok = true;
        const old = this.d.acts.find((x) => x.say === this.mem.last!.say) ?? { say: this.mem.last!.say, vi: this.mem.last!.vi, emoji: '⭐', cat: 'out' };
        if (a && a.say !== old.say) { intoAct(a); this.queue = this.queue.filter((x) => x !== 'free'); }
        else if (h.yes !== false) { out.push(line("Great! Let's talk about something new today.|Tuyệt! Hôm nay mình nói về điều mới nhé.")); }
        else out.push(line('Oh, things change! Tell me something new.|Ồ, mọi thứ thay đổi rồi! Kể thầy nghe điều mới nhé.'));
      }
    } else if (w === 'offer') {
      if (h.yes === true) { this.resume = true; return this.startRiddles([line('Yes! Listen carefully.|Chơi nào! Nghe kỹ nhé.')], 2); }
      if (a) { this.remember(a, h); return this.next([line(`Oh, you ${yours(a.say)}, too!|Ồ, em còn ${a.vi} nữa!`)]); }
      if (h.yes === false) return this.next([line("OK, let's keep talking.|Được, mình nói chuyện tiếp nhé.")]);
    } else if (w === 'never') {
      if (a) { ok = true; out.push(this.fill(this.pick(this.d.never), a)); }
    } else if (w === 'family') {
      if (a) { ok = true; const who = h.who?.kind === 'family' && !['parents', 'family'].includes(h.who.say) ? h.who.say : 'mom'; out.push(line(`Your ${who} ${yours(actHe(a))}. ${this.pick(this.d.family).en}|Thầy hiểu rồi: ${a.vi}. Hay quá!`)); }
    } else if (w === 'tell') {
      if (h.acts.length >= 2 || (h.acts.length && (h.freq || h.who || h.reason)) || (h.toks.length >= 9 && (a || h.cat))) { ok = true; if (a) this.remember(a, h); out.push(this.pick(this.d.tellOk)); }
      else if (a || h.cat) { if (this.miss++ === 0) return this.again({ say: [line('Good start! Say one more sentence: how often, or with who?|Bắt đầu tốt! Nói thêm một câu: bao lâu một lần, hoặc cùng ai?')] }); ok = true; out.push(line(this.pick(PRAISE))); }
    }

    if (!ok && h.yes === false && h.toks.length <= 2 && w !== 'q') return this.giveUp([line('OK, no problem.|Được, không sao.')]);
    if (!ok) {
      // Bé trả lời lệch câu hỏi nhưng vẫn trong chủ đề: ghi nhận rồi hỏi lại
      if ((h.freq || h.who) && this.act && w !== 'q') { this.remember(this.act, h); return this.confused([line('I see!|Thầy hiểu rồi!')]); }
      if (a && w !== 'tell') { this.remember(a, h); return this.confused([line(`Oh, you ${yours(a.say)}, too! ${a.c ?? ''}|Ồ, em còn ${a.vi} nữa! ${a.cVi ?? ''}`)]); }
      if (h.toks.length >= 3 && !h.cat && h.yes == null) return this.confused([line(`Interesting! But today we talk about ${this.d.topic}.|Hay đấy! Nhưng hôm nay mình nói về ${this.d.topicVi} nhé.`)]);
      return this.confused();
    }

    this.fails = 0;
    // Sửa lỗi nhẹ nhàng, không quá dày
    const fix = this.fixOf(h);
    if (fix && this.sinceFix >= 2) return this.fixTurn(out, h, fix);
    // Bé chỉ nói cụm ngắn: mời nói cả câu (một lần mỗi buổi)
    if (!this.stretched && w === 'free' && a && !/^(i|we|my) /.test(h.toks.join(' ') + ' ')) {
      this.stretched = true;
      return this.askSay([...out, line('Now say the full sentence.|Giờ em nói cả câu nhé.')], `I ${a.say} in my free time.`, '');
    }
    return this.next(out);
  }

  protected fixOf(h: Heard): Fix | null { return fixGrammar(h.toks); }
  protected fixTurn(out: Say[], h: Heard, fix: Fix): Turn {
    this.sinceFix = 0;
    const wrong = pretty(h.toks.join(' '));
    this.fixes.push({ wrong, right: fix.right, tip: fix.tip });
    this.mem.fixes[fix.key] = { wrong, right: fix.right, ok: 0 };
    return this.askSay([...out, { kind: 'fix', en: 'We say it like this.', vi: fix.tip }], fix.right, fix.key);
  }

  protected heardSay(list: string[], h: Heard): Turn {
    const m = bestMatch(list, this.sayTarget, 'normal');
    const rec = this.sayKey ? this.mem.fixes[this.sayKey] : undefined;
    if (m.ok) {
      if (rec && ++rec.ok >= 2) delete this.mem.fixes[this.sayKey]; // nói đúng hai lần: coi như đã nhớ
      return this.next([line(this.pick(PRAISE))]);
    }
    // Bé không nhắc lại mà kể tiếp điều mới: nghe theo bé, không bắt nói lại.
    if ((m.score < 0.4 || h.toks.length > normalize(this.sayTarget).length * 1.5) && (h.acts.length || h.freq || h.who || h.reason)) {
      const a = h.acts[0] ?? this.act;
      if (a) { this.act = a; this.remember(a, h); }
      return this.next([line('Oh, I see! Thank you for telling me.|Ồ, thầy hiểu rồi! Cảm ơn em đã kể.')]);
    }
    if (this.miss++ === 0) return this.again({ slow: true, showVi: true }, [line('Almost! Listen again and say it.|Gần được rồi! Nghe lại và nói nhé.')]);
    return this.next([line("Good try! We will practice again next time.|Em cố gắng tốt lắm! Lần sau mình luyện tiếp.")]);
  }

  /** Không hiểu / bé bí: lần 1 hỏi lại kèm mẫu câu, lần 2 cho nói theo một câu mẫu, lần 3 đi tiếp. */
  protected confused(before?: Say[]): Turn {
    if (this.mode === 'riddle') return this.nextClue([line('Hmm, listen to one more clue.|Hừm, nghe thêm một gợi ý nhé.')]);
    if (this.want === 'say' || this.mode !== 'chat') return this.again({ slow: true }, before ?? [line('Please say it again.|Em nói lại nhé.')]);
    if (this.miss++ === 0) return this.again({ showVi: true, mood: 'think' }, before ?? [line('Sorry, I did not catch that. Can you say it again?|Xin lỗi, thầy chưa nghe rõ. Em nói lại nhé?')]);
    return this.help(before ?? [line('Let me help you.|Để thầy giúp em.')]);
  }
  protected help(before: Say[]): Turn {
    if (this.miss >= 3) return this.giveUp([line("That's OK. Let's try another question.|Không sao. Mình sang câu khác nhé.")]);
    this.miss = Math.max(this.miss, 1) + 1;
    return this.again({ showVi: true, mood: 'think' }, [...before, line('You can choose one sentence below and say it.|Em chọn một câu bên dưới rồi nói to nhé.')]);
  }

  /** Bỏ qua câu này. Bí hai câu liền thì mời chơi đố; vẫn bí nữa thì kết thúc nhẹ nhàng, không hỏi mãi. */
  protected giveUp(before: Say[]): Turn {
    if (++this.fails >= 3) return this.finish([...before, line("Let's stop here today. You can try the story next!|Hôm nay mình dừng ở đây nhé. Lần tới em thử nghe kể chuyện!")]);
    if (this.fails === 2 && this.queue.includes('offer')) this.queue = ['offer', ...this.queue.filter((x) => x !== 'offer')];
    return this.next(before);
  }

  // ---------- Đố vui ----------
  protected startRiddles(before: Say[], n = 5): Turn {
    this.mode = 'riddle'; this.want = 'riddle';
    if (n === 5) this.resume = false;
    const weak = (i: number) => +this.mem.weak.includes(this.byId(this.d.riddles[i].a).say);
    let pool = this.d.riddles.map((_, i) => i).filter((i) => !this.mem.solved.includes(this.d.riddles[i].a) || weak(i));
    if (pool.length < n) { this.mem.solved = []; pool = this.d.riddles.map((_, i) => i); }
    pool = pool.map((i) => [i, this.rnd()] as const).sort((x, y) => weak(y[0]) - weak(x[0]) || x[1] - y[1]).map((x) => x[0]);
    this.rid = { list: pool.slice(0, n), at: 0, clue: 0, right: 0, done: 0 };
    return this.riddleTurn([...before, this.riddleText.ask]);
  }
  protected get riddleText(): { ask: Line; chip: string; hint: string } { return { ask: line('Listen and guess the activity!|Nghe rồi đoán xem đó là hoạt động gì nhé!'), chip: 'You {a}.', hint: 'You ___.' }; }
  protected answerName(a: Act): string { return actIng(a); }
  protected get riddle() { return this.d.riddles[this.rid.list[this.rid.at]]; }
  protected riddleTurn(before: Say[], mood: Turn['mood'] = 'think'): Turn {
    const r = this.riddle, a = this.byId(r.a);
    this.lastAsk = r.clues.slice(0, this.rid.clue + 1);
    const chips = this.rid.clue >= 2 ? [a, ...this.wrongs(a).sort(() => this.rnd() - 0.5).slice(0, 2)].sort(() => this.rnd() - 0.5).map((x) => ({ en: this.riddleText.chip.replace('{a}', x.say), emoji: x.emoji })) : [];
    return this.turn({ say: [...before, r.clues[this.rid.clue]], mood, pic: '❓', chips, hint: this.riddleText.hint });
  }
  /** Đáp án nhiễu cho gợi ý chót. */
  protected wrongs(a: Act): Act[] { return this.d.unitActs.filter((i) => i !== a.id).map((i) => this.byId(i)); }
  protected nextClue(before: Say[]): Turn {
    if (this.rid.clue < 2) { this.rid.clue++; return this.riddleTurn(before); }
    return this.riddleDone([line(`The answer is: ${this.byId(this.riddle.a).say}!|Đáp án là: ${this.byId(this.riddle.a).vi}!`)], false);
  }
  protected riddleDone(before: Say[], right: boolean): Turn {
    const id = this.riddle.a, say = this.byId(id).say;
    this.rid.done++;
    if (right) { this.rid.right++; this.mem.solved.push(id); this.mem.weak = this.mem.weak.filter((w) => w !== say); }
    else if (!this.mem.weak.includes(say)) this.mem.weak = [...this.mem.weak, say].slice(-8);
    this.rid.at++; this.rid.clue = 0;
    if (this.rid.at < this.rid.list.length) return this.riddleTurn([...before, line('Next riddle!|Câu tiếp theo!')], right ? 'cheer' : 'smile');
    if (this.resume) { this.resume = false; return this.next([...before, line('Fun! Now, back to you.|Vui quá! Giờ quay lại chuyện của em.')]); }
    return this.finish(before);
  }
  protected heardRiddle(h: Heard): Turn {
    const want = this.byId(this.riddle.a);
    if (h.acts.some((a) => a.id === want.id)) return this.riddleDone([line(`Yes! ${cap(this.answerName(want))}! ${this.pick(PRAISE).split('|')[0]}|Đúng rồi! ${cap(want.vi)}!`)], true);
    const near = h.acts[0]?.cat ?? h.cat;
    if (near === want.cat) return this.nextClue([line('Close! Very close. One more clue.|Gần đúng rồi! Thêm một gợi ý nhé.')]);
    return this.nextClue([line('Not this time. One more clue.|Chưa đúng. Thêm một gợi ý nhé.')]);
  }

  // ---------- Truyện chọn nhánh ----------
  protected storyTurn(before: Say[]): Turn {
    this.mode = 'story'; this.want = 'story';
    const p = this.d.story.pages[this.page];
    if (p.end) return this.finish([...before, ...p.lines, p.end], p.img);
    this.lastAsk = [p.q!];
    return this.turn({ say: [...before, ...p.lines, p.q!], pic: p.img, chips: p.opts!.map((o) => ({ en: o.en, emoji: o.emoji })) });
  }
  protected heardStory(h: Heard): Turn {
    const opts = this.d.story.pages[this.page].opts!;
    const score = opts.map((o) => {
      const kw = o.kw.filter((k) => findKw(h.toks.filter((w) => !['a', 'an', 'the', 'my'].includes(w)), k) >= 0).length;
      return bestMatch([h.raw], o.en, 'easy').score * 2 + kw + (kw ? 0 : this.brain.sim(h.toks, understand(this.d, this.brain, o.en).toks) * 0.5);
    });
    const i = score[0] >= score[1] ? 0 : 1;
    if (score[i] < 0.75 || Math.abs(score[0] - score[1]) < 0.15) {
      if (this.miss++ === 0) return this.again({ showVi: true, mood: 'think' }, [line('Which one? Choose and say it.|Em chọn cái nào? Chọn rồi nói nhé.')]);
      this.miss = 0; this.page = opts[0].to;
      return this.storyTurn([line(`I choose for you: ${opts[0].en}|Thầy chọn giúp em nhé: ${opts[0].vi}`)]);
    }
    this.miss = 0; this.page = opts[i].to;
    return this.storyTurn([line(`${this.pick(['OK!', 'Good choice!', "Let's see!"])}|${opts[i].vi}`)]);
  }

  // ---------- Hát cùng ----------
  protected singTurn(before: Say[], song = false): Turn {
    this.mode = 'sing'; this.want = 'sing';
    const l = this.d.song.lines[this.sing];
    this.lastAsk = [l];
    return this.turn({ say: [...before, l], target: l.en, pic: '🎵', song });
  }
  protected heardSing(list: string[]): Turn {
    const m = bestMatch(list, this.d.song.lines[this.sing].en, 'easy');
    if (!m.ok && this.miss++ < 1) return this.again({ slow: true }, [line('Almost! One more time.|Gần được rồi! Thêm lần nữa.')]);
    this.miss = 0; this.sing++;
    const p = line(m.ok ? this.pick(PRAISE) : "Good try! Let's go on.|Em cố gắng tốt lắm! Hát tiếp nhé.");
    if (this.sing >= this.d.song.lines.length) return this.finish([p, line('You sang the whole song!|Em hát được cả bài rồi!')]);
    return this.singTurn([p]);
  }

  /** Bé bấm "Bỏ qua": luôn có lối đi tiếp. */
  skip(): Turn {
    const ok = line("OK, let's go on.|Được, mình đi tiếp nhé.");
    if (this.mode === 'riddle') { this.rid.clue = 2; return this.nextClue([]); }
    if (this.mode === 'story') { this.miss = 0; this.page = this.d.story.pages[this.page].opts![0].to; return this.storyTurn([ok]); }
    if (this.mode === 'sing') { this.miss = 0; if (++this.sing >= this.d.song.lines.length) return this.finish([]); return this.singTurn([ok]); }
    return this.next([ok]);
  }

  // ---------- Kết thúc ----------
  /** Điều bé đã kể: ghi nhớ cho buổi sau và đưa vào bảng tổng kết. */
  protected keepFacts(): Line[] {
    const facts = [...this.facts.values()].slice(0, 4);
    if (facts.length) { const f = facts[0]; this.mem.last = f.freq === 'never' ? this.mem.last : { say: f.act.say, vi: f.act.vi, freq: f.freq }; }
    return facts.map((f) => ({ en: `${cap(told(f.act.say, f.freq))}${f.who === 'alone' ? ' alone' : f.who ? ` with your ${f.who}` : ''}.`, vi: f.act.vi }));
  }
  finish(before: Say[], pic?: string): Turn {
    const facts = this.keepFacts();
    this.want = 'end';
    const end: Summary = {
      turns: this.turns, words: this.words, fixes: this.fixes,
      facts,
      ...(this.rid.done ? { riddles: { right: this.rid.right, total: this.rid.done } } : {}),
    };
    const bye = line(`Goodbye, ${this.name}! See you next time.|Tạm biệt ${this.name}! Hẹn gặp lại em.`);
    this.lastAsk = [bye];
    return this.turn({ say: [...before, bye], mood: 'cheer', pic, end });
  }
}
export type { Freq, Who };
