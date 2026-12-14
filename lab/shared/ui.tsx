/** Khung chung cho các trang thử module (không thuộc app thật). */
import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { initCore, APP_VERSION, type CoreInfo } from '../../app/core';

export const base = import.meta.env.BASE_URL;

export function Card(props: { n: number; title: string; hint: string; children: ComponentChildren }) {
  return (
    <section class="glass card">
      <div class="card-head">
        <span class="num">{props.n}</span>
        <div>
          <h2>{props.title}</h2>
          <p class="hint">{props.hint}</p>
        </div>
      </div>
      {props.children}
    </section>
  );
}

export function Toggle(props: { on: boolean; label: string; sub?: string; onChange: (v: boolean) => void }) {
  return (
    <button class={`toggle ${props.on ? 'on' : ''}`} onClick={() => props.onChange(!props.on)} aria-pressed={props.on}>
      <span class="toggle-text">
        <b>{props.label}</b>
        {props.sub && <small>{props.sub}</small>}
      </span>
      <span class="knob"><i /></span>
    </button>
  );
}

/** Khung trang thử: tiêu đề, linh vật, khởi động Lõi rồi mới vẽ nội dung. */
export function LabShell(props: { code: string; title: string; version: string; intro: string; children: (info: CoreInfo) => ComponentChildren }) {
  const [info, setInfo] = useState<CoreInfo | null>(null);
  const [err, setErr] = useState('');
  useEffect(() => { initCore().then(setInfo, (e) => setErr(String(e?.message ?? e))); }, []);
  return (
    <main class="wrap">
      <header class="hero">
        <img src={`${base}img/pu.svg`} alt="Pu" class="m pu" />
        <div>
          <p class="kicker">Trang thử module</p>
          <h1>{props.code} · {props.title}</h1>
          <p class="hint">{props.intro}</p>
        </div>
        <img src={`${base}img/sam.svg`} alt="Lucky" class="m sam" />
      </header>
      {err && <div class="glass card msg">❌ Không mở được kho dữ liệu: {err}</div>}
      {info && (
        <div class="glass chips">
          <span>App <b>v{APP_VERSION}</b></span>
          <span>Module <b>{props.version}</b></span>
          <span>{info.beta ? 'Bản thử' : 'Bản chính'}</span>
          <a href={`${base}`} style={{ color: 'var(--glow)' }}>← Danh sách trang thử</a>
        </div>
      )}
      {info && props.children(info)}
      <p class="foot">VietKids English · trang thử chỉ dùng dữ liệu và âm thanh giả.</p>
    </main>
  );
}

export const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
