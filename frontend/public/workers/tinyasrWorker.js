/*
 * Ultra-lean TinyASR Web Worker:
 * - Single-threaded SIMD128 WASM (tinyasr-relaxed.wasm with tinyasr.wasm fallback)
 * - Caches gzipped models in IndexedDB (capped at MAX_CACHED_PACKS = 2)
 * - Keeps at most 1 ASR model loaded in WASM RAM and frees it when requested
 */

const DB_NAME = 'tinyasr-lean-cache';
const STORE_NAME = 'models';
const MAX_CACHED_PACKS = 2; // Keep at most 2 ASR packs (~60-75 MiB) + VAD (~1.85 MiB) on client disk

let ex = null;
let memBuf = null;
let vadBytes = null;
let activeModelPtr = 0;
let activeModelFile = null;
let activeSessionPtr = 0;
let freeAfterStop = true;

const textDecoder = new TextDecoder();
const textEncoder = new TextEncoder();

function mem() {
  return new Uint8Array(memBuf.buffer);
}

function readCString(ptr) {
  if (!ptr) return '';
  const bytes = mem();
  let end = ptr;
  while (bytes[end]) end++;
  return textDecoder.decode(bytes.subarray(ptr, end));
}

function allocBytes(uint8) {
  const ptr = ex.tinyasr_alloc(uint8.length);
  mem().set(uint8, ptr);
  return [ptr, uint8.length];
}

function allocCString(str) {
  return allocBytes(textEncoder.encode(str + '\0'));
}

function freeBuf([ptr, len]) {
  if (ptr) ex.tinyasr_dealloc(ptr, len);
}

function withPcm(float32Audio, fn) {
  const byteLen = float32Audio.length * 4;
  const ptr = ex.tinyasr_alloc(byteLen);
  new Float32Array(memBuf.buffer, ptr, float32Audio.length).set(float32Audio);
  try {
    return fn(ptr, float32Audio.length);
  } finally {
    ex.tinyasr_dealloc(ptr, byteLen);
  }
}

async function gunzip(arrayBuffer) {
  const head = new Uint8Array(arrayBuffer, 0, Math.min(2, arrayBuffer.byteLength));
  if (head.length >= 2 && head[0] === 0x1f && head[1] === 0x8b) {
    return new Response(
      new Blob([arrayBuffer]).stream().pipeThrough(new DecompressionStream('gzip'))
    ).arrayBuffer();
  }
  return arrayBuffer;
}

function openCacheDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGet(key) {
  const db = await openCacheDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(key);
    req.onsuccess = () => {
      const entry = req.result;
      if (entry) {
        entry.lastUsed = Date.now();
        store.put(entry);
      }
      resolve(entry ? entry.data : null);
    };
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}

async function idbPut(key, data, isHelper = false) {
  const db = await openCacheDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put({ key, data, isHelper, lastUsed: Date.now() });

    // Enforce strict LRU disk cap for ASR language packs
    const allReq = store.getAll();
    allReq.onsuccess = () => {
      const packs = (allReq.result || [])
        .filter((item) => !item.isHelper)
        .sort((a, b) => (a.lastUsed || 0) - (b.lastUsed || 0));
      while (packs.length > MAX_CACHED_PACKS) {
        const oldest = packs.shift();
        if (oldest && oldest.key !== key) {
          store.delete(oldest.key);
        }
      }
    };
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

async function idbListSummary() {
  const db = await openCacheDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();
    req.onsuccess = () => {
      const rows = (req.result || []).map((item) => ({
        key: item.key,
        bytes: item.data ? item.data.byteLength : 0,
        isHelper: !!item.isHelper,
        lastUsed: item.lastUsed || 0,
      }));
      resolve(rows);
    };
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}

async function idbClearAll() {
  const db = await openCacheDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).clear();
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

async function fetchGzWithCache(key, url, expectedMb, isHelper = false) {
  try {
    const cached = await idbGet(key);
    if (cached) {
      return cached;
    }
  } catch (err) {
    console.warn('IndexedDB read skipped:', err);
  }

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${key}: HTTP ${response.status}`);
  }

  const total = Number(response.headers.get('content-length')) || Math.round((expectedMb || 35) * 1024 * 1024);
  const reader = response.body.getReader();
  const chunks = [];
  let loaded = 0;

  postMessage({ type: 'download-progress', file: key, loaded: 0, total });
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    loaded += value.length;
    postMessage({ type: 'download-progress', file: key, loaded, total });
  }

  const gzBuffer = await new Blob(chunks).arrayBuffer();
  try {
    await idbPut(key, gzBuffer, isHelper);
  } catch (err) {
    console.warn('IndexedDB write skipped:', err);
  }
  return gzBuffer;
}

async function initWasm() {
  if (ex) return;
  const imports = { env: { now: () => performance.now() / 1000 } };
  let wasmBytes = null;
  for (const candidate of ['/wasm/tinyasr-relaxed.wasm', '/wasm/tinyasr.wasm']) {
    try {
      const res = await fetch(candidate);
      if (!res.ok) continue;
      const bytes = await res.arrayBuffer();
      const mod = await WebAssembly.compile(bytes);
      const inst = new WebAssembly.Instance(mod, imports);
      ex = inst.exports;
      memBuf = ex.memory;
      wasmBytes = bytes;
      break;
    } catch (err) {
      console.warn(`WASM load attempt failed for ${candidate}:`, err);
    }
  }
  if (!ex || !wasmBytes) {
    throw new Error('Could not initialize TinyASR WebAssembly runtime in this browser.');
  }
}

function unloadActiveModel() {
  if (activeSessionPtr) {
    ex.tinyasr_session_free(activeSessionPtr);
    activeSessionPtr = 0;
  }
  if (activeModelPtr) {
    ex.tinyasr_free(activeModelPtr);
    activeModelPtr = 0;
    activeModelFile = null;
  }
}

async function ensureModelLoaded(file, url, mb, vadUrl) {
  await initWasm();
  if (!vadBytes) {
    postMessage({ type: 'status', text: 'Downloading Silero VAD (~1.85 MiB)...' });
    const vadGz = await fetchGzWithCache('silero_vad.onnx.gz', vadUrl, 1.85, true);
    vadBytes = new Uint8Array(await gunzip(vadGz));
  }

  if (activeModelPtr && activeModelFile === file) {
    return;
  }

  // Free previous pack immediately to keep browser tab RAM minimal (~105-125 MiB)
  unloadActiveModel();

  postMessage({ type: 'status', text: `Loading ${file} (${mb} MiB)...` });
  const packGz = await fetchGzWithCache(file, url, mb, false);
  postMessage({ type: 'status', text: 'Decompressing speech model into WASM...' });
  const packRaw = new Uint8Array(await gunzip(packGz));

  const a = allocBytes(packRaw);
  const v = allocBytes(vadBytes);
  const errPtr = ex.tinyasr_alloc(512);
  mem()[errPtr] = 0;

  const modelPtr = ex.tinyasr_load(a[0], a[1], v[0], v[1], errPtr, 512);
  freeBuf(a);
  freeBuf(v);
  const errMsg = readCString(errPtr);
  ex.tinyasr_dealloc(errPtr, 512);

  if (!modelPtr) {
    throw new Error(errMsg || `Failed to load TinyASR model ${file}`);
  }

  activeModelPtr = modelPtr;
  activeModelFile = file;
}

function createSession(langCode) {
  const l = allocCString(langCode);
  const errPtr = ex.tinyasr_alloc(512);
  mem()[errPtr] = 0;
  // beam=0 uses library default (4) for accurate second-pass committed words
  const s = ex.tinyasr_session_new(activeModelPtr, l[0], ex.tinyasr_clock(), 0, 0, errPtr, 512);
  const errMsg = readCString(errPtr);
  freeBuf(l);
  ex.tinyasr_dealloc(errPtr, 512);
  if (!s) {
    throw new Error(errMsg || `Failed to start session for language '${langCode}'`);
  }
  return s;
}

self.onmessage = async (ev) => {
  const msg = ev.data;
  try {
    if (msg.type === 'start') {
      freeAfterStop = msg.freeAfterStop !== false;
      const t0 = performance.now();
      await ensureModelLoaded(msg.file, msg.url, msg.mb, msg.vadUrl);
      if (activeSessionPtr) {
        ex.tinyasr_session_free(activeSessionPtr);
        activeSessionPtr = 0;
      }
      activeSessionPtr = createSession(msg.lang);
      postMessage({
        type: 'started',
        file: msg.file,
        lang: msg.lang,
        loadMs: performance.now() - t0,
      });
    } else if (msg.type === 'audio') {
      if (!activeSessionPtr || !msg.pcm) return;
      const jsonStr = withPcm(msg.pcm, (ptr, len) =>
        readCString(ex.tinyasr_session_push(activeSessionPtr, ptr, len))
      );
      if (jsonStr) {
        postMessage({ type: 'events', events: JSON.parse(jsonStr) });
      }
    } else if (msg.type === 'stop') {
      let events = [];
      if (activeSessionPtr) {
        const jsonStr = readCString(ex.tinyasr_session_finish(activeSessionPtr));
        if (jsonStr) events = JSON.parse(jsonStr);
        ex.tinyasr_session_free(activeSessionPtr);
        activeSessionPtr = 0;
      }
      if (freeAfterStop) {
        unloadActiveModel();
      }
      postMessage({ type: 'stopped', events, modelFreed: freeAfterStop });
    } else if (msg.type === 'free') {
      unloadActiveModel();
      postMessage({ type: 'freed' });
    } else if (msg.type === 'cache-summary') {
      const summary = await idbListSummary();
      postMessage({ type: 'cache-summary', summary });
    } else if (msg.type === 'clear-cache') {
      unloadActiveModel();
      await idbClearAll();
      postMessage({ type: 'cache-cleared' });
    }
  } catch (err) {
    postMessage({ type: 'error', message: String((err && err.message) || err) });
  }
};
