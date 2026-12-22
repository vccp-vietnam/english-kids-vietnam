/** Danh sách trang thử module (cho người thử / chuyên gia), mở bằng #/labs. */
import { APP_VERSION } from '../core/version';

const base = import.meta.env.BASE_URL;
export const LABS = [['m01', 'Lõi'], ['m02', 'Âm thanh'], ['m03', 'Giọng nói'], ['m04', 'Gói nội dung'], ['m05', 'Thiết lập + PIN'], ['m06', 'Bộ trò chơi'], ['m07', 'Hồ sơ con'], ['m08', 'Bản đồ + thưởng'], ['m09', 'Mầm non'], ['m10', 'Unit tiếng Anh'], ['m11', 'Toán tiếng Anh'], ['m12', 'Sổ từ vựng'], ['m13', 'Sổ liên lạc']];

export function Labs() {
  return (
    <main style={{ maxWidth: '520px', margin: '0 auto', padding: '32px 20px', textAlign: 'center' }}>
      <img src={`${base}img/pu.svg`} width={110} height={110} alt="Pu" />
      <h1 style={{ fontSize: '30px', color: 'var(--glow-ink)' }}>Trang thử module</h1>
      <div class="glass" style={{ padding: '18px', marginTop: '16px', textAlign: 'left' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
          {LABS.map(([code, name]) => (
            <a class="btn" href={`${base}lab/${code}/`} style={{ textDecoration: 'none' }}>M{Number(code.slice(1))} · {name}</a>
          ))}
        </div>
      </div>
      <p><a href="#/" style={{ color: 'var(--glow-ink)' }}>← Vào app</a></p>
      <p style={{ color: 'var(--muted)', fontSize: '13px' }}>v{APP_VERSION}</p>
    </main>
  );
}
