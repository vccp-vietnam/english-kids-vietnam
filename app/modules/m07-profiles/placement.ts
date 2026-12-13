/** Câu hỏi xếp trình độ: mỗi mức 2 câu (1 tiếng Anh + 1 Toán), dùng emoji nên không cần gói. */
import type { Activity } from '../m06-games';
import type { Grade } from './profiles';

export const PLACEMENT: Record<Grade, Activity[]> = {
  k: [
    { id: 'pk1', type: 'choice', prompt: 'Where is the cat?', promptVi: 'Con mèo đâu?', choices: [{ img: '🐱' }, { img: '🐶' }, { img: '🐟' }], answer: 0 },
    { id: 'pk2', type: 'count', prompt: 'How many apples?', promptVi: 'Có mấy quả táo?', thing: '🍎', n: 3, choices: [2, 3, 4] },
  ],
  g1: [
    { id: 'p11', type: 'choice', prompt: 'Which one is red?', promptVi: 'Cái nào màu đỏ?', choices: [{ img: '🔴' }, { img: '🔵' }, { img: '🟢' }], answer: 0 },
    { id: 'p12', type: 'choice', prompt: '4 + 3 = ?', promptVi: 'Bốn cộng ba bằng mấy?', choices: [{ text: '6' }, { text: '7' }, { text: '8' }], answer: 1 },
  ],
  g2: [
    { id: 'p21', type: 'choice', prompt: 'What is this? 🚲', promptVi: 'Đây là gì?', choices: [{ text: 'a bike' }, { text: 'a kite' }, { text: 'a ball' }], answer: 0 },
    { id: 'p22', type: 'choice', prompt: '35 + 20 = ?', promptVi: '35 cộng 20 bằng mấy?', choices: [{ text: '55' }, { text: '45' }, { text: '57' }], answer: 0 },
  ],
  g3: [
    { id: 'p31', type: 'fill', prompt: 'Fill in the blank', promptVi: 'Điền từ còn thiếu', sentence: 'I ___ a dog.', choices: ['have', 'has', 'am'], answer: 0 },
    { id: 'p32', type: 'choice', prompt: '6 × 4 = ?', promptVi: '6 nhân 4 bằng mấy?', choices: [{ text: '24' }, { text: '10' }, { text: '28' }], answer: 0 },
  ],
  g4: [
    { id: 'p41', type: 'fill', prompt: 'Fill in the blank', promptVi: 'Điền từ còn thiếu', sentence: 'She ___ swimming on Sundays.', choices: ['goes', 'go', 'going'], answer: 0 },
    { id: 'p42', type: 'choice', prompt: 'Which is bigger?', promptVi: 'Phân số nào lớn hơn?', choices: [{ text: '1/2' }, { text: '1/4' }], answer: 0 },
  ],
  g5: [
    { id: 'p51', type: 'fill', prompt: 'Fill in the blank', promptVi: 'Điền từ còn thiếu', sentence: 'Yesterday I ___ to the zoo.', choices: ['went', 'go', 'goes'], answer: 0 },
    { id: 'p52', type: 'choice', prompt: '2.5 + 1.25 = ?', promptVi: '2,5 cộng 1,25 bằng mấy?', choices: [{ text: '3.75' }, { text: '3.30' }, { text: '4.75' }], answer: 0 },
  ],
};
