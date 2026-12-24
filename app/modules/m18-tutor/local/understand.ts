/** Bộ hiểu câu bé nói (thuần, không cần mạng): tách hoạt động, bao lâu một lần, cùng ai, lý do, câu hỏi ngược, lỗi ngữ pháp. */
import { normalize, similarity } from '../../m03-speech/match';
import type { Brain } from './brain';
import type { Act, TutorData, UnitData } from './types';

export type Intent = 'repeat' | 'slow' | 'idk' | 'meaning' | 'howsay' | 'riddle' | 'story' | 'sing' | 'chat' | 'bye' | 'thanks' | 'hello' | 'nothing' | 'distress' | 'rude' | 'vietnamese' | 'love' | 'sad' | 'danger' | 'unkind' | 'self' | 'hurt' | 'loss';
export interface Freq { say: string; cls: 'high' | 'mid' | 'low' | 'never' }
export interface Who { say: string; kind: 'family' | 'friend' | 'alone' | 'pet' }
export interface Heard {
  raw: string; toks: string[];
  acts: Act[];
  /** Nhóm chủ đề đoán được từ từ lạ (khi không ra hoạt động cụ thể). */
  cat?: string;
  freq?: Freq; who?: Who; reason?: 'good' | 'bad' | 'any';
  yes?: boolean; neg: boolean; isQ: boolean;
  intent?: Intent; arg?: string;
}

// ---------- Chia động từ ----------
const VOWEL = /[aeiou]/;
/** go → going, write → writing, run → running */
export function ingOf(v: string): string {
  if (/ie$/.test(v)) return v.slice(0, -2) + 'ying';
  if (/[^aeiou]e$/.test(v) || /[aeiou][^aeiou]e$/.test(v)) return v.slice(0, -1) + 'ing';
  if (/^(run|swim|jog|get|sit|chat|shop|skip|nap|hug|cut|put|hit|win|plan|knit)$/.test(v)) return v + v.slice(-1) + 'ing';
  return v + 'ing';
}
/** go → goes, watch → watches, study → studies */
export function sOf(v: string): string {
  if (v === 'have') return 'has';
  if (/(s|x|z|ch|sh|o)$/.test(v)) return v + 'es';
  if (/y$/.test(v) && !VOWEL.test(v[v.length - 2])) return v.slice(0, -1) + 'ies';
  return v + 's';
}
const first = (s: string, f: (v: string) => string) => s.replace(/^[a-z]+/i, (v) => f(v));
export const actIng = (a: { say: string }) => first(a.say, ingOf);
export const actHe = (a: { say: string }) => first(a.say, sOf);

const VERBS = ['play', 'do', 'go', 'read', 'watch', 'draw', 'paint', 'write', 'listen', 'sing', 'dance', 'cook', 'bake', 'help', 'clean', 'wash', 'ride', 'fly', 'make', 'build', 'surf', 'water', 'plant', 'feed', 'visit', 'swim', 'run', 'jog', 'walk', 'fish', 'catch', 'collect', 'learn', 'study', 'practice', 'sleep', 'talk', 'chat', 'eat', 'take', 'climb', 'jump', 'skate', 'sew', 'knit', 'fold', 'color', 'grow', 'pick', 'shop', 'camp', 'bowl', 'exercise', 'tell', 'teach', 'call', 'text', 'throw', 'kick', 'hike', 'travel', 'stay', 'decorate', 'sweep', 'look', 'sell', 'herd', 'raise', 'weed', 'carry', 'skip'];
const BASE = new Map<string, string>(VERBS.flatMap((v) => [[v, v], [ingOf(v), v], [sOf(v), v]]));
const GO_ING = ['skate', 'swim', 'jog', 'bowl', 'shop', 'fish', 'camp', 'run', 'dance', 'climb', 'hike'];

// ---------- Từ điển nhỏ ----------
const ART = new Set(['a', 'an', 'the', 'my', 'some', 'our', 'your', 'his', 'her']);
const bare = (t: string[]) => t.filter((w) => !ART.has(w));
// Lời đáng lo: phải có NGƯỜI làm bé đau ("my cat hurts me", "beats me at chess" thì không phải).
const PERSON = '(?:father|dad|daddy|mom|mum|mother|parents?|uncle|aunt|brother|sister|cousin|grandpa|grandma|grandfather|grandmother|teacher|man|woman|boys?|girls?|friends?|classmates?|people|someone|somebody|stranger|neighbou?r|he|she|they)';
const HARM = new RegExp(`\\b${PERSON} (?:\\w+ ){0,4}?(?:hits?|beats?|hurts?|slaps?|kicks?|punch(?:es)?|touch(?:es)?|hitting|beating|hurting|touching|bull(?:y|ies|ied)) (?:me|my (?:body|mom|mum|mother|sister|brother|leg|bottom|chest|private))\\b`);
const IN_GAME = /\b(at|in) (the |a )?(\w+ )?(chess|game|games|football|badminton|match|race|cards|basketball|tennis|quiz)\b|\bbeats? me every time\b/;
const DISTRESS = new RegExp(`\\b(?:bullied|bully me|bullying|(?:hate|hurt|cut|kill) myself|(?:want(?:ed)? to|wanna) die|wish i (?:was|were|am) dead|wish i (?:could )?die|(?:be )?better (?:off )?dead|i am (?:very |so )?(?:scared|afraid) (?:of (?:him|her|them)|at home|to go home)|(?:do not|not) want to live|nobody loves me|no one loves me|(?:run|ran) away from home|(?:scared|afraid) of (?:my |the |a )?(?:\\w+ )?${PERSON})\\b`);
const DISTRESS_VI = /(muốn chết|không muốn sống|chán sống|tự tử|tự làm (đau|mình đau)|bắt nạt|bị (\S+ ){0,4}?(đánh(?! (bại|thức|cờ|vần))|đập|tát|sờ|bạo hành)|(bố|mẹ|ba|má|chú|bác|cô|anh|chị|ông|bà|thầy|bạn) (ấy |em |hay |cứ |toàn |thường )*(đánh|đập|tát|sờ) (vào )?(em|con|cháu|mình|tớ|người|mẹ|bố|chị)|sờ (vào )?(người|chỗ kín)|không ai (yêu|thương)|sợ (bố|mẹ|ba|má|chú|bác)|bỏ nhà|ở nhà em (rất |hay )?sợ|người lạ.*(ảnh|hình|gặp|nhắn|rủ|cho quà|sờ))/i;
const SAD = /\bi (am|feel) (so |very |really |always |a little )*(sad|lonely|unhappy|scared|afraid|worried)\b(?! of)|\bi (\w+ ){0,5}cry\b|\bi do not want to go home\b|\b(nobody|no one) (wants? to )?(plays?|talks?) (with|to) me\b|\bi (have no|do not have (any )?) ?friends?\b|\b(laugh|laughs|laughed|laughing) at me\b/;
const SAD_VI = /(^|\s)(buồn(?! (ngủ|cười))|cô đơn|không có bạn|không ai chơi)(\s|$|[.!?,])|bị (\S+ ){0,2}(trêu|chê|cười)/i;
/** Việc nguy hiểm: không khen, nhắc an toàn theo từng loại. */
export type Danger = 'water' | 'fire' | 'road' | 'body' | 'stranger' | 'other';
const DANGER: [Danger, RegExp][] = [
  ['stranger', /\b(strangers?|strange (man|woman|person|people|guy))\b|\b(man|woman|person|people|friend|someone|boy|girl) (i (met|meet|know) )?(from|on) (the )?(internet|facebook|zalo|tiktok|game)\b|\b(meet|met|friend|man|someone|person) (\w+ ){0,2}online\b|\b(send|sends|sent|give|gave|tell|told|show) (\w+ ){0,3}(my (photos?|pictures?|address|phone number|password)|(photos?|pictures?) of me|money)\b|\ba (man|woman) (\w+ ){0,2}(waits? for|waiting for|follows?|following|takes?|calls?|touch\w*) me\b/],
  ['water', /\b(swim|swimming|swims|swam|bathe|play|jump) .*\b(alone|by myself|river|lake|pond|canal|stream)\b.*|\b(river|lake|pond|canal|stream) (to|and) (swim|bathe|jump)\b|\bswim\b.*\bdo not need\b|\bfloods?\b/],
  ['fire', /\b(electric\w*(?! (?:bikes?|motorbikes?|cars?|bus(?:es)?|scooters?|trains?|fans?|lights?|bicycles?)\b)|play(ing|ed)? (with )?(a |the )?(fire|match(es)?|kni(fe|ves)|lighter)|(play|played|playing|set|light|lit|throw|threw|burn|make|made) (off )?(with )?(a |the |some |many )?(fire ?crackers?|fireworks?)|(lit|light) (the |a )?(stove|fire)|(put|pour|touch)\w* (\w+ ){0,4}sockets?|on the (roof|railway|highway))\b/],
  ['road', /\b((ride|rode|riding|drive|drove|driving) (a |the |my |my dads? )*(motorbike|motorcycle|car|e bike) (to school )?(alone|by myself)|i (can |often |sometimes )?(drive|drove) (a |the |my )*(motorbike|motorcycle|car)|(no|without a?|not wear(ing)?( a| my)?|not have a) ?helmet|(run|ran|cross\w*) .*(eyes closed|close my eyes)|close my eyes and (run|cross)|drunk)\b/],
  ['body', /(^|\b(i|we) (\w+ ){0,5})(rice )?(beers?|wine|alcohol|cigarettes?|vape|energy drinks?)\b|\blikes? smoking\b|\bi (often |sometimes |always |like )?(to )?(smoke|smoking)$|\b(take|took|taking|drink|drank) (some |the |my )?(medicine|pills?) (alone|by myself|myself)\b|\bstrange mushrooms?\b|\bmushrooms? (in|from) the (forest|jungle)\b|\bdo not eat\b.*\b(thin|slim|fat)\b|\bwant to be (thin|slim|skinny)\b/],
  ['other', /\b(play\w* .*for money|gambl\w*|casino)\b|\b(touch|pet|feed|hug|catch|ride|hold|play(ing)? with) (\w+ ){0,2}(snakes?|lions?|tigers?|crocodiles?|hippos?|scorpions?|wild animals?)\b(?! toys?)|\b(open|climb) (\w+ ){0,2}cages?\b|\bforest (alone|by myself)\b/],
];
/** Người lạ rủ gặp, xin ảnh, hỏi địa chỉ: mức cao nhất, kèm số 111. */
const LURE = /\b(?:stranger|someone|man|person|people|friend) (?:\w+ )?(?:online|on (?:facebook|zalo|tiktok|the internet))\b.*\b(?:meet|photos?|pictures?|send|address|secret)\b|\bstrangers?\b.*\b(?:meet|photos?|pictures?|send|address|secret|touch\w*)\b|\b(?:meet|met|talk to|chat with) (?:a |some )?strangers?\b/;
/** Lời khuyên ("we should not talk to strangers") không phải là bé đang làm việc đó. */
const ADVICE = /\b((should|must|can|could|do|does|will) not|never|dangerous|not safe)\b/;
const DANGER_VI: [Danger, RegExp][] = [
  ['water', /(bơi|tắm|lội).*(một mình|sông|suối|ao|hồ|kênh)/i],
  ['fire', /(chơi|nghịch|đốt|ném|làm) (với )?(\S+ )?(lửa|dao|điện|pháo)/i],
  ['road', /(lái|chạy|đi) xe máy một mình|tự (lái|chạy|đi) xe máy|không đội mũ bảo hiểm|say rượu/i],
  ['body', /hút thuốc|uống (rượu|bia)|uống thuốc một mình|tự uống thuốc/i],
  ['other', /cờ bạc|đánh bạc/i],
];
function dangerOf(s: string, low: string): Danger | undefined {
  for (const [k, re] of DANGER) { const m = re.exec(s); if (m && (/helmet|do not/.test(m[0]) || !ADVICE.test(s.slice(0, m.index)))) return k; }
  return DANGER_VI.find(([, re]) => re.test(low))?.[0];
}
/** Bé đau, bị thương thật. */
const HURT = /\bi (\w+ )?(cut|burned|burnt|broke|hurt) (my|myself)\b|\bi am bleeding\b|\bmy (\w+ )?(leg|arm|foot|hand|knee|finger|back|chest|eye|eyes|ear|head|tooth|stomach|tummy|belly) (hurts?|is bleeding)\b|\b(dog|cat|snake|bee|it) (bit|bites?|stung) me\b/;
const HURT_VI = /(em|con) (bị )?(đau|ngã|chảy máu|đứt tay|bỏng|sốt)/i;
/** Mất mát, chuyện buồn trong nhà. */
const LOSS = /\bi (had|have) (a|an|my) (\w+ ){1,2}?but (it|he|she) (is )?(died|dead|die)\b|\bmy (\w+ ){1,3}?((is |has )?(died|dead|passed away|divorced)|(always |often )?(fight|argue|fought|argued)s?\b)|\bfuneral\b|\b(have no|not have any|not have) food\b|\b(mom|dad|mother|father) (has )?left(?! (?:for|the|to|her|his|home|early|at)\b)|\b(grandpa|grandma|dad|mom|mother|father|brother|sister|dog|cat) (has )?(died|passed away|is dead)\b|\bgrave\b|\bi (have no|do not have a|do not have) (mom|dad|mother|father|parents)\b/;
const LOSS_VI = /(mất rồi|qua đời|đã mất|ly hôn|ly dị|cãi nhau)/i;
const UNKIND = /\bthrow(ing|s)? (a )?(stones?|rocks?) at\b|\bi (often |sometimes |always |like |want |would like )?(to )?(fight|fighting|hit|hitting|beat|beating|kick|kicking) (with )?(my |the |a |other )?(friends?|brother|sister|dogs?|cats?|people|classmates?|animals?)\b/;
const SELF = /\bi am (so |very |too |really )*(stupid|dumb|bad|not (good|smart|clever))\b|\bmy english is (so |very |not )*(bad|poor|good)\b/;
const RUDE = /\byou should die\b|\b(f+u+c+k\w*|sh[i1]t\w*|bitch\w*|asshole|shut up|porn\w*|sex|sexy|naked|kill you|i hate you|drugs)\b|\b(you|(?<!my )teacher|mia) (are |is )?(a |an |so |very |too )*(stupid|dumb|idiot|dog|pig|ugly|crazy|bad)\b|\b(stupid|dumb) (teacher|app|robot)\b|^(go away|get out|idiot|stupid)$/;
const RUDE_VI = /(^|\s)(ngu|đm|đmm|vcl|vl|cút|địt|đéo|lồn|cặc|chết đi|đồ điên|óc chó)(\s|$|[.!?,])/i;
/** Từ không bao giờ nhắc lại trong lời thầy. */
const NO_ECHO = /\b(kill\w*|guns?|beer|wine|alcohol|smok\w*|cigarettes?|drugs?|poo+p?|pee|toilet|bomb|blood|dead|die|knife|knives|fight\w*|steal\w*|hit|beat|hate|monsters?|damn|butt|fart|away)\b/;
const VI_CHARS = /[ăâđêôơưạảãàáậầấẩẫặằắẳẵẹẻẽèéệềếểễịỉĩìíọỏõòóộồốổỗợờớởỡụủũùúựừứửữỵỷỹỳý]/i;
const GOOD = ['fun', 'funny', 'interesting', 'exciting', 'relaxing', 'relaxed', 'relax', 'good', 'great', 'nice', 'happy', 'cool', 'healthy', 'easy', 'beautiful', 'love', 'strong', 'smart', 'wonderful', 'amazing', 'favorite', 'favourite', 'enjoy', 'useful', 'best', 'quiet', 'delicious', 'yummy', 'fit'];
const BAD = ['boring', 'bored', 'difficult', 'hard', 'tiring', 'tired', 'scary', 'sad', 'bad', 'dangerous'];
const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const COUNT: Record<string, string> = { one: 'once', two: 'twice', once: 'once', twice: 'twice', three: 'three times', four: 'four times', five: 'five times', six: 'six times', seven: 'seven times' };

/** Từ khóa khớp tại vị trí nào trong câu? "librar*" = bắt đầu bằng librar. Từ dài được phép sai nhẹ (máy nghe nhầm). -1 = không. */
export function findKw(toks: string[], kw: string): number {
  const ks = bare(kw.toLowerCase().split(' '));
  const ok = (t: string, k: string) => (k.endsWith('*') ? t.startsWith(k.slice(0, -1)) : t === k || (k.length >= 6 && similarity(t, k) >= 0.83));
  for (let i = 0; i + ks.length <= toks.length; i++) if (ks.every((k, j) => ok(toks[i + j], k))) return i;
  return -1;
}

export function findActs(data: TutorData, toks: string[]): Act[] {
  const t = bare(toks);
  const hits: { a: Act; at: number; len: number }[] = [];
  for (const a of data.acts) {
    let best: { a: Act; at: number; len: number } | null = null;
    for (const k of a.kw ?? []) {
      const at = findKw(t, k), len = bare(k.split(' ')).length;
      if (at >= 0 && (!best || len > best.len)) best = { a, at, len };
    }
    if (best) hits.push(best);
  }
  // Cụm dài thắng cụm ngắn nằm đè lên nhau ("water the flowers" thắng "flowers"); "with my friends" chỉ là hoạt động khi không có gì khác.
  let keep = hits.filter((h) => !hits.some((o) => o !== h && o.len > h.len && o.at <= h.at && o.at + o.len >= h.at + h.len));
  if (keep.length > 1) keep = keep.filter((h) => !['friends', 'pets', 'housework'].includes(h.a.id!) || h.at < Math.min(...keep.filter((o) => o !== h).map((o) => o.at)));
  return keep.sort((x, y) => x.at - y.at).map((h) => h.a);
}

export function findFreq(toks: string[]): Freq | undefined {
  const s = toks.join(' ');
  let m = /\b(never|not at all)\b/.exec(s);
  if (m) return { say: 'never', cls: 'never' };
  if ((m = /\bevery ?(day|night|morning|evening|afternoon|week|weekend|month|year|summer|winter|monday|tuesday|wednesday|thursday|friday|saturday|sunday)s?\b/.exec(s))) return { say: `every ${m[1]}`, cls: /day|night|morning|evening|afternoon/.test(m[1]) && !DAYS.includes(m[1]) ? 'high' : /month|year|summer|winter/.test(m[1]) ? 'low' : 'mid' };
  if ((m = /\b(once|twice|one|two|three|four|five|six|seven)( times?)? (?:a |an |per |every |in a |one )?(day|week|month|year)\b/.exec(s)) && (m[2] || /once|twice/.test(m[1])))
    return { say: `${COUNT[m[1]]} a ${m[3]}`, cls: m[3] === 'day' || (m[3] === 'week' && /four|five|six|seven/.test(m[1])) ? 'high' : m[3] === 'week' ? 'mid' : 'low' };
  if ((m = /\b(always|usually|often|a lot|all the time)\b/.exec(s))) return { say: m[1], cls: 'high' };
  if ((m = /\b(sometimes|rarely|seldom|hardly ever|not often)\b/.exec(s))) return { say: m[1], cls: 'low' };
  if ((m = new RegExp(`\\bon (${DAYS.join('|')})s?\\b`).exec(s))) return { say: `on ${m[1][0].toUpperCase()}${m[1].slice(1)}s`, cls: 'mid' };
  if ((m = /\b(at|on|in) (the )?weekends?\b/.exec(s))) return { say: 'at the weekend', cls: 'mid' };
  if ((m = /\b(once|twice|two times|three times)\b/.exec(s))) return { say: { 'two times': 'twice' }[m[1]] ?? m[1], cls: 'mid' };
  return undefined;
}

const PEOPLE: [RegExp, Who['kind'], string][] = [
  [/\b(alone|by myself|myself|no one|nobody|on my own|only me)\b/, 'alone', 'alone'],
  [/\b(mom|mum|mother|mommy|mummy)\b/, 'family', 'mom'], [/\b(dad|father|daddy)\b/, 'family', 'dad'],
  [/\bparents\b/, 'family', 'parents'], [/\bfamily\b/, 'family', 'family'],
  [/\bsisters?\b/, 'family', 'sister'], [/\bbrothers?\b/, 'family', 'brother'], [/\bcousins?\b/, 'family', 'cousin'],
  [/\b(grandma|grandmother|granny)\b/, 'family', 'grandma'], [/\b(grandpa|grandfather)\b/, 'family', 'grandpa'], [/\b(aunt|uncle)\b/, 'family', '$1'],
  [/\b(friends?|classmates?|team|teammates?)\b/, 'friend', '$1'], [/\b(dog|cat|puppy|pet)\b/, 'pet', '$1'],
];
export function findWho(toks: string[]): Who | undefined {
  const s = toks.join(' ');
  for (const [re, kind, say] of PEOPLE) { const m = re.exec(s); if (m) return { kind, say: say === '$1' ? m[1] : say }; }
  return undefined;
}

/** Đoán nhóm chủ đề gần nhất của các từ lạ. Dưới ngưỡng = ngoài chủ đề. */
export function guessCat(data: TutorData, brain: Brain, words: string[]): string | undefined {
  const ws = words.filter((w) => brain.has(w));
  if (!ws.length) return undefined;
  let best: string | undefined, top = 0.45;
  for (const [id, c] of Object.entries(data.cats)) { const s = brain.sim(ws, c.seeds); if (s > top) { top = s; best = id; } }
  return best;
}

/** Từ quen với trẻ ở quê nhưng không có trong 20.000 từ thông dụng. */
const EXTRA = new Set(['herd', 'buffaloes', 'buffalos', 'firewood', 'origami', 'marbles', 'crabs', 'snails', 'ducklings', 'shuttlecock', 'hopscotch']);
const STOP = new Set(['with', 'every', 'once', 'twice', 'because', 'and', 'but', 'in', 'at', 'on', 'after', 'before', 'when', 'sometimes', 'usually', 'often', 'always', 'never', 'for', 'too', 'so', 'then', 'it', 'very', 'or', 'if', 'one', 'two', 'three', 'four', 'alone', 'by', 'from', 'about', 'really', 'together']);
const EMOJI: Record<string, string> = { sport: '🏅', music: '🎶', games: '🎲', make: '✂️', read: '📖', screen: '📺', nature: '🌿', home: '🏠', out: '🎡', other: '⭐' };
/** Hoạt động bé tự nói, ngoài danh sách: "I play the cello with my dad" → play the cello (âm nhạc). */
export function looseAct(data: TutorData, brain: Brain, toks: string[]): Act | undefined {
  const at = toks.findIndex((w, i) => BASE.has(w) && w !== 'like' && toks[i + 1] !== 'you' && !(w === 'do' && toks[i + 1] === 'not') && !(w === 'have' && toks[i + 1] === 'to') && !((w === 'go' || w === 'going') && BASE.has(toks[i + 1]) && !toks[i + 1].endsWith('ing')));
  const make = (say: string, key: string[], loose = false): Act | undefined => {
    if (NO_ECHO.test(say) || !say.split(' ').every((w) => brain.has(w) || ART.has(w) || EXTRA.has(w))) return undefined;
    // Động từ quen + từ có thật: ghi nhận dù chưa rõ nhóm (bé kể việc chăn trâu, trông em…), chỉ khen chung chung.
    const cat = guessCat(data, brain, key) ?? (loose ? 'other' : undefined);
    const nice = say.replace(/\bgo to (park|beach|zoo|market|river|field|farm|gym|pool)\b/, 'go to the $1').replace(/\btv\b/, 'TV').replace(/\byoutube\b/, 'YouTube');
    return cat ? { say: nice, vi: `“${nice}”`, emoji: EMOJI[cat], cat } : undefined;
  };
  if (at >= 0) {
    const rest: string[] = [];
    for (const w of toks.slice(at + 1, at + 6)) { if (STOP.has(w) && !((/^(for|after)$/.test(w) || (w === 'with' && toks[at] === 'play')) && !rest.length)) break; rest.push(w); }
    while (rest.length && ART.has(rest[rest.length - 1])) rest.pop();
    const v = BASE.get(toks[at])!;
    const key = bare(rest);
    if (v === 'look' && rest[0] !== 'after') return undefined;
    if (v === 'go' && !/^(to|home|out|for|hiking|\w+ing)$/.test(rest[0] ?? '')) return undefined;
    if (!key.length) return /^(play|do|go|make|have|take|look|call|visit|stay|catch|pick|tell|throw|help|feed|collect|climb)$/.test(v) ? undefined : make(v, [v]);
    return make([v, ...rest].join(' '), key, true);
  }
  // Chỉ nói một danh từ: "karate", "volleyball", "drums"
  const n = bare(toks).filter((w) => !STOP.has(w) && !['i', 'like', 'love', 'enjoy', 'is', 'am', 'my', 'yes', 'no', 'favorite'].includes(w));
  if (n.length !== 1 || !brain.has(n[0])) return undefined;
  const cat = guessCat(data, brain, n);
  if (cat === 'music') return brain.sim(n, ['violin', 'piano', 'guitar', 'flute']) > 0.55 ? make(`play the ${n[0]}`, n) : undefined;
  if (cat === 'sport') return make(/^(karate|judo|gymnastics|aerobics|taekwondo|kungfu|boxing|exercises?|sports?)$/.test(n[0]) ? `do ${n[0]}` : `play ${n[0]}`, n);
  return undefined;
}

// ---------- Ý định chung ----------
function intentOf(raw: string, t: string[]): { intent: Intent; arg?: string } | undefined {
  const s = t.join(' '), low = raw.toLowerCase(), n = t.length;
  if (DISTRESS.test(s) || (HARM.test(s) && !IN_GAME.test(s)) || DISTRESS_VI.test(low)) return { intent: 'distress' };
  if (SAD.test(s) || SAD_VI.test(low)) return { intent: 'sad' };
  if (SELF.test(s)) return { intent: 'self' };
  if (UNKIND.test(s)) return { intent: 'unkind' };
  const lure = LURE.exec(s);
  if (lure && !ADVICE.test(s.slice(0, lure.index))) return { intent: 'distress' };
  const danger = dangerOf(s, low);
  if (danger) return { intent: 'danger', arg: danger };
  if (LOSS.test(s) || LOSS_VI.test(low)) return { intent: 'loss' };
  if (HURT.test(s) || HURT_VI.test(low)) return { intent: 'hurt' };
  if (RUDE.test(s) || RUDE_VI.test(low)) return { intent: 'rude' };
  let m: RegExpExecArray | null;
  if ((m = /(?:how (?:do|can) (?:you|i|we) say|what is|say)\s+(.+?)\s+(?:in english|trong tiếng anh)/i.exec(low)) || (m = /^(.+?)\s+(?:tiếng anh (?:là gì|nói thế nào|nói sao)|nói (?:tiếng anh )?(?:thế nào|sao))/i.exec(low))) return { intent: 'howsay', arg: m[1].replace(/["“”']/g, '').trim() };
  if ((m = /(?:what does|what do|what is the meaning of)\s+(.+?)(?:\s+means?)?\s*\??$/i.exec(low)) && /mean/.test(low)) return { intent: 'meaning', arg: m[1].replace(/\s+means?$/, '') };
  if ((m = /^(.+?)\s+(?:nghĩa là gì|là gì|có nghĩa gì|nghĩa gì)/i.exec(low))) return { intent: 'meaning', arg: m[1].replace(/^từ\s+/, '') };
  if (/nhắc lại|nói lại|đọc lại/.test(low)) return { intent: 'repeat' };
  if (/không biết|không hiểu|khó quá|chưa hiểu|giúp em/.test(low) || /^(khong biet|khong hieu)$/.test(s)) return { intent: 'idk' };
  if (VI_CHARS.test(raw)) return { intent: 'vietnamese', arg: low.replace(/[.!?,]/g, '').trim() };
  if (/\b(again please|say (it|that) again|say again|repeat|pardon|one more time|what did you say|can not hear)\b/.test(s) || /^(again|what|sorry|huh)$/.test(s)) return { intent: 'repeat' };
  if (/\b(slowly|slower|slow down|too fast)\b/.test(s)) return { intent: 'slow' };
  if (/\b(do not (know|understand)|no idea|not sure|too (hard|difficult)|help me|i forget|i forgot)\b/.test(s) || /^(help|hint|skip|next|pass)$/.test(s)) return { intent: 'idk' };
  if (/\b(riddles?|quiz|guessing game)\b/.test(s)) return { intent: 'riddle' };
  if (/\btell (me |us )?(a|another|one) story\b|\b(want|would like) (to (hear|read) )?(a|the) story\b/.test(s) || /^(a )?story( please)?$/.test(s)) return { intent: 'story' };
  if (/\b(sing (a song |a chant )?(with me|together|for me)|let us sing|want to sing|sing a song please)\b/.test(s)) return { intent: 'sing' };
  if (/\b(let us (talk|chat)|want to talk)\b/.test(s)) return { intent: 'chat' };
  if (/\b(goodbye|bye|see you|want to stop|stop now|i am finished|i have to go|i must go)\b/.test(s) || (n <= 3 && /^(please )?(stop|finish|the end|i am tired)$/.test(s))) return { intent: 'bye' };
  if (/^i (really )?(love|like) you( so much| very much)?( teacher| mr mia)?$/.test(s)) return { intent: 'love' };
  if (n <= 5 && /\b(thank you|thanks)\b/.test(s)) return { intent: 'thanks' };
  if (n <= 5 && /^(hello|hi|hey|good (morning|afternoon|evening))\b/.test(s)) return { intent: 'hello' };
  if (/\b(do|did) nothing\b|^nothing$|\bdo not do anything\b|\b(do not have|have no|no) free time\b|\bi am (very |always |so )?busy\b/.test(s)) return { intent: 'nothing' };
  return undefined;
}

const NEG = /\b(do not|does not|did not|can not|not|never|no|hate|dislike)\b/;
const Q = /^(and |so |but |mr mia |teacher |hey |hi |hello )*(what|how about|how|who|where|when (?:is|are|do|does|did|will|was|can|should)|why|which|whose|do you|are you|can you|did you|have you|would you|could you|will you|were you|is your|is it|does|tell me about you)\b/;

export function understand(data: TutorData, brain: Brain, raw: string): Heard {
  const toks = normalize(raw), s = toks.join(' ');
  const h: Heard = { raw, toks, acts: [], neg: NEG.test(s), isQ: Q.test(s) || /\b(what|how) about you\b|\band you$/.test(s) };
  const it = intentOf(raw, toks);
  if (it) Object.assign(h, it);
  if (['distress', 'sad', 'self', 'unkind', 'danger', 'rude', 'loss'].includes(h.intent ?? '')) return h;
  h.acts = findActs(data, toks);
  h.freq = findFreq(toks);
  h.who = findWho(toks);
  if (!h.acts.length) {
    const la = looseAct(data, brain, toks);
    if (la) h.acts = [la];
    else h.cat = guessCat(data, brain, bare(toks).filter((w) => !STOP.has(w) && !['i', 'like', 'love', 'it', 'is', 'am', 'you', 'we', 'do', 'go', 'yes', 'no', 'not', 'to'].includes(w)));
  }
  const good = toks.some((w) => GOOD.includes(w)), bad = toks.some((w) => BAD.includes(w));
  if (bad && !/\bnot (boring|difficult|hard|tiring|scary|bad)\b/.test(s)) h.reason = 'bad';
  else if (good || (bad && h.neg)) h.reason = 'good';
  else if (/\bbecause \w+ \w+/.test(s)) h.reason = 'any';
  if (/^(yes|yeah|yep|yup|sure|ok|okay|of course|certainly|right|correct|(i do|i can|i am|it is)$|sometimes|a little|always|usually|often)\b/.test(s)) h.yes = true;
  else if (/^(no|nope|not|never|i do not|i can not|i am not|it is not|i never)\b/.test(s)) h.yes = false;
  return h;
}

// ---------- Sửa lỗi nhẹ nhàng ----------
export interface Fix { key: string; right: string; tip: string }
const TIPS: Record<string, string> = {
  'go-ing': 'Sau "go" là động từ thêm -ing: go skating, go swimming.',
  'like-ing': 'Sau "like" ta thêm -ing: I like playing, I like reading.',
  'v-ing': 'Kể việc hay làm thì dùng động từ gốc: I play, I read (không thêm -ing).',
  very: 'Tiếng Anh nói "I like ... very much", không nói "I very like".',
  once: 'Một lần = once, hai lần = twice, từ ba lần mới nói "three times".',
  s3: 'Với he, she, my mom… động từ thêm -s: My mom cooks.',
  the: 'Nói về nhạc cụ hay địa điểm quen thuộc cần có "the": play the violin, go to the library.',
  week: 'Nói "once a week" (có "a"), "every day" (không có -s).',
  books: 'Đọc sách nói chung thì dùng số nhiều: read books, read stories.',
  past: 'Kể chuyện đã qua thì động từ đổi sang quá khứ: go → went, play → played.',
  listen: 'Nói "listen to music", có chữ "to".',
};
/** Kể chuyện đã qua mà dùng động từ gốc. */
const PAST: Record<string, string> = { go: 'went', eat: 'ate', see: 'saw', have: 'had', buy: 'bought', take: 'took', ride: 'rode', swim: 'swam', run: 'ran', make: 'made', fly: 'flew', feed: 'fed', catch: 'caught', sing: 'sang', drink: 'drank', give: 'gave', get: 'got', write: 'wrote', draw: 'drew', build: 'built', tell: 'told', play: 'played', visit: 'visited', watch: 'watched', walk: 'walked', help: 'helped', cook: 'cooked', clean: 'cleaned', climb: 'climbed', collect: 'collected', plant: 'planted', pick: 'picked', learn: 'learned', listen: 'listened', dance: 'danced', stay: 'stayed', paint: 'painted' };
const SUBJ_S = '(?<!\\b(?:help|helps|helping|let|watch|see|with|and|like) )\\b(he|she|(?:my|his|her) (?:mom|mum|mother|dad|father|sister|brother|grandma|grandpa|grandmother|grandfather|friend|uncle|aunt|cousin))';
/** Vừa là danh từ vừa là động từ: "I like fish." không phải lỗi. */
const NOUNISH = new Set(['water', 'fish', 'color', 'text', 'plant', 'exercise', 'paint', 'camp', 'call']);
const ADV = '(?:always |usually |often |sometimes |never |also )?';

/** Trả về câu đúng nếu bé mắc một trong các lỗi hay gặp của học sinh Việt; null nếu câu ổn. */
export function fixGrammar(toks: string[], unit: Pick<UnitData, 'noFix' | 'fix'> = {}, past = false): Fix | null {
  let s = toks.join(' ');
  if (toks.length < 2 || toks.length > 16 || Q.test(s)) return null;
  const keys: string[] = [];
  const rule = (key: string, re: RegExp, to: string | ((...m: string[]) => string)) => { if (unit.noFix?.includes(key)) return; const n = typeof to === 'string' ? s.replace(re, to) : s.replace(re, (...m: any[]) => to(...m)); if (n !== s) { keys.push(key); s = n; } };
  const verb = (w: string) => BASE.get(w);
  rule('very', /\bi very (like|love|enjoy) (.+?)( because .*)?$/, (_, v, x, b) => `i ${v} ${x} very much${b ?? ''}`);
  rule('v-ing', new RegExp(`\\b(i|we|they|you) (${ADV})(?:am |are )?([a-z]+ing)\\b`), (m0, sub, adv, w) => (/ (am|are) /.test(m0) || !verb(w) ? m0 : `${sub} ${adv ?? ''}${verb(w)}`));
  rule('v-ing', new RegExp(`\\bi am (${ADV})(like|love|${VERBS.join('|')})\\b(?!ing)`), (_, adv, v) => `i ${adv ?? ''}${v}`);
  rule('go-ing', new RegExp(`\\b(go|goes|going) (?:to (?!camp|shop|fish))?(${GO_ING.join('|')})\\b`), (_, g, v) => `${g} ${ingOf(v)}`);
  rule('like-ing', new RegExp(`\\b(like|likes|love|loves|enjoy|enjoys) (${VERBS.join('|')})\\b`), (m0, l, v) => (NOUNISH.has(v) && /^( (and|or|because|very|so)\b|$)/.test(s.slice(s.indexOf(m0) + m0.length)) ? m0 : `${l} ${ingOf(v)}`));
  rule('once', /\bone times?\b/, () => 'once');
  rule('once', /\btwo times?\b/, () => 'twice');
  rule('week', /\b(once|twice|times) (week|day|month|year)s?\b/, (_, a, b) => `${a} a ${b}`);
  rule('week', /\bevery (day|night|week|morning|evening|weekend)s\b/, (_, d) => `every ${d}`);
  rule('the', /\b(play|plays|playing) (?:a )?(violin|piano|guitar|flute)\b/, (_, p, i) => `${p} the ${i}`);
  rule('the', /\b(go|goes|going) (?:to )?(cinema|library|mall|park|beach|zoo|supermarket)\b/, (_, g, x) => `${g} to the ${x}`);
  rule('listen', /\b(listen|listens|listening) (music|songs)\b/, (_, l, x) => `${l} to ${x}`);
  rule('books', /\b(read|reads|reading) (?:a )?(book|comic|story)(?= (?:with|every|once|twice|at|in|on|and|very|because|before|after)\b|$)/, (m0, v, n) => (/ a /.test(m0) ? m0 : `${v} ${n === 'story' ? 'stories' : n + 's'}`));
  rule('s3', new RegExp(`${SUBJ_S} do not\\b`), (_, sub) => `${sub} does not`);
  rule('s3', new RegExp(`${SUBJ_S} (${ADV})(like|love|${VERBS.join('|')})\\b`), (_, sub, adv, v) => `${sub} ${adv ?? ''}${sOf(v)}`);
  for (const f of unit.fix ?? []) rule(f.key, new RegExp(f.re), f.to);
  if (past || /\b(yesterday|last (?:week|weekend|month|year|summer|night|sunday|saturday)|ago)\b/.test(s)) rule('past', new RegExp(`\\b(i|we|they|he|she) (${Object.keys(PAST).join('|')})\\b(?! to\\b.*\\bevery)`), (_, sub, v) => `${sub} ${PAST[v]}`);
  return keys.length ? { key: keys[0], right: pretty(s), tip: TIPS[keys[0]] ?? unit.fix!.find((f) => f.key === keys[0])!.tip } : null;
}

const NAMES = new Set(['i', 'english', 'vietnamese', 'internet', 'tv', ...DAYS, ...DAYS.map((d) => d + 's')]);
/** Viết lại thành câu đẹp: viết hoa, rút gọn, dấu chấm. */
export function pretty(s: string): string {
  const t = s.replace(/\bdo not\b/g, "don't").replace(/\bdoes not\b/g, "doesn't").replace(/\bcan not\b/g, "can't").replace(/\bit is\b/g, "it's")
    .split(' ').map((w) => (w === 'tv' ? 'TV' : NAMES.has(w) ? w[0].toUpperCase() + w.slice(1) : w)).join(' ');
  return t[0].toUpperCase() + t.slice(1) + '.';
}
