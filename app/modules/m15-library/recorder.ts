/** Thu giọng bé để bé nghe lại (mục 16). Bản thu chỉ nằm trong bộ nhớ đang chạy: không lưu vào máy, không gửi đi đâu. */
export interface Take {
  /** Dừng thu; trả về địa chỉ blob: để phát lại, null nếu máy không thu được. */
  stop(): Promise<string | null>;
}

export function startTake(): Take {
  let rec: MediaRecorder | null = null;
  let stopped = false;
  const chunks: Blob[] = [];
  const ready = (async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') return;
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const off = () => stream.getTracks().forEach((t) => t.stop());
    // Con đọc xong trước khi micro kịp mở (đang hỏi quyền): tắt ngay.
    if (stopped) return off();
    try {
      const r = new MediaRecorder(stream);
      r.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      r.addEventListener('stop', off);
      r.start();
      rec = r;
    } catch { off(); }
  })().catch(() => {});
  return {
    async stop() {
      stopped = true;
      const r = rec as MediaRecorder | null;
      if (!r) { void ready; return null; }
      if (r.state !== 'inactive') await new Promise((done) => { r.addEventListener('stop', done, { once: true }); r.stop(); });
      return chunks.length ? URL.createObjectURL(new Blob(chunks, { type: r.mimeType })) : null;
    },
  };
}
