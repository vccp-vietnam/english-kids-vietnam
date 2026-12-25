/**
 * Bài kiểm tra 4 kỹ năng (Nghe, Đọc, Viết, Nói) sau một cụm Unit. Đề nằm trong gói content/english/<lớp>-test<k>/exam.json.
 * Điểm mỗi phần = số câu đúng ngay lần đầu; lưu như các bước bài học nên Sổ liên lạc tự cộng vào từng kỹ năng.
 * Chưa bật micro thì bỏ phần Nói, không tính điểm.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import { fileUrl, listPacks, readJson } from '../m04-packs';
import { Runner, finishLesson, saveStep, type Activity, type ActivityResult } from '../m06-games';
import * as Speech from '../m03-speech';
import { isOn } from '../../core/flags';
import type { Child, Grade } from '../m07-profiles';
import { absolutize } from './review';
import { levelOf, showTextOf } from './types';
import '../../ui/kit.css';
import '../../ui/play.css';

/** Đề đã soạn (lớp-cụm). Mẫu: mới có lớp 3, Unit 1–5. */
export const EXAMS = ['g2-1', 'g2-2', 'g2-3', 'g2-4', 'g3-1', 'g3-2', 'g3-3', 'g3-4', 'g4-1', 'g4-2', 'g4-3', 'g4-4', 'g5-1', 'g5-2', 'g5-3', 'g5-4'];
export const examId = (g: Grade, k: number) => `${g}-test${k}`;

interface Part { key: string; icon: string; title: string; vi: string; activities: Activity[] }
/** Đề tiếng Anh có `units`; đề Toán có `title`, `titleVi` và strand C. */
export interface Exam { id: string; units?: string; title?: string; titleVi?: string; strand?: 'B' | 'C'; parts: Part[] }
export interface PartScore { right: number; total: number }

export const partScore = (results: ActivityResult[], total: number): PartScore => ({ right: results.filter((r) => r.firstTry).length, total });
export const starsOf = (s: PartScore): 1 | 2 | 3 => { const v = s.right / s.total; return v >= 0.8 ? 3 : v >= 0.6 ? 2 : 1; };

export function ExamPlayer(p: { child: Child; grade: Grade; k: number; packId?: string; onExit: () => void }) {
  const [exam, setExam] = useState<Exam | null>(null);
  const [err, setErr] = useState('');
  /** Phần đang làm (null = màn mở đầu hoặc bảng kết quả). */
  const [at, setAt] = useState<number | null>(null);
  const [scores, setScores] = useState<Record<string, PartScore>>({});
  /** Đang làm lại riêng một phần: xong thì về bảng kết quả. */
  const [redo, setRedo] = useState(false);
  const [done, setDone] = useState(false);
  const t0 = useRef(Date.now());
  const kept = useRef<Record<string, ActivityResult[]>>({});
  const speak = Speech.canUse();
  const en = isOn('enUI');

  useEffect(() => {
    listPacks().then(async (l) => {
      const pack = l.find((x) => x.id === (p.packId ?? examId(p.grade, p.k)));
      if (!pack) throw new Error('chưa có đề');
      setExam(absolutize(await readJson<Exam>(pack, 'exam.json'), (m) => fileUrl(pack, m)));
    }).catch((e) => setErr(e.message));
  }, [p.grade, p.k, p.packId]);

  if (err) return <div class="play"><p class="msg">Chưa tải được bài kiểm tra: {err}</p><button class="btn" onClick={p.onExit}>←</button></div>;
  if (!exam) return <div class="play"><p class="muted" style={{ textAlign: 'center' }}>Loading… 📝</p></div>;
  const parts = exam.parts.filter((x) => speak || x.key !== 'speak');

  const finishPart = async (i: number, results: ActivityResult[]) => {
    const part = parts[i];
    // Micro bị chặn/lỗi nên phải bỏ qua: không tính điểm phần đó
    // Câu máy không nghe được thì không tính vào điểm.
    const heard = results.filter((r) => !r.noMic);
    const noMic = !heard.length || (results.some((r) => r.noMic) && results.every((r) => !r.firstTry));
    const all = { ...scores };
    if (!noMic) {
      const s = partScore(heard, part.activities.length - (results.length - heard.length));
      all[part.key] = s; kept.current[part.key] = results;
      setScores(all);
      await saveStep(p.child.id, exam.id, exam.strand ?? 'B', part.key, s.right / s.total);
    }
    if (!redo && i + 1 < parts.length) return setAt(i + 1);
    const score = Object.values(all).reduce((a, x) => a + x.right / x.total, 0) / Object.values(all).length;
    await finishLesson({ childId: p.child.id, lessonId: exam.id, strand: exam.strand ?? 'B', stars: score >= 0.8 ? 3 : score >= 0.6 ? 2 : 1, score, results: Object.values(kept.current).flat(), minutes: Math.max(1, Math.round((Date.now() - t0.current) / 60000)) });
    t0.current = Date.now();
    setAt(null); setRedo(false); setDone(true);
  };

  if (at != null) {
    const part = parts[at];
    return <Runner key={part.key} activities={part.activities} level={levelOf(p.grade)} showText={showTextOf(p.grade)} title={part.title} guide="pu" noEnd
      onExit={() => { setAt(null); setRedo(false); }} onFinish={(r) => void finishPart(at, r.results)} />;
  }

  const weak = parts.filter((x) => scores[x.key] && starsOf(scores[x.key]) < 3).sort((a, b) => scores[a.key].right / scores[a.key].total - scores[b.key].right / scores[b.key].total)[0];
  return (
    <div class="play">
      <div class="play-top"><button class="xbtn" aria-label="Quay lại" onClick={p.onExit}>←</button><h2 style={{ flex: 1, fontSize: '22px' }}>📝 {exam.title ? (en ? exam.title : exam.titleVi) : <>{en ? 'Test · Units' : 'Kiểm tra Unit'} {exam.units}</>}</h2></div>
      <div class="glass" style={{ padding: '14px 16px', borderRadius: '22px' }}>
        {exam.parts.map((x) => (
          <div class="srow"><span>{x.icon} {x.title}{en ? '' : ` · ${x.vi}`}</span>
            <b>{!speak && x.key === 'speak' ? (en ? 'No mic' : 'Chưa dùng được micro') : scores[x.key] ? `${scores[x.key].right}/${scores[x.key].total} ${'⭐'.repeat(starsOf(scores[x.key]))}` : `${x.activities.length} ${en ? 'questions' : 'câu'}`}</b></div>
        ))}
      </div>
      {done ? (
        <>
          <p style={{ textAlign: 'center', fontWeight: 800 }}>{weak ? (en ? `Practise more: ${weak.title}` : `Con cần luyện thêm: ${weak.vi}`) : en ? 'Great work on every part!' : 'Con làm tốt tất cả các phần!'}</p>
          {weak && <button class="btn star wide" onClick={() => { setRedo(true); setAt(parts.indexOf(weak)); }}>🔁 {en ? `Try ${weak.title} again` : `Làm lại phần ${weak.vi}`}</button>}
          <p class="muted" style={{ textAlign: 'center' }}>{en ? 'Your scores are saved for your parents.' : 'Điểm từng kỹ năng đã ghi vào Sổ liên lạc.'}</p>
          <button class="btn lime wide" onClick={p.onExit}>{en ? 'Done ➜' : 'Xong ➜'}</button>
        </>
      ) : (
        <>
          <p class="muted" style={{ textAlign: 'center' }}>{en ? 'No time limit. You can try again.' : 'Không tính giờ, làm lại được. Điểm tính câu đúng ngay lần đầu.'}</p>
          <button class="btn lime wide" style={{ fontSize: '24px' }} onClick={() => { t0.current = Date.now(); setAt(Math.max(0, parts.findIndex((x) => !scores[x.key]))); }}>▶ Start</button>
        </>
      )}
    </div>
  );
}
