/** Trang giới thiệu cho phụ huynh và giáo viên: VietKids English bám sát chương trình của Bộ GD&ĐT. */
import { isOn } from '../core/flags';
import '../modules/m13-parent/book.css';
import { COPYRIGHT, DEDICATION, LEGAL, ORIGINAL, CopyrightNote } from './copyright';

const base = import.meta.env.BASE_URL;

const ROWS: [string, string, string][] = [
  ['Mầm non (5–6 tuổi)', 'Làm quen tiếng Anh theo Thông tư 50/2020/TT-BGDĐT', 'Chủ đề gần gũi: con vật, gia đình, màu sắc, số đếm… Nghe – nhại – vận động – chơi, không bắt đọc chữ.'],
  ['Tiếng Anh lớp 1–5', 'Chương trình GDPT 2018, bám sách Tiếng Anh Global Success (NXB Giáo dục Việt Nam)', 'Đúng thứ tự Unit, từ vựng, mẫu câu, âm của từng Unit; có ôn giữa kỳ, cuối kỳ.'],
  ['Toán bằng tiếng Anh', 'Kiến thức theo bài Toán 1–5 bộ "Kết nối tri thức với cuộc sống"', 'Chia theo 8 mạch: Số, Phép tính, Phân số, Hình, Đo lường, Thời gian, Vị trí, Biểu đồ. Con học Toán ở trường bài nào thì làm quen thuật ngữ, mẫu câu tiếng Anh của bài đó.'],
];

export function About(p: { onStart?: () => void; onBack?: () => void; onReceive?: () => void; onShare?: () => void }) {
  return (
    <div class="book about">
      <header>
        {p.onBack && <button class="bk-x" aria-label="Quay lại" onClick={p.onBack}>←</button>}
        <h2>Giới thiệu VietKids English</h2>
      </header>
      <main>
        <section class="bk-card about-hero">
          <img src={`${base}img/pu.svg`} alt="" width={84} height={84} />
          <div>
            <h3>Học tiếng Anh và Toán tiếng Anh song hành cùng chương trình của Bộ GD&amp;ĐT</h3>
            <p>Dành cho trẻ 5–11 tuổi, phụ huynh và giáo viên. Miễn phí, không cần tài khoản{isOn('anonCount') ? '.' : ', dữ liệu chỉ lưu trên máy của gia đình.'}</p>
          </div>
        </section>

        <CopyrightNote light />

        <section class="bk-card">
          <h3>📚 Bám sát chương trình chính thức</h3>
          <p>Từ năm học 2026–2027, cả nước dùng thống nhất bộ sách giáo khoa <b>"Kết nối tri thức với cuộc sống"</b> (NXB Giáo dục Việt Nam), theo Quyết định 3588/QĐ-BGDĐT ngày 26/12/2025 của Bộ GD&amp;ĐT. VietKids English xây dựng nội dung theo đúng phạm vi đó:</p>
          <div class="about-rows">
            {ROWS.map(([lv, prog, how]) => (
              <div><b>{lv}</b><span class="prog">{prog}</span><small>{how}</small></div>
            ))}
          </div>
        </section>

        <section class="bk-card">
          <h3>✅ Vì sao bố mẹ, thầy cô yên tâm</h3>
          <ul>
            <li><b>Đi cùng bài trên lớp:</b> con học Unit nào ở trường thì mở đúng Unit đó để nghe, nói, chơi và ôn ở nhà.</li>
            <li><b>Luyện toàn diện:</b> nghe, nói (luyện bằng micro), đọc – nhận biết, và sửa các âm trẻ Việt hay đọc sai (âm cuối s, t, k; th, sh).</li>
            <li><b>Ôn đúng lúc:</b> sổ từ vựng tự nhắc ôn sau 1, 2, 4, 7, 14 ngày để con nhớ lâu.</li>
            <li><b>Phụ huynh theo dõi được:</b> Sổ liên lạc (khóa PIN) báo cáo từng tuần, kỹ năng còn yếu và gợi ý cách học cùng con.</li>
            <li><b>An toàn:</b> không quảng cáo, {isOn('anonCount') ? '' : 'không thu thập dữ liệu, '}micro chỉ dùng khi bố mẹ đồng ý (Nghị định 13/2023/NĐ-CP).</li>
            <li><b>Giáo viên dùng được:</b> có thể giao học sinh ôn đúng Unit, đúng bài Toán đang dạy trên lớp.</li>
          </ul>
        </section>

        <section class="bk-card bk-tip">
          <h3>ℹ️ Lưu ý</h3>
          <p>VietKids English là học liệu bổ trợ độc lập, không thay thế sách giáo khoa và không phải sản phẩm của Bộ GD&amp;ĐT hay NXB Giáo dục Việt Nam. Chúng tôi bám phạm vi kiến thức của chương trình; bài hát, hội thoại, hình và đề bài đều tự soạn, không sao chép sách. Tên sách được nêu chỉ để phụ huynh, giáo viên đối chiếu.</p>
        </section>

        <section class="bk-card">
          <h3>©️ Bản quyền</h3>
          <p class="vk-legal-main">{LEGAL}</p>
          <p><b>{COPYRIGHT}.</b> {DEDICATION}</p>
          <ul>
            <li>Nội dung (truyện, tranh, bài học, âm thanh) theo giấy phép <b>CC BY-NC-SA 4.0</b>: được chia sẻ cho việc học nếu ghi rõ nguồn, không dùng để kinh doanh.</li>
            <li>Mã nguồn theo giấy phép <b>PolyForm Noncommercial 1.0.0</b>: chỉ dùng phi thương mại.</li>
            <li>Bản gốc miễn phí duy nhất: <span class="prog">{ORIGINAL}</span>. Ai thu tiền để dùng app này là bản sao trái phép.</li>
            <li>Giọng đọc Kokoro (Apache 2.0), phông Baloo 2, Nunito và Noto Color Emoji (SIL OFL 1.1), thư viện Preact, idb, jsQR, qrcode-generator: dùng đúng giấy phép của tác giả.</li>
          </ul>
        </section>

        {p.onShare && (
          <section class="bk-card">
            <h3>📤 Giới thiệu cho bạn bè</h3>
            <p>Có mã QR để bạn bè quét là vào học, cùng nút sao chép link và gửi qua Zalo, Facebook.</p>
            <button class="bk-btn ghost" onClick={p.onShare}>Mở mã QR chia sẻ app</button>
          </section>
        )}

        {p.onStart && <button class="bk-btn about-go" onClick={p.onStart}>Bắt đầu cho con học ➜</button>}
        {p.onReceive && <button class="bk-btn ghost" onClick={p.onReceive}>📲 Đã dùng VietKids English ở máy hoặc trình duyệt khác? Nhận dữ liệu sang đây</button>}
      </main>
    </div>
  );
}
