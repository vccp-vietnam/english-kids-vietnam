// Sinh content/ui/praise/pack.json (lời khen, lời chào, tên Unit) → workflow "Sinh giọng đọc" đọc bằng Kokoro.
// Chạy: node tools/gen/ui_praise.mjs   (sau khi sửa danh sách ở đây hoặc đổi tên Unit)
import { readFileSync, writeFileSync } from 'node:fs';
const t = readFileSync('app/modules/m10-unit/units.gen.ts', 'utf8');
const data = JSON.parse(t.slice(t.indexOf('= {') + 2, t.lastIndexOf('};') + 1));
const L = [];
// trim: đọc một mạch, cắt lặng đầu/đuôi (xem tools/tts.py); mọi mảnh chào cùng tốc độ 0.88 để nối liền.
const add = (key, text, voice, speed = 0.88) => L.push({ file: `audio/${key}.mp3`, text, voice, speed, trim: true });
const PRAISE = [['excellent', 'Excellent!'], ['goodjob', 'Good job!'], ['super', 'Super!'], ['welldone', 'Well done!'], ['amazing', 'Amazing!'],
  ['great', 'Great!'], ['fantastic', 'Fantastic!'], ['wonderful', 'Wonderful!'], ['perfect', 'Perfect!'], ['brilliant', 'Brilliant!']];
PRAISE.forEach(([k, x], i) => add(`p-${k}`, x, i % 2 ? 'sam' : 'pu'));
add('p-star', "You're a star!", 'pu'); add('p-try', 'Try again!', 'sam');
add('g-morning', 'Good morning!', 'sam'); add('g-afternoon', 'Good afternoon!', 'sam'); add('g-evening', 'Good evening!', 'sam');
add('g-todayis', 'Today is', 'sam'); add('g-learning', 'Today we are learning', 'sam', 0.72); add('g-welcome', 'Welcome back! I missed you!', 'sam');
add('g-letsgo', "Let's go!", 'sam'); add('g-big', 'Hooray! You did it!', 'sam');
['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].forEach((d) => add(`d-${d.toLowerCase()}`, d, 'sam'));
for (const [g, us] of Object.entries(data)) for (const u of us) add(`u-${g}-${u.n}`, `Unit ${u.n}, ${u.title}`, 'sam');
const tk = readFileSync('app/modules/m09-kinder/topics.gen.ts', 'utf8');
const topics = JSON.parse(tk.slice(tk.indexOf('= [') + 2, tk.lastIndexOf('];') + 1));
for (const t of topics) add(`u-k-${t.id}`, t.en, 'sam');
writeFileSync('content/ui/praise/pack.json', JSON.stringify({ id: 'ui-praise', strand: 'A', level: 'k', title: 'Greetings and praise', titleVi: 'Lời chào và lời khen', version: '0.1.0',
  sources: ['vk-self-001', 'kokoro-82m'], note: 'Giọng chào, khen, tên Unit cho màn chào đầu buổi và khen khi đúng (bước 2). Sinh bằng tools/gen/ui_praise.mjs.', tts: L }, null, 1) + '\n');
console.log(L.length, 'câu');
