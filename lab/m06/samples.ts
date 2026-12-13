import type { Activity } from '../../app/modules/m06-games';
/** Mỗi dạng một ví dụ (dùng hình/âm thanh trong gói thử Con vật + emoji). */
export const SAMPLES: Activity[] = [
  { id: 'f1', type: 'flashcard', word: 'cat', vi: 'con mèo', img: 'img/cat.svg', audio: 'audio/cat.mp3' },
  { id: 'c1', type: 'choice', prompt: 'Which one is a dog?', promptVi: 'Con nào là con chó?', audio: 'audio/dog.mp3', choices: [{ img: 'img/cat.svg' }, { img: 'img/dog.svg' }, { img: 'img/fish.svg' }], answer: 1 },
  { id: 'l1', type: 'listen', audio: 'audio/bird.mp3', promptVi: 'Nghe và chọn hình đúng', choices: [{ img: 'img/bird.svg' }, { img: 'img/cat.svg' }], answer: 0 },
  { id: 'm1', type: 'match', prompt: 'Match the animals', promptVi: 'Nối con vật với tên', pairs: [{ left: { img: 'img/cat.svg' }, right: 'cat' }, { left: { img: 'img/dog.svg' }, right: 'dog' }, { left: { img: 'img/fish.svg' }, right: 'fish' }] },
  { id: 'o1', type: 'order', prompt: 'Make a sentence', promptVi: 'Xếp thành câu: Tớ có một con chó.', words: ['I', 'have', 'a', 'dog', '.'] },
  { id: 's1', type: 'sort', prompt: 'Big or small?', promptVi: 'To hay nhỏ?', bins: ['big', 'small'], items: [{ img: '🐘', bin: 0 }, { img: '🐭', bin: 1 }, { img: '🦒', bin: 0 }, { img: '🐜', bin: 1 }] },
  { id: 'sp1', type: 'speak', prompt: 'Say it!', promptVi: 'Con nói theo nhé', say: 'I have a cat.', audio: 'audio/cat.mp3' },
  { id: 'n1', type: 'count', prompt: 'How many fireflies?', promptVi: 'Có bao nhiêu con đom đóm?', thing: '✨', n: 5 },
  { id: 'x1', type: 'number', prompt: '3 + 4 = ?', promptVi: 'Ba cộng bốn bằng mấy?', answer: 7 },
  { id: 'fi1', type: 'fill', prompt: 'Look and fill', promptVi: 'Nhìn hình, điền từ', img: 'img/fish.svg', sentence: 'It is a ___.', choices: ['fish', 'bird', 'cat'], answer: 0 },
];
export const TYPE_VI: Record<string, string> = {
  flashcard: 'Thẻ từ (lật xem nghĩa)', choice: 'Chọn đáp án', listen: 'Nghe chọn hình', match: 'Ghép hình với từ', order: 'Xếp từ thành câu',
  sort: 'Phân loại (kéo thả hoặc chạm)', speak: 'Nói theo', count: 'Đếm', number: 'Nhập số', fill: 'Điền vào chỗ trống',
};
