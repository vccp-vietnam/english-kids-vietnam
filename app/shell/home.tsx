/** Trang chủ: tranh thư viện trên cây đa, tên app, nút vào học, nút thêm ra màn hình (máy chưa cài) và chữ Giới thiệu. Bản tặng trường thì thêm logo, tranh của trường. */
import { useEffect, useState } from 'preact/hooks';
import { school } from './school';
import { KEY, platform, promptInstall, onInstallChange } from './install';

const canAdd = () => platform() !== 'installed' && localStorage.getItem(KEY) !== 'installed';

export function Home(p: { onStart: () => void; onAbout: () => void; onInstall: () => void }) {
  const [add, setAdd] = useState(canAdd);
  useEffect(() => onInstallChange(() => setAdd(canAdd())), []);
  // Chrome/Android cho cài một chạm thì cài luôn; máy khác mở màn hướng dẫn.
  const install = async () => {
    if (platform() !== 'prompt') return p.onInstall();
    await promptInstall();
    setAdd(canAdd());
  };
  return (
    <div class={`home${school ? ' school' : ''}${add ? ' can-add' : ''}`}>
      {school && <img class="home-logo" src={school.logo} alt={school.name} />}
      <div class="home-art" style={{ backgroundImage: `url(${school?.art ?? `${import.meta.env.BASE_URL}img/home.webp`})` }} />
      <h1>VietKids <span>English</span></h1>
      <button class="home-go" onClick={p.onStart}>Bắt đầu học</button>
      {add && <button class="home-add" onClick={install}>Thêm ra màn hình</button>}
      <button class="home-about" onClick={p.onAbout}>Giới thiệu</button>
    </div>
  );
}
