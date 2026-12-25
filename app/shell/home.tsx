/** Trang chủ: tranh thư viện trên cây đa, tên app, một nút vào học và chữ Giới thiệu. */
export function Home(p: { onStart: () => void; onAbout: () => void }) {
  return (
    <div class="home">
      <div class="home-art" style={{ backgroundImage: `url(${import.meta.env.BASE_URL}img/home.webp)` }} />
      <h1>VietKids <span>English</span></h1>
      <button class="home-go" onClick={p.onStart}>Bắt đầu học</button>
      <button class="home-about" onClick={p.onAbout}>Giới thiệu</button>
    </div>
  );
}
