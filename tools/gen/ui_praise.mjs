// Sinh content/ui/praise/pack.json (lời khen, lời chào, tên Unit) → workflow "Sinh giọng đọc" đọc bằng Kokoro.
// Chạy: node tools/gen/ui_praise.mjs   (sau khi sửa danh sách ở đây hoặc đổi tên Unit)
import { readFileSync, writeFileSync } from 'node:fs';
const t = readFileSync('app/modules/m10-unit/units.gen.ts', 'utf8');
const data = JSON.parse(t.slice(t.indexOf('= {') + 2, t.lastIndexOf('};') + 1));
const L = [];
const add = (key, text, voice, speed = 0.9) => L.push({ file: `audio/${key}.mp3`, text, voice, speed });
const PRAISE = [['excellent', 'Excellent!'], ['goodjob', 'Good job!'], ['super', 'Super!'], ['welldone', 'Well done!'], ['amazing', 'Amazing!'],
  ['great', 'Great!'], ['fantastic', 'Fantastic!'], ['wonderful', 'Wonderful!'], ['perfect', 'Perfect!'], ['brilliant', 'Brilliant!']];
PRAISE.forEach(([k, x], i) => add(`p-${k}`, x, i % 2 ? 'sam' : 'pu'));
add('p-star', "You're a star!", 'pu'); add('p-try', 'Try again!', 'sam', 0.85);
add('g-morning', 'Good morning!', 'sam'); add('g-afternoon', 'Good afternoon!', 'sam'); add('g-evening', 'Good evening!', 'sam');
add('g-todayis', 'Today is', 'pu'); add('g-learning', 'Today we are learning', 'pu'); add('g-welcome', 'Welcome back! I missed you!', 'sam');
add('g-letsgo', "Let's go!", 'pu'); add('g-big', 'Hooray! You did it!', 'sam');
['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].forEach((d) => add(`d-${d.toLowerCase()}`, d, 'pu'));
for (const [g, us] of Object.entries(data)) for (const u of us) add(`u-${g}-${u.n}`, `Unit ${u.n}. ${u.title}.`, 'sam', 0.85);
writeFileSync('content/ui/praise/pack.json', JSON.stringify({ id: 'ui-praise', strand: 'A', level: 'k', title: 'Greetings and praise', titleVi: 'Lời chào và lời khen', version: '0.1.0',
  sources: ['vk-self-001', 'kokoro-82m'], note: 'Giọng chào, khen, tên Unit cho màn chào đầu buổi và khen khi đúng (bước 2). Sinh bằng tools/gen/ui_praise.mjs.', tts: L }, null, 1) + '\n');
console.log(L.length, 'câu');
