/**
 * Hình khẩu hình tự vẽ cho âm /p/ /a/ /n/ (từ "pan"): nhìn thẳng (môi) và cắt ngang (lưỡi, hàm, mũi).
 * Đối chiếu mô tả dạy phát âm chuẩn: /p/ hai môi mím rồi bật, vô thanh; /æ/ hàm hạ, môi kéo ngang, lưỡi thấp, hữu thanh;
 * /n/ đầu lưỡi chạm lợi trên, vòm mềm hạ cho hơi ra mũi, hữu thanh.
 */
export type Snd = 'p' | 'a' | 'n';

export const MOUTH_TIP: Record<Snd, string> = {
  p: 'Mím chặt hai môi, rồi bật mở nhẹ cho hơi phụt ra. Cổ họng không rung.',
  a: 'Há miệng rộng, hạ hàm, kéo hai khóe môi sang hai bên, lưỡi nằm thấp. Cổ họng rung.',
  n: 'Miệng hé, đầu lưỡi chạm lợi sau răng trên, hơi thoát ra mũi. Cổ họng rung.',
};

const LIP = '#e0457b';
const LIP2 = '#d03a6e';

/** Nhìn thẳng vào miệng. */
export function MouthFront(p: { sound: Snd; open?: boolean; size?: number }) {
  const { sound, open } = p;
  return (
    <svg viewBox="0 0 220 150" width={p.size ?? 170} role="img" aria-label={`miệng khi đọc ${sound}`}>
      <ellipse cx="110" cy="75" rx="100" ry="68" fill="#ffd9b8" />
      <ellipse cx="38" cy="92" rx="16" ry="11" fill="#ffb4a0" opacity=".55" />
      <ellipse cx="182" cy="92" rx="16" ry="11" fill="#ffb4a0" opacity=".55" />
      {sound === 'p' && !open && (
        <g>
          <path d="M62 78 Q110 54 158 78 L158 79 L62 79 Z" fill={LIP} />
          <path d="M62 79 L158 79 Q110 106 62 79 Z" fill={LIP2} />
          <path d="M62 78.5 L158 78.5" stroke="#7a1d44" stroke-width="3.5" stroke-linecap="round" />
        </g>
      )}
      {sound === 'p' && open && (
        <g>
          <path d="M62 78 Q110 52 158 78 Q110 92 62 78 Z" fill={LIP} />
          <path d="M62 78 Q110 110 158 78 Q110 83 62 78 Z" fill={LIP2} />
          <ellipse cx="110" cy="80" rx="17" ry="6" fill="#5a1630" />
          <g fill="#bfe3f7"><circle cx="150" cy="104" r="6" /><circle cx="170" cy="112" r="8" /><circle cx="192" cy="106" r="5" /></g>
        </g>
      )}
      {sound === 'a' && (
        <g>
          <ellipse cx="110" cy="82" rx="60" ry="33" fill={LIP} />
          <ellipse cx="110" cy="84" rx="50" ry="24" fill="#5a1630" />
          <rect x="76" y="62" width="68" height="9" rx="4" fill="#fff" />
          <path d="M72 100 Q110 84 148 100 Q110 108 72 100 Z" fill="#e8737f" />
          <path d="M40 82 L24 82 M30 76 L24 82 L30 88 M180 82 L196 82 M190 76 L196 82 L190 88" stroke="#b5651d" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none" />
          <path d="M110 122 L110 140 M103 133 L110 140 L117 133" stroke="#b5651d" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none" />
        </g>
      )}
      {sound === 'n' && (
        <g>
          <ellipse cx="110" cy="82" rx="46" ry="19" fill={LIP} />
          <ellipse cx="110" cy="82" rx="36" ry="11" fill="#5a1630" />
          <rect x="84" y="71" width="52" height="9" rx="3" fill="#fff" />
          <ellipse cx="110" cy="82" rx="11" ry="4" fill="#e8737f" />
        </g>
      )}
    </svg>
  );
}

/** Cắt ngang đầu nhìn từ bên (mặt quay sang phải): môi, răng, lợi, lưỡi, vòm mềm, đường lên mũi. */
export function MouthSide(p: { sound: Snd; open?: boolean; size?: number }) {
  const { sound, open } = p;
  const j = sound === 'p' ? (open ? 90 : 78) : sound === 'a' ? 122 : 96; // mép trên răng hàm dưới
  const tongue =
    sound === 'p'
      ? 'M60 150 L60 112 Q78 100 108 100 Q130 100 140 105 Q144 111 136 114 L102 120 L100 150 Z'
      : sound === 'a'
        ? 'M60 150 L60 130 Q74 106 100 108 Q124 110 140 116 Q144 122 138 126 L112 132 L100 150 Z'
        : 'M60 150 L60 112 Q70 84 100 74 Q122 62 134 57 Q144 59 139 68 L130 80 L110 100 L100 150 Z';
  const soft = sound === 'n' ? 'M60 70 Q48 96 56 122' : 'M60 70 Q54 78 56 92'; // vòm mềm: hạ xuống khi /n/ (hơi ra mũi)
  const dj = j - 78; // hàm dưới hạ bao nhiêu so với lúc khép
  const chin = 190 + dj;
  return (
    <svg viewBox="0 0 220 230" width={p.size ?? 170} role="img" aria-label={`cắt ngang đầu khi đọc ${sound}`}>
      {/* đầu nhìn nghiêng, mặt quay sang phải: trán, mũi, cằm, cổ */}
      <path d={`M16 70 Q16 8 96 8 Q160 8 170 56 L174 72 Q202 80 204 92 Q196 100 186 100 L186 106 L186 150 Q190 ${chin - 12} 154 ${chin} L96 ${chin + 6} L64 228 L16 228 Z`} fill="#ffe3cc" stroke="#e8b794" stroke-width="3" stroke-linejoin="round" />
      <ellipse cx="150" cy="36" rx="5" ry="6.5" fill="#fff" stroke="#c9a88f" />
      <circle cx="152" cy="37" r="2.6" fill="#4b2e1a" />
      <g transform="translate(0 30)">
        {sound === 'n' && <path d="M56 40 L160 40 Q176 40 176 46" stroke="#cfe8f7" stroke-width="14" stroke-linecap="round" fill="none" />}
        <rect x="56" y="60" width="100" height={92 + dj} fill="#f9c1c1" />
        <path d={tongue} fill="#e8737f" />
        <path d="M156 62 Q120 52 80 56 Q62 58 60 72" stroke="#b5651d" stroke-width="6" stroke-linecap="round" fill="none" />
        <path d={soft} stroke="#c0713a" stroke-width="8" stroke-linecap="round" fill="none" />
        <rect x="144" y="58" width="11" height="18" rx="4" fill="#fff" stroke="#ddd" />
        <rect x="144" y={j} width="11" height="16" rx="4" fill="#fff" stroke="#ddd" />
        <rect x="154" y="52" width="28" height="24" rx="11" fill={LIP} />
        <rect x="154" y={j - 2} width="28" height="24" rx="11" fill={LIP2} />
        {sound !== 'p' && <path d="M30 128 q5 -9 10 0 t10 0 t10 0" stroke="#7a3fb0" stroke-width="3" fill="none" stroke-linecap="round" />}
        {sound === 'n' && <path d="M62 56 L62 40 L184 40" stroke="#2a8fd0" stroke-width="3.5" stroke-dasharray="6 5" fill="none" stroke-linecap="round" />}
        {sound === 'n' && <path d="M178 34 L186 40 L178 46" stroke="#2a8fd0" stroke-width="3.5" fill="none" stroke-linecap="round" />}
        {sound === 'p' && !open && <g><g fill="#7ec3ea"><circle cx="108" cy="82" r="4.5" /><circle cx="122" cy="80" r="4.5" /><circle cx="136" cy="82" r="4.5" /></g><path d="M96 70 L138 70 M130 64 L138 70 L130 76" stroke="#2a8fd0" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" fill="none" /></g>}
        {sound === 'p' && open && <g><g fill="#bfe3f7"><circle cx="196" cy="86" r="6" /><circle cx="210" cy="96" r="8" /></g><path d="M96 78 L150 78 M142 72 L150 78 L142 84" stroke="#2a8fd0" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" fill="none" /></g>}
      </g>
    </svg>
  );
}

export function MouthPic(p: { sound: Snd; open?: boolean; size?: number }) {
  return (
    <div class="sw-mpic">
      <MouthFront sound={p.sound} open={p.open} size={Math.round((p.size ?? 160) * 0.85)} />
      <MouthSide sound={p.sound} open={p.open} size={Math.round((p.size ?? 160) * 1.25)} />
    </div>
  );
}
