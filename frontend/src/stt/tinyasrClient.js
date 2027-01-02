import { SILERO_VAD_URL, TINYASR_BASE_URL, findPackForLanguage } from './tinyasrCatalog';

const WORKLET_CODE = `
class TinyAsrPcmProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.ratio = sampleRate / 16000;
    this.t = 0;
    this.prevRaw = 0;
    this.prevFiltered = 0;
    this.out = [];
  }
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (!ch || !ch.length) return true;
    const r = this.ratio;
    const n = ch.length;
    const filtered = new Float32Array(n);
    for (let j = 0; j < n; j++) {
      const a = j > 0 ? ch[j - 1] : this.prevRaw;
      const b = ch[j];
      const d = j + 1 < n ? ch[j + 1] : ch[j];
      filtered[j] = r >= 2 ? (a + b + d) / 3 : b;
    }
    let t = this.t;
    while (t < n - 1) {
      const k = Math.floor(t);
      const frac = t - k;
      const a = k < 0 ? this.prevFiltered : filtered[k];
      this.out.push(a + (filtered[k + 1] - a) * frac);
      t += r;
    }
    this.t = t - n;
    this.prevRaw = ch[n - 1];
    this.prevFiltered = filtered[n - 1];
    if (this.out.length >= 640) {
      const chunk = Float32Array.from(this.out);
      this.out = [];
      this.port.postMessage(chunk, [chunk.buffer]);
    }
    return true;
  }
}
registerProcessor('tinyasr-pcm-processor', TinyAsrPcmProcessor);
`;

function formatWords(words) {
  if (!words || !words.length) return '';
  let text = '';
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (w.text === '\n' || w.text === '\n\n') {
      text += w.text;
      continue;
    }
    if (text && !text.endsWith('\n') && !w.join) {
      text += ' ';
    }
    text += w.text;
  }
  return text.trim();
}

export class TinyAsrBrowserClient {
  constructor() {
    this.worker = null;
    this.stream = null;
    this.audioCtx = null;
    this.workletUrl = null;
    this.committedWords = [];
    this.openWords = [];
    this.tailWords = [];
    this.sttStartPerf = 0;
    this.callbacks = {};
    this._stopResolver = null;
    this._stopRejecter = null;
  }

  _ensureWorker() {
    if (this.worker) return this.worker;
    this.worker = new Worker('/workers/tinyasrWorker.js');
    this.worker.onmessage = (ev) => this._onWorkerMessage(ev.data);
    this.worker.onerror = (err) => {
      if (this.callbacks.onError) {
        this.callbacks.onError(new Error(err.message || 'TinyASR worker error'));
      }
      if (this._stopRejecter) {
        this._stopRejecter(new Error(err.message || 'TinyASR worker error'));
        this._stopResolver = null;
        this._stopRejecter = null;
      }
    };
    return this.worker;
  }

  _applyEvents(events) {
    if (!events || !events.length) return;
    for (const ev of events) {
      if (ev.type === 'commit') {
        this.committedWords.push(...(ev.words || []));
        this.openWords = [];
        this.tailWords = [];
      } else if (ev.type === 'replace') {
        this.committedWords = ev.words || [];
        this.openWords = [];
        this.tailWords = [];
      } else if (ev.type === 'partial') {
        this.openWords = ev.open || [];
        this.tailWords = ev.tail || [];
      }
    }
    if (this.callbacks.onTranscriptUpdate) {
      const committedText = formatWords(this.committedWords);
      const partialText = formatWords([...this.openWords, ...this.tailWords]);
      const fullText = [committedText, partialText].filter(Boolean).join(' ').trim();
      this.callbacks.onTranscriptUpdate({
        committedText,
        partialText,
        fullText,
      });
    }
  }

  _onWorkerMessage(msg) {
    if (msg.type === 'download-progress') {
      this.callbacks.onDownloadProgress?.(msg);
    } else if (msg.type === 'status') {
      this.callbacks.onStatus?.(msg.text);
    } else if (msg.type === 'started') {
      this.callbacks.onStarted?.(msg);
    } else if (msg.type === 'events') {
      this._applyEvents(msg.events);
    } else if (msg.type === 'stopped') {
      this._applyEvents(msg.events);
      const finalText = formatWords(this.committedWords) || formatWords([...this.openWords, ...this.tailWords]);
      const sttMs = this.sttStartPerf ? performance.now() - this.sttStartPerf : 0;
      if (this._stopResolver) {
        this._stopResolver({ transcript: finalText, sttMs, modelFreed: !!msg.modelFreed });
        this._stopResolver = null;
        this._stopRejecter = null;
      }
    } else if (msg.type === 'cache-summary') {
      this._cacheResolver?.(msg.summary || []);
      this._cacheResolver = null;
    } else if (msg.type === 'cache-cleared') {
      this._clearResolver?.();
      this._clearResolver = null;
    } else if (msg.type === 'error') {
      const err = new Error(msg.message || 'TinyASR WASM error');
      this.callbacks.onError?.(err);
      this._startRejecter?.(err);
      this._startResolver = null;
      this._startRejecter = null;
      this._stopRejecter?.(err);
      this._stopResolver = null;
      this._stopRejecter = null;
    }
  }

  async startRecording({ lang = 'hi', freeAfterStop = true, onDownloadProgress, onStatus, onTranscriptUpdate, onError }) {
    this.committedWords = [];
    this.openWords = [];
    this.tailWords = [];
    this.callbacks = { onDownloadProgress, onStatus, onTranscriptUpdate, onError };

    const pack = findPackForLanguage(lang);
    const worker = this._ensureWorker();

    // 1. Load model & start TinyASR session first (prompts download on first use)
    await new Promise((resolve, reject) => {
      this._startResolver = resolve;
      this._startRejecter = reject;
      const origStarted = this.callbacks.onStarted;
      this.callbacks.onStarted = (info) => {
        origStarted?.(info);
        this._startResolver = null;
        this._startRejecter = null;
        resolve(info);
      };
      worker.postMessage({
        type: 'start',
        file: pack.file,
        url: `${TINYASR_BASE_URL}/${pack.file}`,
        mb: pack.mb,
        vadUrl: SILERO_VAD_URL,
        lang,
        freeAfterStop,
      });
    });

    // 2. Open microphone and stream 16 kHz mono Float32 chunks into WASM worker
    let stream;
    try {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      }
      const audioCtx = new AudioContext();
      const blob = new Blob([WORKLET_CODE], { type: 'text/javascript' });
      const workletUrl = URL.createObjectURL(blob);
      await audioCtx.audioWorklet.addModule(workletUrl);

      const src = audioCtx.createMediaStreamSource(stream);
      const node = new AudioWorkletNode(audioCtx, 'tinyasr-pcm-processor');
      node.port.onmessage = (ev) => {
        const pcm = ev.data;
        worker.postMessage({ type: 'audio', pcm }, [pcm.buffer]);
      };
      src.connect(node);
      if (audioCtx.state === 'suspended') {
        await audioCtx.resume();
      }

      this.stream = stream;
      this.audioCtx = audioCtx;
      this.workletUrl = workletUrl;
      this.sttStartPerf = performance.now();
    } catch (err) {
      if (stream) stream.getTracks().forEach((t) => t.stop());
      worker.postMessage({ type: 'stop' });
      throw err;
    }
  }

  async stopRecording() {
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.audioCtx) {
      await this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
    if (this.workletUrl) {
      URL.revokeObjectURL(this.workletUrl);
      this.workletUrl = null;
    }

    const worker = this._ensureWorker();
    return new Promise((resolve, reject) => {
      this._stopResolver = resolve;
      this._stopRejecter = reject;
      worker.postMessage({ type: 'stop' });
    });
  }

  async getCacheSummary() {
    const worker = this._ensureWorker();
    return new Promise((resolve) => {
      this._cacheResolver = resolve;
      worker.postMessage({ type: 'cache-summary' });
    });
  }

  async clearCache() {
    const worker = this._ensureWorker();
    return new Promise((resolve) => {
      this._clearResolver = resolve;
      worker.postMessage({ type: 'clear-cache' });
    });
  }

  dispose() {
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
    if (this.workletUrl) {
      URL.revokeObjectURL(this.workletUrl);
      this.workletUrl = null;
    }
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
  }
}
