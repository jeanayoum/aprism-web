// v7 관제(main-v7.html) 오른쪽 로봇 패널(.right-panel)을 그려진 그대로 떠서 v8 GUI 스터디 왼쪽 패널에 씀(11/30 → 12/01)
//   쓰는 법: 저장소 루트에서 정적 서버(예: python -m http.server 8821)를 켠 뒤  node tools/export-v7-robot-panel.mjs [http://localhost:8821]
//   결과: assets/js/safety-v8-study-robot.js  (window.SV8S_ROBOT = { html, defs })
//   v7 패널을 고치면 다시 뽑는다. 패널 안 값(Robot 01 · 웨이포인트 7/20 · 이동 중 35%)은 main-v7 시연 값 그대로
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const base = process.argv[2] || 'http://localhost:8821';
const out = path.join(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', 'assets', 'js', 'safety-v8-study-robot.js');
const chrome = ['C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => fs.existsSync(p));
const port = 9700 + Math.floor(Math.random() * 40);
const ud = fs.mkdtempSync(path.join(os.tmpdir(), 'v7rp-'));
spawn(chrome, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${port}`, `--user-data-dir=${ud}`, '--window-size=1920,1080', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ws;
for (let i = 0; i < 50; i++) { try { const l = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); const p = l.find(x => x.type === 'page'); if (p) { ws = p.webSocketDebuggerUrl; break; } } catch (e) {} await sleep(300); }
const sock = new WebSocket(ws); await new Promise(r => sock.onopen = r);
let id = 0; const pend = new Map();
sock.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d.result || d.error); pend.delete(d.id); } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: base + '/screens/main-v7.html' });
await sleep(6000);
const expr = `(() => {
  const p = document.querySelector('.right-panel'); if (!p) return null;
  const html = p.outerHTML;
  const ids = new Set(); html.replace(/url\\(#([^)]+)\\)|href="#([^"]+)"/g, (m, a, b) => { ids.add(a || b); return m; });
  const svgs = new Set(); ids.forEach(i => { const e = document.getElementById(i); if (!e) return; const s = e.closest('svg'); if (s && !p.contains(s)) svgs.add(s); });
  return JSON.stringify({ html, defs: [...svgs].map(s => s.outerHTML).join('') });
})()`;
const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
const v = r.result && r.result.value;
if (!v) { console.error('패널을 찾지 못함'); process.exit(1); }
fs.writeFileSync(out, '/* 자동 생성(tools/export-v7-robot-panel.mjs) — 손으로 고치지 말 것. v7 관제 오른쪽 로봇 패널을 그려진 그대로 뜬 것 */\nwindow.SV8S_ROBOT = ' + v + ';\n');
console.log('ok', out, Math.round(fs.statSync(out).size / 1024) + 'KB');
await send('Browser.close').catch(() => {}); process.exit(0);
