/** Tranh minh họa trang truyện (M15): cảnh nền vẽ SVG kiểu "Thế giới phát sáng" + nhân vật, đồ vật đặt lên cảnh. */
import type { Scene } from './types';

export interface Sprite { e: string; x: number; y: number; size: number; kind: 'ground' | 'sky' | 'bubble'; fx?: string }

/** Đổi màu hình: %số = xoay màu; k = đen, n = nâu, b = xanh dương, p = hồng. */
const FX: Record<string, string> = {
  k: 'grayscale(1) brightness(.25)', n: 'sepia(1) saturate(1.6) brightness(.6)',
  b: 'sepia(1) saturate(6) hue-rotate(170deg)', p: 'sepia(1) saturate(3) hue-rotate(300deg) brightness(1.1)',
};
const VW = 400, VH = 250, GROUND = 218;

/** Đọc chuỗi hình của trang ("👴 ~💪 🥕+ ^✨") thành vị trí trên cảnh 400×250. */
export function layoutArt(art: string, scene?: Scene): Sprite[] {
  const toks = art.trim().split(/\s+/).filter(Boolean);
  const ground: { e: string; m: number; bub?: { e: string } }[] = [];
  const sky: { e: string; m: number }[] = [];
  const fxOf: Record<string, string> = {};
  for (const t of toks) {
    const mod = t.endsWith('+') ? 1.35 : t.endsWith('-') ? 0.62 : 1;
    let e = t.replace(/^[~^]/, '').replace(/[+-]$/, '');
    // "🎈%200" = đổi màu hình theo góc màu (quả bóng bay đỏ thành xanh dương) để tranh khớp chữ.
    const hm = /%(\d+|[kbnp])$/.exec(e);
    if (hm) { e = e.replace(/%(\d+|[kbnp])$/, ''); fxOf[e] = /^\d+$/.test(hm[1]) ? `hue-rotate(${hm[1]}deg)` : FX[hm[1]]; }
    if (!e) continue;
    if (t.startsWith('^')) sky.push({ e, m: mod });
    else if (t.startsWith('~') && ground.length) ground[ground.length - 1].bub = { e };
    else if (t.startsWith('~')) sky.push({ e, m: mod });
    else ground.push({ e, m: mod });
  }
  const n = ground.length;
  const base = [0, 112, 96, 82, 70, 60, 52, 46][Math.min(n, 7)] ?? 46;
  let sizes = ground.map((g) => base * g.m);
  const gap = 8;
  const total = sizes.reduce((a, s) => a + s * 1.05, 0) + gap * Math.max(0, n - 1);
  const fit = Math.min(1, (VW - 24) / Math.max(1, total));
  sizes = sizes.map((s) => s * fit);
  const out: Sprite[] = [];
  let x = (VW - (sizes.reduce((a, s) => a + s * 1.05, 0) + gap * fit * Math.max(0, n - 1))) / 2;
  ground.forEach((g, i) => {
    const w = sizes[i] * 1.05;
    const cx = x + w / 2;
    const y = GROUND + (i % 2 ? 6 : 0);
    out.push({ e: g.e, x: cx, y, size: sizes[i], kind: 'ground' });
    if (g.bub) out.push({ e: g.bub.e, x: Math.min(VW - 22, cx + sizes[i] * 0.42), y: y - sizes[i] * 0.98, size: 30, kind: 'bubble' });
    x += w + gap * fit;
  });
  const one = scene === 'home' || scene === 'school' || scene === 'kitchen' ? 175 : scene === 'night' || scene === 'palace' || scene === 'forest' ? 220 : 328;
  const skyX = sky.length === 1 ? [one] : sky.map((_, i) => { const r = scene === 'home' ? 230 : one === 220 ? 280 : 340; return 50 + (i * (r - 50)) / Math.max(1, sky.length - 1); });
  sky.forEach((s, i) => out.push({ e: s.e, x: skyX[i], y: 74 + (i % 2) * 14, size: 44 * s.m, kind: 'sky' }));
  for (const o of out) if (fxOf[o.e]) o.fx = fxOf[o.e];
  return out;
}

function Glow({ id, c }: { id: string; c: string }) {
  return (
    <radialGradient id={id}>
      <stop offset="0" stop-color={c} stop-opacity=".9" />
      <stop offset="1" stop-color={c} stop-opacity="0" />
    </radialGradient>
  );
}

const SKY: Record<Scene, [string, string]> = {
  field: ['#0b2a4a', '#1f7a86'], forest: ['#061a33', '#0b4a66'], home: ['#3a1f5a', '#5c2f6e'], river: ['#0b2a4a', '#1f7a86'],
  night: ['#030820', '#0b2a4a'], snow: ['#27477a', '#86b4dc'], sea: ['#0b2a4a', '#2a8aa8'], island: ['#0b2a4a', '#2a8aa8'],
  palace: ['#140a33', '#3a1f6a'], hill: ['#0b2a4a', '#2a8a8a'], sky: ['#1b5a9a', '#8fe9ff'],
  school: ['#1d3f5e', '#2f6a7a'], town: ['#0b2a4a', '#2a6a9a'], bath: ['#0f4a66', '#3a9ab8'], kitchen: ['#4a2a1a', '#7a4a2a'],
  beach: ['#1b5a9a', '#8fe9ff'], zoo: ['#0b3a4a', '#2a8a6a'], space: ['#02030f', '#120a3a'], desert: ['#2a4a8a', '#ffb86b'], cave: ['#0a0614', '#2a1a3a'], farm: ['#0b2a4a', '#3a9a8a'], ocean: ['#0a4a7a', '#031a3a'], ship: ['#0b2a4a', '#2a8aa8'],
};
const DOTS = [[30, 40], [90, 22], [150, 52], [212, 18], [262, 44], [318, 26], [372, 50], [60, 88], [352, 92]];

/** Cảnh nền. Mỗi cảnh vài lớp hình đơn giản, viền phát sáng. */
function Backdrop({ s, uid }: { s: Scene; uid: string }) {
  const [a, b] = SKY[s];
  const g = (n: string) => `${uid}-${n}`;
  const outdoor = !['home', 'palace', 'school', 'bath', 'kitchen', 'space', 'ocean', 'cave'].includes(s);
  const dark = s === 'night' || s === 'forest' || s === 'palace';
  return (
    <g>
      <defs>
        <linearGradient id={g('sky')} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color={a} /><stop offset="1" stop-color={b} /></linearGradient>
        <linearGradient id={g('water')} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2bb5e0" /><stop offset="1" stop-color="#0b3f73" /></linearGradient>
        <Glow id={g('sun')} c="#ffd66b" />
        <Glow id={g('glow')} c="#7df9ff" />
        <Glow id={g('lamp')} c="#ffb86b" />
      </defs>
      <rect width={VW} height={VH} fill={`url(#${g('sky')})`} />
      {/* Sao / đom đóm */}
      {(dark || s === 'field' || s === 'hill' || s === 'river') && DOTS.map(([x, y], i) => <circle cx={x} cy={y} r={i % 3 ? 1.6 : 2.4} fill={i % 2 ? '#eaf6ff' : '#b6ff6b'} opacity={dark ? 0.9 : 0.55} />)}
      {/* Mặt trăng ban đêm / quầng sáng */}
      {(s === 'night' || s === 'palace' || s === 'forest') && (
        <g><circle cx="335" cy="48" r="46" fill={`url(#${g('sun')})`} opacity=".45" /><circle cx="335" cy="48" r="20" fill="#fff4c2" /><circle cx="344" cy="42" r="17" fill={a} /></g>
      )}
      {(s === 'field' || s === 'hill' || s === 'river' || s === 'sea' || s === 'island' || s === 'sky' || s === 'beach' || s === 'zoo' || s === 'town') && <circle cx="60" cy="56" r="60" fill={`url(#${g('glow')})`} opacity=".35" />}

      {s === 'home' && (
        <g>
          <rect x="250" y="34" width="96" height="84" rx="14" fill="#0b2a4a" stroke="#ffd66b" stroke-width="5" />
          <circle cx="314" cy="66" r="12" fill="#fff4c2" />
          <path d="M298 34v84M250 76h96" stroke="#ffd66b" stroke-width="4" />
          <circle cx="90" cy="70" r="70" fill={`url(#${g('lamp')})`} opacity=".55" />
          <path d="M80 40h22l8 22H72z" fill="#ffd66b" /><rect x="88" y="62" width="6" height="40" fill="#ffd66b" opacity=".7" />
          <rect y="176" width={VW} height="74" fill="#5a3424" /><rect y="176" width={VW} height="6" fill="#ff9e6b" opacity=".6" />
          <path d="M0 200h400M0 226h400" stroke="#3e2218" stroke-width="2" />
        </g>
      )}
      {s === 'palace' && (
        <g>
          <path d="M40 176V96l22-26 22 26v24h40V70l30-36 30 36v50h52V70l30-36 30 36v50h40V96l22-26 22 26v80z" fill="#241046" stroke="#ff7be5" stroke-width="2.5" opacity=".95" />
          {[[62, 120], [154, 92], [154, 128], [236, 92], [236, 128], [338, 120], [195, 140], [110, 140], [290, 140]].map(([x, y]) => <rect x={x - 6} y={y - 9} width="12" height="18" rx="6" fill="#ffd66b" />)}
          <rect y="176" width={VW} height="74" fill="#2a1450" /><path d="M150 250l20-74h60l20 74z" fill="#b3264f" opacity=".85" />
        </g>
      )}
      {s === 'forest' && (
        <g>
          {[[30, 1], [95, 1.3], [170, 0.9], [250, 1.25], [330, 1.05], [390, 0.9]].map(([x, k]) => (
            <path d={`M${x} ${190 - 150 * k}l${-34 * k} ${150 * k}h${68 * k}z`} fill="#0d4a4f" stroke="#7df9ff" stroke-opacity=".35" stroke-width="2" />
          ))}
          <path d="M0 186q100-14 200 0t200 0v64H0z" fill="#0f5a45" stroke="#b6ff6b" stroke-opacity=".5" stroke-width="2" />
          {[[60, 196], [300, 200], [360, 192]].map(([x, y]) => <g><rect x={x - 2} y={y} width="4" height="8" fill="#eaf6ff" /><ellipse cx={x} cy={y} rx="8" ry="5" fill="#ff7be5" /></g>)}
        </g>
      )}
      {(s === 'field' || s === 'river' || s === 'night' || s === 'hill') && (
        <g>
          <path d={s === 'hill' ? 'M0 140q200-120 400 0v110H0z' : 'M0 150q80-46 170-10t230-24v134H0z'} fill={s === 'night' ? '#0d3a3f' : '#1d7a62'} stroke="#b6ff6b" stroke-opacity=".45" stroke-width="2.5" />
          <path d="M0 184q110-26 220-4t180-6v76H0z" fill={s === 'night' ? '#0f4a3e' : '#2a9a6a'} stroke="#b6ff6b" stroke-opacity=".6" stroke-width="2.5" />
          {s !== 'night' && [[24, 198], [120, 206], [262, 196], [374, 204]].map(([x, y]) => <path d={`M${x} ${y}l4-10 4 10M${x + 6} ${y}l4-8 4 8`} stroke="#b6ff6b" stroke-width="2" fill="none" />)}
        </g>
      )}
      {s === 'river' && (
        <g>
          <path d="M0 226q100-16 200 0t200 0v24H0z" fill={`url(#${g('water')})`} />
          <path d="M40 236h40M150 242h50M280 236h44" stroke="#7df9ff" stroke-width="2.5" stroke-linecap="round" opacity=".8" />
        </g>
      )}
      {s === 'snow' && (
        <g>
          {DOTS.concat([[120, 120], [240, 100], [40, 140], [300, 150], [190, 80]]).map(([x, y], i) => <circle cx={x} cy={y} r={i % 2 ? 2.5 : 3.5} fill="#ffffff" opacity=".9" />)}
          <path d="M0 160q120-40 230-6t170-16v112H0z" fill="#cfe6ff" opacity=".7" />
          <path d="M0 190q100-18 200 0t200 0v60H0z" fill="#eef7ff" stroke="#7df9ff" stroke-opacity=".7" stroke-width="2.5" />
        </g>
      )}
      {(s === 'sea' || s === 'island') && (
        <g>
          <rect y="150" width={VW} height="100" fill={`url(#${g('water')})`} />
          <path d="M0 150h400" stroke="#7df9ff" stroke-width="2" opacity=".8" />
          {[[30, 172], [140, 190], [260, 168], [340, 200], [90, 222], [220, 236]].map(([x, y]) => <path d={`M${x} ${y}q10-8 20 0t20 0`} stroke="#bff6ff" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".8" />)}
        </g>
      )}
      {s === 'island' && (
        <g>
          <path d="M-20 250q60-90 220-86t220 86z" fill="#e6c27a" stroke="#ffd66b" stroke-width="2.5" />
          <path d="M44 196q6-60-6-104" stroke="#8a5a2a" stroke-width="7" fill="none" stroke-linecap="round" />
          {[-60, -20, 20, 60, 100].map((r) => <path d="M38 92q30-6 50 18" transform={`rotate(${r} 38 92)`} stroke="#3fd27f" stroke-width="7" fill="none" stroke-linecap="round" />)}
        </g>
      )}
      {s === 'sky' && (
        <g>
          {[[80, 170, 1], [300, 120, 1.3], [200, 214, 1.1], [360, 220, 0.8]].map(([x, y, k]) => <g opacity=".9"><ellipse cx={x} cy={y} rx={46 * k} ry={16 * k} fill="#ffffff" /><circle cx={x - 12 * k} cy={y - 12 * k} r={18 * k} fill="#ffffff" /><circle cx={x + 14 * k} cy={y - 10 * k} r={14 * k} fill="#ffffff" /></g>)}
        </g>
      )}

      {s === 'desert' && (
        <g>
          <circle cx="320" cy="60" r="28" fill="#fff4c2" /><circle cx="320" cy="60" r="60" fill={`url(#${g('sun')})`} opacity=".5" />
          <path d="M0 170q90-50 180-10t220-20v110H0z" fill="#e0a85a" stroke="#ffd66b" stroke-opacity=".6" stroke-width="2" />
          <path d="M0 196q120-24 240 0t160-6v60H0z" fill="#f0c27a" />
          {[[70, 196], [350, 188]].map(([x, y]) => <path d={`M${x} ${y}v-44M${x} ${y - 30}h-12v-12M${x} ${y - 22}h12v-14`} stroke="#3fa86a" stroke-width="8" fill="none" stroke-linecap="round" />)}
        </g>
      )}
      {s === 'cave' && (
        <g>
          <path d="M0 0h400v250H0z" fill="#1a1028" />
          <path d="M0 0q60 70 120 20t120 40 160-50V0z" fill="#0a0614" />
          {[[60, 30], [150, 50], [260, 40], [340, 34]].map(([x, y]) => <path d={`M${x - 10} 0l10 ${y}l10-${y}z`} fill="#2a1a3a" />)}
          {[[90, 120], [300, 100], [200, 80]].map(([x, y]) => <circle cx={x} cy={y} r="3" fill="#7df9ff" opacity=".8" />)}
          <path d="M0 190q100-20 200 0t200 0v60H0z" fill="#2a1a3a" stroke="#ff7be5" stroke-opacity=".35" stroke-width="2" />
          <path d="M40 190l14-30 14 30M320 192l10-24 10 24" fill="#7df9ff" opacity=".5" />
        </g>
      )}
      {s === 'farm' && (
        <g>
          <path d="M0 150q80-46 170-10t230-24v134H0z" fill="#1d7a62" stroke="#b6ff6b" stroke-opacity=".45" stroke-width="2.5" />
          <path d="M290 120v-40l30-24 30 24v40z" fill="#b3264f" stroke="#ffd66b" stroke-width="2" /><rect x="310" y="96" width="20" height="24" fill="#ffd66b" opacity=".8" />
          {[0, 1, 2, 3, 4, 5].map((i) => <path d={`M${10 + i * 40} 200l60-40`} stroke="#b6ff6b" stroke-opacity=".35" stroke-width="3" />)}
          <path d="M0 184q110-26 220-4t180-6v76H0z" fill="#2a9a6a" stroke="#b6ff6b" stroke-opacity=".6" stroke-width="2.5" />
          <path d="M0 176h260" stroke="#c98a4a" stroke-width="4" />{[0, 1, 2, 3, 4, 5, 6].map((i) => <path d={`M${i * 40 + 6} 164v20`} stroke="#c98a4a" stroke-width="4" />)}
        </g>
      )}
      {s === 'space' && (
        <g>
          {DOTS.concat([[120, 120], [240, 100], [40, 150], [300, 160], [190, 70], [380, 140], [20, 200], [140, 180]]).map(([x, y], i) => <circle cx={x} cy={y} r={i % 3 ? 1.4 : 2.4} fill="#eaf6ff" opacity=".9" />)}
          <circle cx="330" cy="60" r="34" fill="#ff9e6b" /><ellipse cx="330" cy="60" rx="56" ry="12" fill="none" stroke="#ffd66b" stroke-width="4" opacity=".8" />
          <circle cx="60" cy="50" r="14" fill="#7df9ff" opacity=".8" />
          <path d="M0 250q200-70 400 0z" fill="#3a3f55" stroke="#c9cfe8" stroke-opacity=".5" stroke-width="2" />
          {[[90, 236, 10], [260, 228, 14], [180, 244, 7]].map(([x, y, r]) => <ellipse cx={x} cy={y} rx={r} ry={r * 0.4} fill="#23273a" />)}
        </g>
      )}
      {s === 'ocean' && (
        <g>
          {[[60, 0], [170, 0], [300, 0]].map(([x]) => <path d={`M${x} 0l-30 250h60z`} fill="#bff6ff" opacity=".06" />)}
          {[[40, 200], [80, 150], [330, 120], [360, 180], [220, 90]].map(([x, y]) => <circle cx={x} cy={y} r="5" fill="none" stroke="#bff6ff" stroke-width="1.5" opacity=".6" />)}
          <path d="M0 220q100-20 200 0t200 0v30H0z" fill="#c9a86a" opacity=".85" />
          {[[30, 220], [370, 222]].map(([x, y]) => <path d={`M${x} ${y}q-8-30 4-60M${x + 8} ${y}q10-26 -2-50`} stroke="#3fd27f" stroke-width="5" fill="none" stroke-linecap="round" />)}
          <path d="M120 222q6-24 14 0M300 222q5-18 10 0" stroke="#ff7be5" stroke-width="6" fill="none" stroke-linecap="round" />
        </g>
      )}
      {s === 'ship' && (
        <g>
          <rect y="120" width={VW} height="60" fill={`url(#${g('water')})`} />
          <path d="M200 40v130" stroke="#8a5a2a" stroke-width="7" /><path d="M204 46l90 54h-90z" fill="#eaf6ff" opacity=".9" /><path d="M196 52l-70 46h70z" fill="#eaf6ff" opacity=".8" />
          <rect y="176" width={VW} height="74" fill="#7a4a2a" />{[200, 224].map((y) => <path d={`M0 ${y}h400`} stroke="#5a3424" stroke-width="2" />)}
          <rect y="170" width={VW} height="10" fill="#a8603a" />
        </g>
      )}
      {s === 'school' && (
        <g>
          <rect x="110" y="30" width="180" height="96" rx="8" fill="#14402e" stroke="#c98a4a" stroke-width="7" />
          <text x="200" y="74" font-size="22" fill="#eaf6ff" text-anchor="middle" font-family="Baloo 2, sans-serif">A B C</text>
          <text x="200" y="108" font-size="20" fill="#ffd66b" text-anchor="middle" font-family="Baloo 2, sans-serif">1 + 2 = 3</text>
          <circle cx="340" cy="56" r="20" fill="#eaf6ff" stroke="#7df9ff" stroke-width="3" /><path d="M340 56v-12M340 56l9 5" stroke="#0b2a4a" stroke-width="3" stroke-linecap="round" />
          <rect x="30" y="40" width="50" height="64" rx="6" fill="#ff7be5" opacity=".55" /><rect x="40" y="52" width="30" height="20" rx="4" fill="#ffd66b" opacity=".8" />
          <rect y="176" width={VW} height="74" fill="#6a4a8a" /><rect y="176" width={VW} height="6" fill="#7df9ff" opacity=".5" />
        </g>
      )}
      {s === 'bath' && (
        <g>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <path d={`M${i * 50} 0v176`} stroke="#bff6ff" stroke-opacity=".18" stroke-width="2" />)}
          {[44, 88, 132].map((y) => <path d={`M0 ${y}h400`} stroke="#bff6ff" stroke-opacity=".18" stroke-width="2" />)}
          <rect x="270" y="30" width="80" height="96" rx="40" fill="#bff6ff" opacity=".35" stroke="#eaf6ff" stroke-width="4" />
          {[[60, 60], [120, 40], [200, 70], [90, 120]].map(([x, y]) => <circle cx={x} cy={y} r="9" fill="none" stroke="#eaf6ff" stroke-width="2" opacity=".7" />)}
          <rect y="176" width={VW} height="74" fill="#2a7a9a" /><rect y="176" width={VW} height="6" fill="#eaf6ff" opacity=".6" />
        </g>
      )}
      {s === 'kitchen' && (
        <g>
          <rect x="20" y="30" width="150" height="60" rx="8" fill="#a8603a" stroke="#ffd66b" stroke-width="3" /><path d="M95 30v60" stroke="#ffd66b" stroke-width="3" />
          <rect x="250" y="34" width="96" height="74" rx="12" fill="#0b2a4a" stroke="#ffd66b" stroke-width="5" /><circle cx="314" cy="62" r="11" fill="#fff4c2" />
          <circle cx="200" cy="60" r="60" fill={`url(#${g('lamp')})`} opacity=".5" />
          <rect y="160" width={VW} height="20" fill="#e6d2b0" /><rect y="180" width={VW} height="70" fill="#7a4a2a" />
          {[60, 160, 260, 360].map((x) => <rect x={x - 30} y="190" width="60" height="50" rx="6" fill="none" stroke="#ffd66b" stroke-opacity=".5" stroke-width="2" />)}
        </g>
      )}
      {s === 'town' && (
        <g>
          {[[20, 60, 70], [100, 40, 60], [170, 80, 70], [250, 50, 60], [320, 70, 80]].map(([x, y, w]) => (
            <g><rect x={x} y={y} width={w} height={170 - y} rx="6" fill="#123a5a" stroke="#7df9ff" stroke-opacity=".5" stroke-width="2" />
              {[0, 1, 2].map((r) => <rect x={x + 12} y={y + 14 + r * 30} width="14" height="14" rx="3" fill="#ffd66b" opacity=".8" />)}
              <rect x={x + w - 26} y={y + 14} width="14" height="14" rx="3" fill="#ffd66b" opacity=".6" /></g>
          ))}
          <rect y="168" width={VW} height="82" fill="#3a3f55" /><rect y="168" width={VW} height="10" fill="#8a90a8" />
          {[0, 1, 2, 3, 4, 5, 6].map((i) => <rect x={150 + i * 16} y="186" width="9" height="56" fill="#eaf6ff" opacity=".85" transform={`skewX(-8)`} />)}
        </g>
      )}
      {s === 'beach' && (
        <g>
          <circle cx="330" cy="54" r="26" fill="#ffd66b" /><circle cx="330" cy="54" r="52" fill={`url(#${g('sun')})`} opacity=".5" />
          <rect y="130" width={VW} height="60" fill={`url(#${g('water')})`} />
          {[[30, 146], [150, 160], [270, 142]].map(([x, y]) => <path d={`M${x} ${y}q10-8 20 0t20 0`} stroke="#bff6ff" stroke-width="2.5" fill="none" stroke-linecap="round" />)}
          <path d="M0 180q100-16 200-4t200 0v74H0z" fill="#f0d08a" stroke="#ffd66b" stroke-width="2.5" />
          {[[60, 214], [330, 226]].map(([x, y]) => <circle cx={x} cy={y} r="3" fill="#ff9e6b" />)}
        </g>
      )}
      {s === 'zoo' && (
        <g>
          <path d="M0 150q80-46 170-10t230-24v134H0z" fill="#1d7a62" stroke="#b6ff6b" stroke-opacity=".45" stroke-width="2.5" />
          {[[40, 70], [360, 60]].map(([x, y]) => <g><rect x={x - 4} y={y} width="8" height={150 - y} fill="#8a5a2a" /><circle cx={x} cy={y} r="28" fill="#2fa86a" stroke="#b6ff6b" stroke-opacity=".6" stroke-width="2" /></g>)}
          <path d="M0 184q110-26 220-4t180-6v76H0z" fill="#2a9a6a" stroke="#b6ff6b" stroke-opacity=".6" stroke-width="2.5" />
          <path d="M0 176h400" stroke="#c98a4a" stroke-width="5" />{[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => <path d={`M${i * 40 + 6} 160v26`} stroke="#c98a4a" stroke-width="5" />)}
        </g>
      )}
      {outdoor && s !== 'sky' && <ellipse cx="200" cy="232" rx="170" ry="16" fill="#000" opacity=".12" />}
    </g>
  );
}

/** Linh vật vẽ thật (thay emoji): @pu = chó Pu, @lucky = rồng-mèo Lucky (tệp sam.svg). */
const MASCOT: Record<string, string> = { '@pu': 'pu', '@lucky': 'sam' };

let uidN = 0;
/** Tranh một trang. `active`: đang đọc thì nhân vật nhún nhẹ. */
export function SceneView({ scene, art, active }: { scene: Scene; art: string; active?: boolean }) {
  const uid = `sc${++uidN}`;
  const sprites = layoutArt(art, scene);
  return (
    <svg class={`scene ${active ? 'live' : ''}`} viewBox={`0 0 ${VW} ${VH}`} role="img" aria-label={art.replace(/%(\d+|[kbnp])/g, '').replace(/[~^+-]/g, '')}>
      <Backdrop s={scene} uid={uid} />
      {sprites.map((p, i) => (
        <g class={`sp ${p.kind}`} style={{ animationDelay: `${(i % 4) * 0.35}s` }}>
          {p.kind === 'bubble' && <circle cx={p.x} cy={p.y - p.size * 0.34} r={p.size * 0.72} fill="rgba(255,255,255,.88)" stroke="#7df9ff" stroke-width="2" />}
          {p.kind === 'ground' && <ellipse cx={p.x} cy={p.y + 4} rx={p.size * 0.42} ry={p.size * 0.08} fill="#000" opacity=".25" />}
          {MASCOT[p.e]
            ? <image href={`${import.meta.env.BASE_URL}img/${MASCOT[p.e]}.svg`} x={p.x - p.size * 0.66} y={p.y - p.size * 1.22} width={p.size * 1.32} height={p.size * 1.32} />
            : <text x={p.x} y={p.y} font-size={p.size} text-anchor="middle" style={p.fx ? { filter: p.fx } : undefined}>{p.e}</text>}
        </g>
      ))}
    </svg>
  );
}
