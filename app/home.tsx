import { render } from 'preact';
import './ui/theme.css';
import { APP_VERSION } from './core/version';

const base = import.meta.env.BASE_URL;
const LABS = [['m01', 'Lõi'], ['m02', 'Âm thanh'], ['m03', 'Giọng nói'], ['m04', 'Gói nội dung'], ['m05', 'Thiết lập + PIN'], ['m06', 'Bộ trò chơi'], ['m07', 'Hồ sơ con'], ['m08', 'Bản đồ + thưởng'], ['m09', 'Mầm non'], ['m10', 'Unit tiếng Anh'], ['m11', 'Toán tiếng Anh'], ['m12', 'Sổ từ vựng'], ['m13', 'Sổ liên lạc']];

function Home() {
  return (
    <main style={{ maxWidth: '520px', margin: '0 auto', padding: '48px 20px', textAlign: 'center' }}>
      <img src={`${base}img/pu.svg`} width={150} height={150} alt="Pu" />
      <h1 style={{ fontSize: '36px', color: 'var(--glow)', textShadow: '0 0 18px rgba(125,249,255,.6)' }}>VietKids English</h1>
      <p style={{ color: 'var(--muted)' }}>Thế giới phát sáng đang được xây dựng. Hẹn con sớm nhé!</p>
      <div class="glass" style={{ padding: '18px', marginTop: '24px', textAlign: 'left' }}>
        <h3 style={{ marginBottom: '10px' }}>Trang thử module</h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
          {LABS.map(([code, name]) => (
            <a class="btn" href={`${base}lab/${code}/`} style={{ textDecoration: 'none' }}>{code.replace('m0', 'M')} · {name}</a>
          ))}
        </div>
      </div>
      <p style={{ color: 'var(--muted)', fontSize: '13px', marginTop: '24px' }}>v{APP_VERSION}</p>
    </main>
  );
}
render(<Home />, document.getElementById('app')!);
