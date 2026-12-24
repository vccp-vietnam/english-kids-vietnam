import { samePolarity, shortWordsHeard } from '../app/modules/m03-speech/match';
import { describe, expect, it } from 'vitest';
import { normalize, scoreOne, bestMatch } from '../app/modules/m03-speech/match';

describe('Chuẩn hóa câu', () => {
  it('chữ thường, bỏ dấu câu, mở rút gọn, đổi số và dấu toán thành chữ', () => {
    expect(normalize("It's a CAT!")).toEqual(['it', 'is', 'a', 'cat']);
    expect(normalize('3 + 5 = 8')).toEqual(['three', 'plus', 'five', 'is', 'eight']);
    expect(normalize('I have 25 apples')).toEqual(['i', 'have', 'twenty', 'five', 'apples']);
    expect(normalize("It's 7 o'clock")).toEqual(['it', 'is', 'seven', 'oclock']);
  });
});

describe('Chấm câu nói', () => {
  it('nói đúng hoàn toàn', () => {
    const r = scoreOne('I have a dog', 'I have a dog.', 'normal');
    expect(r.score).toBe(1);
    expect(r.ok).toBe(true);
  });
  it('máy nghe số thay cho chữ vẫn đúng', () => {
    expect(scoreOne('three plus five is eight', '3 + 5 = 8', 'normal').ok).toBe(true);
    expect(scoreOne('3 + 5 = 8', 'Three plus five is eight.', 'normal').ok).toBe(true);
  });
  it('thiếu một từ: mức dễ đạt, mức thường không đạt; đánh dấu đúng từ thiếu', () => {
    const e = 'I have a pet dog';
    const easy = scoreOne('I have pet dog', e, 'easy');
    const normal = scoreOne('I have pet', e, 'normal');
    expect(easy.ok).toBe(true);
    expect(normal.ok).toBe(false);
    expect(easy.words.find((w) => w.word === 'a')?.ok).toBe(false);
  });
  it('phát âm gần đúng (máy nghe "cats" thay "cat") vẫn tính ở mức dễ', () => {
    expect(scoreOne('cats', 'cat', 'easy').ok).toBe(true);
  });
  it('nói từ khác hẳn thì sai', () => {
    expect(scoreOne('dog', 'cat', 'easy').ok).toBe(false);
    expect(scoreOne('', 'cat', 'easy').score).toBe(0);
  });
  it('sai thứ tự từ bị trừ điểm', () => {
    expect(scoreOne('dog a have I', 'I have a dog', 'normal').ok).toBe(false);
  });
  it('chọn phương án tốt nhất trong nhiều phương án máy nghe và nhiều đáp án đúng', () => {
    const r = bestMatch(['I half a dock', 'I have a dog'], ['I have a dog.', "I've got a dog."], 'normal');
    expect(r.ok).toBe(true);
    expect(r.heard).toBe('I have a dog');
  });
});

describe('chấm nói công bằng', () => {
  it('thừa hoặc thiếu phủ định là khác ý', () => {
    expect(samePolarity("I can't swim", ['I can swim'])).toBe(false);
    expect(samePolarity('I can swim', ["I can't swim"])).toBe(false);
    expect(samePolarity('I cannot swim', ["I can't swim"])).toBe(true);
    expect(samePolarity('no I can not', ["No, I can't."])).toBe(true);
  });
  it('từ ngắn phải nghe đúng ở ít nhất một phương án', () => {
    expect(shortWordsHeard(['bat'], ['cat'])).toBe(false);
    expect(shortWordsHeard(['bat', 'cat'], ['cat'])).toBe(true);
    expect(shortWordsHeard(['he is a teacher'], ['She is a teacher'])).toBe(false);
  });
});
