// Measures real speed in a private Chrome window that nobody sees: node tools/measure.mjs intel|rtx [address] [width]x[height]
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const [chip = 'intel', address = 'http://localhost:5178/', size = '1920x1080'] = process.argv.slice(2), [w, h] = size.split('x').map(Number);
const profile = mkdtempSync(join(tmpdir(), 'p6-measure-')), port = chip === 'rtx' ? 9341 : 9342;
const chrome = spawn(process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, `--window-size=${w},${h}`, '--no-first-run', '--disable-extensions', '--mute-audio', '--disable-gpu-vsync', '--disable-frame-rate-limit', ...(chip === 'rtx' ? ['--force_high_performance_gpu'] : ['--force_low_power_gpu']), 'about:blank'], { stdio: 'ignore' });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const errors = [];
try {
  let pages; for (let i = 0; i < 60 && !pages?.length; i++) { await wait(250); pages = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json()).then((l) => l.filter((p) => p.type === 'page')).catch(() => undefined); }
  const socket = new WebSocket(pages[0].webSocketDebuggerUrl); await new Promise((r) => (socket.onopen = r));
  let id = 0; const asked = new Map();
  socket.onmessage = ({ data }) => { const m = JSON.parse(data); if (m.id) { asked.get(m.id)?.(m); asked.delete(m.id); } else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text); else if (m.method === 'Runtime.consoleAPICalled' && /error|warn/.test(m.params.type)) errors.push(`${m.params.type}: ${m.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 300)}`); };
  const send = (method, params = {}) => new Promise((r) => { asked.set(++id, r); socket.send(JSON.stringify({ id, method, params })); });
  const run = async (expression) => { const { result } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description); return result.result.value; };
  await send('Runtime.enable'); await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  const began = Date.now(); await send('Page.navigate', { url: address });
  for (let i = 0; i < 200; i++) { await wait(100); if (await run('!!(window.p6?.actor && !document.querySelector("#gate"))').catch(() => false)) break; }
  const loaded = Date.now() - began;
  // Finishing the draw calls on the graphics chip is part of the frame, so the clock waits for it.
  // The first frames only empty the queue that built up while nothing was being measured.
  const measure = (seconds) => run(`new Promise((done) => { const gl = p6.renderer.getContext(), px = new Uint8Array(4), took = []; let skip = 4, last, end; const tick = () => { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const now = performance.now(); if (skip-- > 0) { last = now; end = now + ${seconds * 1000}; return requestAnimationFrame(tick); } took.push(now - last); last = now; if (now < end) requestAnimationFrame(tick); else { took.sort((a, b) => a - b); const at = (s) => +took[Math.floor(took.length * s)].toFixed(1); done({ usual: at(.5), slowest5: at(.95), perSecond: Math.round(1000 / at(.5)), triangles: p6.renderer.info.render.triangles, calls: p6.renderer.info.render.calls, step: p6.quality.step.name + ' ' + p6.quality.step.sharp }); } }; requestAnimationFrame(tick); })`);
  const report = { chip: await run('p6.quality.chip'), size, loadedIn: `${(loaded / 1000).toFixed(1)} s`, scenes: {} };
  report.scenes['arrival walk'] = await measure(3);
  await run('p6.scroll.glide(2, true)'); await wait(700); report.scenes['close to the helmet'] = await measure(3);
  const moves = await run('p6.actor.moves.filter((m) => m.layer === "upper" || m.layer === "body").map((m) => m.id)');
  await run(`p6.scroll.glide(3, true); p6.actor.act("${moves[0]}")`); await wait(900); report.scenes[moves[0]] = await measure(1.6);
  await run('p6.scroll.glide(5, true)'); await wait(1800); if (moves[1]) { await run(`p6.actor.act("${moves[1]}")`); await wait(1000); report.scenes[moves[1]] = await measure(1.2); }
  await wait(1500); await run('p6.actor.flies ? p6.actor.fly() : p6.actor.act("climb")'); await wait(2500); report.scenes['flight or climb'] = await measure(4);
  const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 80 }); if (process.env.SHOT) writeFileSync(process.env.SHOT, Buffer.from(shot.result.data, 'base64'));
  report.memory = `${Math.round((await run('performance.memory.usedJSHeapSize')) / 1e6)} MB of page memory`; report.errors = errors;
  console.log(JSON.stringify(report, null, 1));
  await send('Browser.close').catch(() => {});
} finally { await wait(400); chrome.kill(); await wait(600); rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); }
