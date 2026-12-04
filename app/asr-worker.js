// On-device speech recognition for auto-captions (Whisper base, run with transformers.js + ONNX Runtime WebAssembly).
// The library and model are bundled with the app at build time, so nothing is downloaded or uploaded while it runs.
let lib = null, asr = null;
const here = p => new URL(p, self.location.href).href;

async function loadLib() {
  if (lib) return lib;
  const candidates = ['transformers.web.min.js', 'transformers.min.js', 'transformers.web.js', 'transformers.js', 'transformers.min.mjs', 'transformers.mjs'];
  let lastErr = null;
  for (const name of candidates) {
    try { const m = await import(here('./vendor/transformers/' + name)); if (m && m.pipeline) { lib = m; break; } }
    catch (e) { lastErr = e; }
  }
  if (!lib) throw new Error('The speech library is missing from this build (' + (lastErr && lastErr.message) + ').');
  const env = lib.env;
  env.allowRemoteModels = false;
  env.allowLocalModels = true;
  env.localModelPath = here('./models/');
  env.useBrowserCache = false;
  if (env.backends && env.backends.onnx && env.backends.onnx.wasm) {
    env.backends.onnx.wasm.wasmPaths = here('./vendor/transformers/');
    env.backends.onnx.wasm.numThreads = self.crossOriginIsolated ? Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1)) : 1;
  }
  return lib;
}

self.onmessage = async (e) => {
  const d = e.data;
  if (!d || d.type !== 'run') return;
  try {
    const T = await loadLib();
    if (!asr) {
      self.postMessage({ type: 'status', text: 'Loading the speech model…' });
      asr = await T.pipeline('automatic-speech-recognition', 'Xenova/whisper-base', {
        dtype: 'q8',
        device: 'wasm',
        progress_callback: (p) => {
          if (p && p.status === 'progress' && p.file && /\.onnx$/.test(p.file)) self.postMessage({ type: 'status', text: `Loading the speech model… ${Math.round(p.progress || 0)}%` });
        }
      });
    }
    self.postMessage({ type: 'status', text: 'Listening for speech…' });
    const opts = { chunk_length_s: 30, stride_length_s: 5, return_timestamps: true, task: 'transcribe' };
    if (d.language) opts.language = d.language;
    const out = await asr(d.audio, opts);
    self.postMessage({ type: 'done', text: out.text || '', chunks: out.chunks || [] });
  } catch (err) {
    self.postMessage({ type: 'error', message: String((err && err.message) || err) });
  }
};
