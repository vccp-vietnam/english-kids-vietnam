/**
 * Khuôn mặt em bé nhìn thẳng, chỉ đổi phần miệng theo âm /p/ /a/ /n/ (từ "pan").
 * Đối chiếu mô tả dạy phát âm chuẩn: /p/ hai môi mím rồi bật, hơi phụt ra; /æ/ há rộng, hạ hàm, môi kéo ngang, lưỡi thấp;
 * /n/ miệng hé, đầu lưỡi chạm lợi sau răng trên, hơi ra mũi.
 */
export type Snd = 'p' | 'a' | 'n';

/** Một câu ngắn cho bé. */
export const MOUTH_TIP: Record<Snd, string> = {
  p: 'Mím môi, rồi bật: p!',
  a: 'Há miệng to: a!',
  n: 'Lưỡi chạm sau răng trên: n!',
};

const LIP = '#e0457b';
const DARK = '#5a1630';

export function MouthFace(p: { sound: Snd; open?: boolean; size?: number }) {
  const { sound, open } = p;
  return (
    <svg viewBox="0 0 200 200" width={p.size ?? 220} role="img" aria-label={`khuôn mặt bé khi đọc ${sound}`}>
      <path d="M14 96 Q8 20 100 12 Q192 20 186 96 Q170 52 100 50 Q30 52 14 96 Z" fill="#6b3f26" />
      <circle cx="12" cy="108" r="14" fill="#ffd9b8" stroke="#f0b88e" stroke-width="3" />
      <circle cx="188" cy="108" r="14" fill="#ffd9b8" stroke="#f0b88e" stroke-width="3" />
      <circle cx="100" cy="106" r="88" fill="#ffd9b8" stroke="#f0b88e" stroke-width="3" />
      <path d="M16 96 Q8 20 100 12 Q192 20 184 96 Q170 56 100 54 Q30 56 16 96 Z" fill="#6b3f26" />
      <ellipse cx="68" cy="94" rx="10" ry="12" fill="#3b2314" /><circle cx="72" cy="89" r="3.5" fill="#fff" />
      <ellipse cx="132" cy="94" rx="10" ry="12" fill="#3b2314" /><circle cx="136" cy="89" r="3.5" fill="#fff" />
      <circle cx="44" cy="124" r="13" fill="#ffb4a0" opacity=".6" />
      <circle cx="156" cy="124" r="13" fill="#ffb4a0" opacity=".6" />
      <ellipse cx="100" cy="114" rx="7" ry="5" fill="#f0a888" />
      {sound === 'p' && !open && (
        <g>
          <path d="M68 150 Q84 138 100 144 Q116 138 132 150 L132 151 L68 151 Z" fill={LIP} />
          <path d="M68 151 L132 151 Q100 176 68 151 Z" fill="#d03a6e" />
          <path d="M68 150.5 L132 150.5" stroke="#7a1d44" stroke-width="4" stroke-linecap="round" />
        </g>
      )}
      {sound === 'p' && open && (
        <g>
          <ellipse cx="100" cy="152" rx="23" ry="17" fill={LIP} />
          <ellipse cx="100" cy="152" rx="13" ry="9" fill={DARK} />
          <g fill="#bfe3f7" stroke="#8ec9ea" stroke-width="2"><circle cx="146" cy="168" r="7" /><circle cx="164" cy="178" r="9" /><circle cx="184" cy="170" r="6" /></g>
        </g>
      )}
      {sound === 'a' && (
        <g>
          <ellipse cx="100" cy="154" rx="36" ry="28" fill={LIP} />
          <ellipse cx="100" cy="156" rx="29" ry="21" fill={DARK} />
          <rect x="78" y="138" width="44" height="9" rx="4" fill="#fff" />
          <ellipse cx="100" cy="171" rx="18" ry="7" fill="#e8737f" />
          <path d="M60 154 L46 154 M52 148 L46 154 L52 160 M140 154 L154 154 M148 148 L154 154 L148 160" stroke="#b5651d" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none" />
        </g>
      )}
      {sound === 'n' && (
        <g>
          <ellipse cx="100" cy="152" rx="31" ry="14" fill={LIP} />
          <ellipse cx="100" cy="152" rx="25" ry="9" fill={DARK} />
          <rect x="80" y="144" width="40" height="7" rx="3" fill="#fff" />
          <ellipse cx="100" cy="153" rx="11" ry="4.5" fill="#f08a96" />
          <g fill="#bfe3f7" stroke="#2a8fd0" stroke-width="2.5"><circle cx="90" cy="122" r="3.5" /><circle cx="82" cy="128" r="4.5" /><circle cx="110" cy="122" r="3.5" /><circle cx="118" cy="128" r="4.5" /></g>
        </g>
      )}
    </svg>
  );
}

export function MouthPic(p: { sound: Snd; open?: boolean; size?: number }) {
  return <div class="sw-mpic"><MouthFace {...p} /></div>;
}
