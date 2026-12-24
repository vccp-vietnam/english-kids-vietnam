import { describe, it, expect } from 'vitest';
import jsQR from 'jsqr';
import { qrMatrix, SHARE_URL, SHARE_SHORT } from '../app/shell/share';

describe('Chia sẻ app: mã QR', () => {
  it('trỏ tới bản chính, link ngắn đúng', () => {
    expect(SHARE_URL).toBe('https://vietkids-english.github.io/english-kids-vietnam/');
    expect(SHARE_SHORT).toBe('vietkids-english.github.io/english-kids-vietnam');
  });

  it('chừa ô linh vật ≤ 20% mà vẫn quét được', () => {
    const { n, hole, drawn } = qrMatrix(SHARE_URL);
    expect((hole * hole) / (n * n)).toBeLessThan(0.2);
    const px = 6, m = 4, S = (n + 2 * m) * px;
    const data = new Uint8ClampedArray(S * S * 4).fill(255);
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (drawn(r, c))
      for (let y = 0; y < px; y++) for (let x = 0; x < px; x++) {
        const i = (((r + m) * px + y) * S + (c + m) * px + x) * 4;
        data[i] = 11; data[i + 1] = 26; data[i + 2] = 74;
      }
    expect(jsQR(data, S, S)?.data).toBe(SHARE_URL);
  });
});
