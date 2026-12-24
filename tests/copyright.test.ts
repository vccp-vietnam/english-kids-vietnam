import { describe, it, expect } from 'vitest';
import { COPYRIGHT, DEDICATION, isOriginal, originalUrl } from '../app/shell/copyright';
import { BANNER } from '../tools/brand.mjs';

describe('Bản quyền + kiểm tra địa chỉ gốc', () => {
  it('nhận đúng bản gốc và máy chạy thử', () => {
    expect(isOriginal({ hostname: 'vccp-vietnam.github.io', pathname: '/english-kids-vietnam/' })).toBe(true);
    expect(isOriginal({ hostname: 'Vccp-Vietnam.github.io', pathname: '/english-kids-vietnam/beta/' })).toBe(true);
    expect(isOriginal({ hostname: 'vietkids-english.github.io', pathname: '/english-kids-vietnam/' })).toBe(true);
    expect(isOriginal({ hostname: 'vietkids-english.github.io', pathname: '/english-kids-vietnam/beta/' })).toBe(true);
    expect(isOriginal({ hostname: 'localhost', pathname: '/' })).toBe(true);
    expect(isOriginal({ hostname: '127.0.0.1', pathname: '/english-kids-vietnam/beta/' })).toBe(true);
  });
  it('báo bản sao khi chạy ở địa chỉ lạ', () => {
    expect(isOriginal({ hostname: 'vietkids-pro.com', pathname: '/' })).toBe(false);
    expect(isOriginal({ hostname: 'someone.github.io', pathname: '/english-kids-vietnam/' })).toBe(false);
    expect(isOriginal({ hostname: 'vccp-vietnam.github.io', pathname: '/khac/' })).toBe(false);
    expect(isOriginal({ hostname: 'vietkids-english.github.io', pathname: '/khac/' })).toBe(false);
    expect(isOriginal({ hostname: 'vccp-vietnam.github.io.evil.com', pathname: '/english-kids-vietnam/' })).toBe(false);
  });
  it('link bản gốc theo đúng tên đang chạy', () => {
    expect(originalUrl('Vccp-vietnam.github.io')).toBe('https://vccp-vietnam.github.io/english-kids-vietnam/');
    expect(originalUrl('vietkids-english.github.io')).toBe('https://vietkids-english.github.io/english-kids-vietnam/');
    expect(originalUrl('someone.github.io')).toBe('https://vietkids-english.github.io/english-kids-vietnam/');
  });
  it('dòng hiện trong app không ghi tên riêng', () => {
    expect(`${COPYRIGHT}. ${DEDICATION}`).toBe('© 2026 VietKids English. Mến yêu tặng các cháu học sinh.');
  });
  it('dòng bản quyền đầy đủ tên VietKids English, giữ được sau khi nén', () => {
    expect(BANNER.startsWith('/*!')).toBe(true);
    expect(BANNER).toContain('VietKids English © 2026 Trần Sỹ Phúc');
    expect(BANNER).toContain('Luật Sở hữu trí tuệ Việt Nam');
  });
});
