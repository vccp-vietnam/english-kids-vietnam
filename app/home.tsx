import { render } from 'preact';
import './ui/theme.css';
import { APP_VERSION } from './core/version';

const base = import.meta.env.BASE_URL;

function Home() {
  return (
    <main style={{ maxWidth: 520, margin: '0 auto', padding: '48px 20px', textAlign: 'center' }}>
      <img src={`${base}img/pu.svg`} width={150} height={150} alt="Pu" />
      <h1 style={{ fontSize: 36, color: 'var(--glow)', textShadow: '0 0 18px rgba(125,249,255,.6)' }}>VietKids English</h1>
      <p style={{ color: 'var(--muted)' }}>Thế giới phát sáng đang được xây dựng. Hẹn con sớm nhé!</p>
      <div class="glass" style={{ padding: 18, marginTop: 24, textAlign: 'left' }}>
        <h3 style={{ marginBottom: 10 }}>Trang thử module</h3>
        <a class="btn" href={`${base}lab/m01/`} style={{ display: 'inline-block', textDecoration: 'none' }}>M1 · Lõi</a>
      </div>
      <p style={{ color: 'var(--muted)', fontSize: 13, marginTop: 24 }}>v{APP_VERSION}</p>
      <p style={{ color: 'var(--muted)', fontSize: 13, marginTop: 16, lineHeight: 1.5 }}>
        © 2026 Trần Sỹ Phúc – VietKids English. Dành tặng miễn phí các em học sinh Việt Nam.
        <br />
        <b>VietKids English được bảo hộ theo Luật Sở hữu trí tuệ Việt Nam. Mọi hành vi sao chép, kinh doanh trái phép sẽ bị xử lý theo pháp luật.</b>
      </p>
    </main>
  );
}
render(<Home />, document.getElementById('app')!);
