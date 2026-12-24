import { describe, expect, it } from 'vitest';
import { britishLesson, toUK, toUS } from '../app/modules/m04-packs/spelling';
import { normalize } from '../app/modules/m03-speech/match';

describe('chính tả theo sách', () => {
  it('đổi sang kiểu Anh, giữ chữ hoa, không đụng từ khác', () => {
    expect(toUK('My favorite color is gray. Colorful neighbors!')).toBe('My favourite colour is grey. Colourful neighbours!');
    expect(toUK('Meters and a thermometer')).toBe('Metres and a thermometer');
    expect(toUS('colour centimetres')).toBe('color centimeters');
  });
  it('giữ đường dẫn file và mã', () => {
    expect(britishLesson({ id: 'w-color', word: 'color', audio: 'audio/w-color.mp3', items: ['img/color.webp', 'color'] }))
      .toEqual({ id: 'w-color', word: 'colour', audio: 'audio/w-color.mp3', items: ['img/color.webp', 'colour'] });
  });
  it('máy nghe hai kiểu đều như nhau', () => {
    expect(normalize('favourite colour')).toEqual(normalize('favorite color'));
  });
});
