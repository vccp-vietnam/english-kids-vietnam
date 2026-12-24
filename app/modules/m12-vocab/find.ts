/** Trò "Tìm hình" cho Sổ từ: xếp các từ con đã học lên kệ, dùng giọng "Find the …!" có sẵn của Unit. */
import { toUS } from '../m04-packs/spelling';
import { isOn } from '../../core/flags';
import { listPacks, readJson, fileUrl } from '../m04-packs';
import { shuffle, type Activity, type Find } from '../m06-games';
import { wordId, type Card } from './vocab';

/** Chỗ đặt trên kệ, khớp cảnh 'room' (khung 360×430). */
const SLOTS = [[60, 82], [180, 82], [300, 82], [60, 192], [180, 192], [300, 192], [60, 310], [180, 310], [300, 310], [180, 390]];
const ROUNDS = 5;
/** Từ dễ nhầm với nhau ("hat"/"cap"…): mỗi nhóm chỉ một vật trên kệ. "toy" bỏ hẳn vì món nào cũng đúng. */
const ALIKE = ['computer,laptop,tablet,tv', 'hat,cap,straw hat', 'ball,basketball,volleyball,football,tennis', 'flower,rose,sunflower,tulip', 'tree,palm tree,plant', 'bag,school bag,handbag,purse', 'cake,cupcake,pancake', 'boat,ship,canoe', 'motorbike,scooter', 'chicken,hen,rooster', 'rabbit,hare', 'jacket,coat', 'shoes,boots', 'gloves,mittens', 'glasses,sunglasses', 'noodles,rice,soup,bowl,oatmeal', 'bus,school bus', 'car,police car,taxi', 'milk,milkshake', 'clock,alarm clock', 'book,notebook'].map((g) => g.split(',').map(wordId));

/** Chọn tối đa 10 vật khác hình, khác từ; từ con còn yếu được lấy trước. Chưa đủ 6 vật thì trả null. */
export function makeFind(cards: Pick<Card, 'wordId' | 'box' | 'img'>[], items: Find['items'], rnd = Math.random): Find | null {
  const box = new Map(cards.map((c) => [toUS(c.wordId), c.box]));
  const learned = new Set(cards.map((c) => `${toUS(c.wordId)} ${c.img}`)); // ưu tiên đúng hình con đã học
  const rank = (it: Find['items'][number]) => (box.get(toUS(wordId(it.word))) ?? 99) + (learned.has(`${toUS(wordId(it.word))} ${it.img}`) ? 0 : 0.5);
  const words = new Set<string>(), imgs = new Set<string>();
  const picked: Find['items'] = [];
  for (const it of shuffle(items, rnd).sort((a, b) => rank(a) - rank(b))) {
    const w = toUS(wordId(it.word));
    const key = ALIKE.find((g) => g.includes(w))?.[0] ?? w;
    if (picked.length === SLOTS.length || !box.has(w) || w === 'toy' || words.has(key) || imgs.has(it.img)) continue;
    words.add(key); imgs.add(it.img); picked.push(it);
  }
  if (picked.length <= ROUNDS) return null;
  return { id: 'find-words', type: 'find', scene: 'room', rounds: ROUNDS, items: shuffle(picked, rnd).map((it, i) => ({ ...it, x: SLOTS[i][0], y: SLOTS[i][1], size: 62 })) };
}

/** Lấy vật "Tìm hình" từ các Unit đã cho từ vào sổ, rồi ghép thành một lượt chơi. */
export async function findFromCards(cards: Card[]): Promise<Find | null> {
  if (!isOn('step8')) return null;
  const used = new Set(cards.map((c) => c.pack));
  const items: Find['items'] = [];
  for (const pack of (await listPacks()).filter((p) => used.has(p.id) && /^g[1-5]-/.test(p.id))) {
    const lesson = await readJson<{ steps?: { activities?: Activity[] }[] }>(pack, 'lesson.json').catch(() => null);
    const url = (m?: string) => (m ? fileUrl(pack, m) : m);
    for (const a of (lesson?.steps ?? []).flatMap((s) => s.activities ?? []))
      if (a.type === 'find') items.push(...a.items.map((it) => ({ ...it, audio: url(it.audio), ask: { ...it.ask, audio: url(it.ask.audio) } })));
  }
  return makeFind(cards, items);
}
