/**
 * M18 · Gia sư AI "Thầy Mía" (14/12 thay cô Lucky): nút chỉ hiện ở bài đã có thầy trong máy (LOCAL_UNITS).
 * Phần mở trang claude.ai dưới đây chỉ chạy khi bật cờ aiTutor.
 * Bấm → nhắc bố mẹ ngồi cùng → mở trang Thầy Mía trên claude.ai, đã nạp đúng bài + bước đang học (qua #<pack>--<bước>).
 * Xưng hô (14/12, anh Phúc chốt): THẦY Mía xưng "thầy", gọi bé là "em" (không "anh"/"cô"/"con"/"bạn"). Giọng: giọng Claude (nam), bố mẹ chọn trên trang.
 * Trang chạy bằng tài khoản Claude của bố mẹ; lời nhắc khóa chặt trong bài, tối đa 12 lượt/buổi.
 * Mã trang: /mnt/project-files/code/ai-tutor/ (tpl.html + tools/gen/ai_index.py sinh danh mục bài).
 */
import { useEffect, useState } from 'preact/hooks';
import { isOn, on } from '../../core';
import { LocalMia } from './local/ui';
import { LOCAL_UNITS } from './local/units';
import './tutor.css';

export const TUTOR_URL = 'https://claude.ai/artifact/GezxgckQDRNo8CCyxFkuBL';
const base = import.meta.env.BASE_URL;

let step: string | null = null;
/** Bài học báo bước đang làm (warmup, vocab, patterns, listen, repeat, move, play…). */
export function setTutorStep(s: string | null) { step = s; }
on('route:changed', () => { step = null; });

export function tutorLink(pack: string, s: string | null = step): string {
  const id = pack.replace(/[^A-Za-z0-9-]/g, '');
  return `${TUTOR_URL}#${id}${s && /^[a-z]+$/.test(s) ? '--' + s : ''}`;
}

/** Nút tròn Thầy Mía ở góc màn bài học. */
export function AskMia(p: { pack: string }) {
  const [open, setOpen] = useState(false);
  // Trong bài: nút nằm trên thanh đầu (CSS chừa sẵn chỗ) để không bao giờ che đáp án
  // Thầy Mía 2.0: Unit đã soạn thì nói chuyện ngay trong app, không cần mạng, không cần tài khoản.
  const unit = isOn('mia2') ? LOCAL_UNITS[p.pack] : undefined;
  // Bài chưa có thầy trong máy: trang claude.ai đòi tài khoản nên ẩn nút (bật lại bằng cờ aiTutor).
  const show = !!unit || isOn('aiTutor');
  useEffect(() => { if (!show) return; document.body.classList.add('has-ask'); return () => document.body.classList.remove('has-ask'); }, [show]);
  if (!show) return null;
  if (unit && open) return <LocalMia unit={unit} onClose={() => setOpen(false)} />;
  return (
    <>
      <button class="ask-mia" aria-label="Hỏi thầy Mía" onClick={() => setOpen(true)}>
        <img src={`${base}img/mia-face.svg`} alt="" /><span>Ask</span>
      </button>
      {open && (
        <div class="sheet" onClick={() => setOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} style={{ textAlign: 'center' }}>
            <img src={`${base}img/mia.svg`} alt="" style={{ width: '120px' }} />
            <h2 style={{ margin: '4px 0' }}>Ask Mía!</h2>
            <p>👨‍👩‍👧 <b>Em gọi bố mẹ ngồi cùng nhé!</b> Thầy Mía mở trên claude.ai, đã nạp sẵn đúng bài em đang học. Thầy ra 6 câu ôn đúng bài này (khoảng 5 phút), em bấm chọn hoặc nói, không trò chuyện tự do.</p>
            <a class="btn lime wide" href={tutorLink(p.pack)} target="_blank" rel="noopener" onClick={() => setOpen(false)}>Mở thầy Mía ➜</a>
            <p class="muted" style={{ fontSize: '14px' }}>Lần đầu bố mẹ đăng nhập tài khoản Claude của mình. VietKids English không thu phí.</p>
            <button class="btn ghost wide" onClick={() => setOpen(false)}>Để sau</button>
          </div>
        </div>
      )}
    </>
  );
}
