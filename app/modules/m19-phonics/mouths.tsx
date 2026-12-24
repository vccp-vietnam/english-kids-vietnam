/**
 * Khuôn mặt em bé nhìn thẳng, chỉ đổi phần miệng theo âm /p/ /a/ /n/ (từ "pan").
 * Đối chiếu mô tả dạy phát âm chuẩn: /p/ hai môi mím rồi bật, hơi phụt ra; /æ/ há rộng, hạ hàm, môi kéo ngang, lưỡi thấp;
 * /n/ miệng hé, đầu lưỡi chạm lợi sau răng trên, hơi ra mũi.
 */
export type Snd = 'p' | 'a' | 'n' | 't' | 'm' | 's' | 'u';

/** Một câu ngắn cho bé. */
export const MOUTH_TIP: Record<Snd, string> = {
  p: 'Mím môi, rồi bật: p!',
  a: 'Há miệng to: a!',
  n: 'Lưỡi chạm sau răng trên: n!',
  t: 'Đầu lưỡi gõ sau răng trên: t!',
  m: 'Mím môi, ngân: mmm!',
  s: 'Răng khít, thổi hơi: sss!',
  u: 'Miệng mở nhẹ: uh!',
};
/** Cùng câu nhắc bằng tiếng Anh (cờ enUI). */
export const MOUTH_TIP_EN: Record<Snd, string> = {
  p: 'Lips together, then pop: p!',
  a: 'Open wide: a!',
  n: 'Tongue behind your top teeth: n!',
  t: 'Tap behind your top teeth: t!',
  m: 'Lips together, hum: mmm!',
  s: 'Teeth together, blow: sss!',
  u: 'Mouth a little open: uh!',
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
          {/* môi thả lỏng, vừa tách ra thành một khe hẹp dẹt theo chiều ngang (không chu, không tròn); hơi phụt ra phía trước */}
          <path d="M68 150 Q84 138 100 144 Q116 138 132 150 L132 149 Q100 142 68 149 Z" fill={LIP} />
          <path d="M68 154 L132 154 Q100 178 68 154 Z" fill="#d03a6e" />
          <path d="M68 150 Q100 143 132 150 L132 154 Q100 158 68 154 Z" fill={DARK} />
          <g fill="none" stroke="#2a8fd0" stroke-width="3.5" stroke-linecap="round"><path d="M86 184 L80 196" /><path d="M100 186 L100 198" /><path d="M114 184 L120 196" /></g>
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
          <ellipse cx="100" cy="153" rx="35" ry="18" fill={LIP} />
          <ellipse cx="100" cy="153" rx="28" ry="12.5" fill={DARK} />
          <rect x="78" y="142" width="44" height="8" rx="3" fill="#fff" />
          <path d="M82 164 Q86 156 100 152 Q114 156 118 164 Q100 168 82 164 Z" fill="#f08a96" />
          <ellipse cx="100" cy="152.5" rx="11" ry="3.5" fill="#f08a96" stroke="#c9566a" stroke-width="1.5" />
        </g>
      )}
      {sound === 't' && (
        <g>
          {/* đầu lưỡi gõ lên lợi sau răng trên (không chạm răng), rồi hạ nhẹ cho hơi bật ra phía trước */}
          <ellipse cx="100" cy="152" rx="31" ry="13" fill={LIP} />
          <ellipse cx="100" cy="152" rx="25" ry="8.5" fill={DARK} />
          <rect x="82" y="144" width="36" height="6" rx="3" fill="#fff" />
          <ellipse cx="100" cy={open ? 154 : 151.5} rx="10" ry="3.2" fill="#f08a96" stroke="#c9566a" stroke-width="1.5" />
          {open && <g fill="none" stroke="#2a8fd0" stroke-width="3.5" stroke-linecap="round"><path d="M86 170 L80 182" /><path d="M100 172 L100 186" /><path d="M114 170 L120 182" /></g>}
        </g>
      )}
      {sound === 'm' && (
        <g>
          <path d="M68 150 Q84 138 100 144 Q116 138 132 150 L132 151 L68 151 Z" fill={LIP} />
          <path d="M68 151 L132 151 Q100 176 68 151 Z" fill="#d03a6e" />
          <path d="M68 150.5 L132 150.5" stroke="#7a1d44" stroke-width="4" stroke-linecap="round" />
          {open && <g fill="#7a3fb0"><ellipse cx="156" cy="168" rx="7" ry="5" transform="rotate(-20 156 168)" /><path d="M161 166 L161 142 Q172 146 174 156" stroke="#7a3fb0" stroke-width="4" fill="none" stroke-linecap="round" /></g>}
        </g>
      )}
      {sound === 's' && (
        <g>
          <ellipse cx="100" cy="152" rx="36" ry="12" fill={LIP} />
          <rect x="74" y="145" width="52" height="13" rx="6" fill="#fff" />
          <path d="M76 151.5 L124 151.5" stroke="#cfcfcf" stroke-width="2" />
          {open && <g fill="none" stroke="#2a8fd0" stroke-width="3.5" stroke-linecap="round"><path d="M86 170 L80 182" /><path d="M100 172 L100 186" /><path d="M114 170 L120 182" /></g>}
        </g>
      )}
      {sound === 'u' && (
        <g>
          <ellipse cx="100" cy="153" rx="31" ry={open ? 15 : 13} fill={LIP} />
          <ellipse cx="100" cy="154" rx="24" ry={open ? 9.5 : 8} fill={DARK} />
          <rect x="84" y="145" width="32" height="6" rx="3" fill="#fff" />
          <ellipse cx="100" cy={open ? 160 : 158} rx="12" ry="3.8" fill="#e8737f" />
        </g>
      )}
    </svg>
  );
}

export function MouthPic(p: { sound: Snd; open?: boolean; size?: number }) {
  return <div class="sw-mpic"><MouthFace {...p} /></div>;
}
