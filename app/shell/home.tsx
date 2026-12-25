/** Trang chủ: tranh thư viện trên cây đa, tên app, một nút vào học và chữ Giới thiệu. Bản tặng trường thì thêm logo, tranh của trường. */
import { school } from './school';

export function Home(p: { onStart: () => void; onAbout: () => void }) {
  return (
    <div class={school ? 'home school' : 'home'}>
      {school && <img class="home-logo" src={school.logo} alt={school.name} />}
      <div class="home-art" style={{ backgroundImage: `url(${school?.art ?? `${import.meta.env.BASE_URL}img/home.webp`})` }} />
      <h1>VietKids <span>English</span></h1>
      <button class="home-go" onClick={p.onStart}>Bắt đầu học</button>
      <button class="home-about" onClick={p.onAbout}>Giới thiệu</button>
    </div>
  );
}
