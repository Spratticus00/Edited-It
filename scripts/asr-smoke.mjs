// CI check: runs the app's speech worker in headless Chromium (cross-origin isolated, like the desktop app)
// on a synthesized speech clip and fails if the expected words aren't recognized.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const root = path.resolve('app');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.wav': 'audio/wav', '.onnx': 'application/octet-stream', '.txt': 'text/plain' };
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const headers = { 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp' };
  if (p === '/blank.html') { res.writeHead(200, { ...headers, 'Content-Type': 'text/html' }); return res.end('<!doctype html><title>asr test</title>'); }
  const f = path.join(root, p);
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { ...headers, 'Content-Type': types[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
}).listen(8765);

const browser = await chromium.launch();
const page = await browser.newPage();
page.on('console', m => console.log('[page]', m.text()));
await page.goto('http://localhost:8765/blank.html');
const started = Date.now();
const out = await page.evaluate(async () => {
  console.log('crossOriginIsolated: ' + self.crossOriginIsolated);
  const ab = await (await fetch('/speech.wav')).arrayBuffer();
  const buf = await new OfflineAudioContext(1, 1, 16000).decodeAudioData(ab);
  const pcm = buf.getChannelData(0).slice();
  const w = new Worker('/asr-worker.js', { type: 'module' });
  return await new Promise(r => {
    w.onmessage = e => { if (e.data.type === 'status') console.log(e.data.text); else r(e.data); };
    w.onerror = e => r({ type: 'error', message: e.message || 'worker error' });
    w.postMessage({ type: 'run', audio: pcm, language: 'en' });
  });
});
console.log(`Finished in ${((Date.now() - started) / 1000).toFixed(1)}s`);
console.log(JSON.stringify(out, null, 2));
await browser.close();
server.close();
if (out.type !== 'done' || !/beach/i.test(out.text) || !(out.chunks || []).length) { console.error('Speech test FAILED'); process.exit(1); }
console.log('Speech test passed');
