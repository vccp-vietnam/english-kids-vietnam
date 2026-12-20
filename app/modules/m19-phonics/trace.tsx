/** Tô chữ bằng ngón tay (bản gọn, chữ thường): bé tô theo mũi tên, từng nét một. Không bao giờ báo "sai": tô lệch thì cứ tô tiếp. */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { sfx } from '../m02-audio';

const NEAR = 12;   // khoảng cách (khung 100×100) coi là "đi đúng đường"
const NEED = 0.75; // tỉ lệ điểm mẫu phải chạm để xong một nét

export function Trace(props: { strokes: string[]; onDone: () => void }) {
  const svg = useRef<SVGSVGElement>(null);
  const paths = useRef<(SVGPathElement | null)[]>([]);
  const samples = useRef<{ x: number; y: number }[][]>([]);
  const hit = useRef<Set<number>[]>([]);
  const [si, setSi] = useState(0);
  const [ink, setInk] = useState<string[]>(() => props.strokes.map(() => ''));
  const down = useRef(false);

  useEffect(() => {
    samples.current = props.strokes.map((_, i) => {
      const p = paths.current[i];
      if (!p) return [];
      const len = p.getTotalLength();
      const n = Math.max(2, Math.ceil(len / 5));
      return Array.from({ length: n }, (_, k) => { const q = p.getPointAtLength((len * k) / (n - 1)); return { x: q.x, y: q.y }; });
    });
    hit.current = props.strokes.map(() => new Set<number>());
  }, [props.strokes]);

  const at = (e: PointerEvent) => {
    const r = svg.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 };
  };
  const mark = (pt: { x: number; y: number }) => {
    const s = samples.current[si] ?? [];
    s.forEach((q, k) => { if (Math.hypot(q.x - pt.x, q.y - pt.y) < NEAR) hit.current[si].add(k); });
    if (s.length && hit.current[si].size / s.length >= NEED) finish();
  };
  const finish = () => {
    down.current = false;
    sfx('sao');
    if (si + 1 < props.strokes.length) setSi(si + 1);
    else { setSi(props.strokes.length); setTimeout(props.onDone, 700); }
  };
  const start = (e: PointerEvent) => {
    if (si >= props.strokes.length) return;
    e.preventDefault(); (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    down.current = true;
    const pt = at(e);
    setInk((a) => a.map((d, i) => (i === si ? `M${pt.x.toFixed(1)} ${pt.y.toFixed(1)}` : d)));
    mark(pt);
  };
  const move = (e: PointerEvent) => {
    if (!down.current || si >= props.strokes.length) return;
    const pt = at(e);
    setInk((a) => a.map((d, i) => (i === si ? `${d} L${pt.x.toFixed(1)} ${pt.y.toFixed(1)}` : d)));
    mark(pt);
  };
  const again = () => { setSi(0); setInk(props.strokes.map(() => '')); hit.current = props.strokes.map(() => new Set()); };
  const guide = useMemo(() => props.strokes[si], [props.strokes, si]);

  return (
    <div class="trace">
      <svg ref={svg} viewBox="0 0 100 100" onPointerDown={start} onPointerMove={move} onPointerUp={() => (down.current = false)} onPointerCancel={() => (down.current = false)} style={{ touchAction: 'none' }} aria-label="Ô tô chữ">
        <line x1="4" y1="34" x2="96" y2="34" class="tl" /><line x1="4" y1="66" x2="96" y2="66" class="tl" />
        {props.strokes.map((d, i) => <path key={i} ref={(el) => { paths.current[i] = el; }} d={d} class={'ghost' + (i < si ? ' done' : '')} />)}
        {guide && <path d={guide} class="guide" />}
        {ink.map((d, i) => d && <path key={'i' + i} d={d} class="ink" />)}
        {guide && (
          <circle r="4.2" class="pen"><animateMotion key={si} dur="2.2s" repeatCount="indefinite" {...({ path: guide } as object)} /></circle>
        )}
      </svg>
      <div class="trace-row">
        <button class="btn ghost" onClick={again}>↺ Again</button>
        <button class="btn ghost" onClick={props.onDone}>Skip ➜</button>
      </div>
    </div>
  );
}
