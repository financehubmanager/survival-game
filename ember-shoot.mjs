// Headless-Chrome screenshot + playtest driver for EMBERFALL.
// Pure Node (global WebSocket, no npm deps) driving Chrome over CDP.
// Usage:
//   node ember-shoot.mjs shot <name> <query> <out.jpg>   — one staged shot
//   node ember-shoot.mjs all                              — all 4 shots from shots.json
//   node ember-shoot.mjs playtest <out.jpg>               — live game: start, walk, gather, craft
// Chrome: Playwright's chromium. Serves game/ on http://localhost:8080
// (start `node serve.ts --port 8080` in the repo first).
import { spawn } from 'node:child_process';
import { writeFileSync, readFileSync, rmSync } from 'node:fs';

const CHROME = '/home/hatch/.cache/ms-playwright/chromium-1254/chrome-linux64/chrome';
const PORT = 9224;
const BASE = 'http://localhost:8080';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function httpJson(path, method = 'GET') {
  const res = await fetch(`http://127.0.0.1:${PORT}${path}`, { method, signal: AbortSignal.timeout(8000) });
  return res.json();
}

async function launchChrome() {
  rmSync('/tmp/emberfall-prof', { recursive: true, force: true });
  const proc = spawn(CHROME, [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
    '--window-size=1280,720', `--remote-debugging-port=${PORT}`,
    '--user-data-dir=/tmp/emberfall-prof', 'about:blank',
  ], { stdio: 'ignore', detached: true });
  for (let i = 0; i < 40; i += 1) {
    try {
      await httpJson('/json/version');
      return proc;
    } catch { await sleep(250); }
  }
  throw new Error('chrome did not open its devtools port');
}

class CDP {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.events = [];
    ws.onmessage = (msg) => {
      const data = JSON.parse(msg.data);
      if (data.id !== undefined && this.pending.has(data.id)) {
        const { resolve, reject } = this.pending.get(data.id);
        this.pending.delete(data.id);
        if (data.error) reject(new Error(JSON.stringify(data.error)));
        else resolve(data.result);
      } else if (data.method) {
        this.events.push(data);
      }
    };
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expression) {
    const r = await this.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r?.exceptionDetails) throw new Error(r.exceptionDetails.text + ': ' + (r.exceptionDetails.exception?.description ?? ''));
    return r?.result?.value;
  }
}

async function newTab(url) {
  let target;
  try {
    target = await httpJson(`/json/new?${encodeURIComponent(url)}`, 'PUT');
  } catch {
    target = await httpJson(`/json/new?${encodeURIComponent(url)}`, 'GET');
  }
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
    setTimeout(() => reject(new Error('ws timeout')), 8000);
  });
  return new CDP(ws);
}

async function capture(cdp, outPath) {
  const shot = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
  writeFileSync(outPath, Buffer.from(shot.data, 'base64'));
}

async function waitReady(cdp, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await cdp.eval('window.__shotReady === true')) return true;
    await sleep(100);
  }
  return false;
}

function report(cdp, label) {
  const errors = [];
  const requests = new Set();
  for (const e of cdp.events) {
    if (e.method === 'Runtime.exceptionThrown') {
      errors.push(e.params?.exceptionDetails?.text + ': ' + (e.params?.exceptionDetails?.exception?.description ?? ''));
    }
    if (e.method === 'Runtime.consoleAPICalled' && e.params?.type === 'error') {
      errors.push(e.params.args.map((a) => a.value ?? a.description ?? '').join(' '));
    }
    if (e.method === 'Network.requestWillBeSent') requests.add(e.params.request.url);
    if (e.method === 'Network.loadingFailed') errors.push('request failed: ' + e.params.errorText);
  }
  const external = [...requests].filter((u) => !u.startsWith('http://localhost:8080') && !u.startsWith('data:') && !u.startsWith('chrome'));
  console.log(`[${label}] console errors: ${errors.length}, requests: ${requests.size}, external: ${external.length}`);
  for (const err of errors) console.log('  ERROR:', err);
  for (const url of external) console.log('  EXTERNAL:', url);
  return { errors, external, requests: [...requests] };
}

async function shootOne(name, query, out) {
  const chrome = await launchChrome();
  try {
    const cdp = await newTab(`${BASE}/${query}`);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Network.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Page.navigate', { url: `${BASE}/${query}` });
    const ready = await waitReady(cdp);
    if (!ready) throw new Error(`shot ${name} never set __shotReady`);
    await sleep(150);
    await capture(cdp, out);
    report(cdp, name);
    console.log(`wrote ${out}`);
  } finally {
    try { process.kill(-chrome.pid, 'SIGKILL'); } catch {}
  }
}

async function playtest(out) {
  const chrome = await launchChrome();
  try {
    const cdp = await newTab(`${BASE}/?seed=7`);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Network.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Page.navigate', { url: `${BASE}/?seed=7` });
    await sleep(1200);
    const key = async (type, code, keyName) => {
      await cdp.send('Input.dispatchKeyEvent', { type, code, key: keyName, windowsVirtualKeyCode: 0 });
    };
    const state = async () => cdp.eval(`JSON.stringify(window.__game)`);
    console.log('title:', await state());
    // Start the game (Space).
    await key('keyDown', 'Space', ' ');
    await key('keyUp', 'Space', ' ');
    await sleep(500);
    console.log('started:', await state());
    // Walk toward the nearest tree: hold D + S for a bit, then gather with E.
    await key('keyDown', 'KeyD', 'd');
    await sleep(900);
    await key('keyUp', 'KeyD', 'd');
    await key('keyDown', 'KeyS', 's');
    await sleep(600);
    await key('keyUp', 'KeyS', 's');
    // Hold E to gather whatever is near for 3 seconds.
    await key('keyDown', 'KeyE', 'e');
    await sleep(3000);
    await key('keyUp', 'KeyE', 'e');
    console.log('after gather:', await state());
    // Open the crafting panel.
    await key('keyDown', 'KeyC', 'c');
    await key('keyUp', 'KeyC', 'c');
    await sleep(400);
    await capture(cdp, out);
    console.log('craft panel:', await state());
    const r = report(cdp, 'playtest');
    console.log(`wrote ${out}`);
    if (r.errors.length > 0 || r.external.length > 0) process.exitCode = 1;
  } finally {
    try { process.kill(-chrome.pid, 'SIGKILL'); } catch {}
  }
}

const mode = process.argv[2];
if (mode === 'shot') {
  await shootOne(process.argv[3], process.argv[4], process.argv[5]);
} else if (mode === 'all') {
  const shots = JSON.parse(readFileSync(new URL('./shots.json', import.meta.url), 'utf8'));
  for (const s of shots) {
    await shootOne(s.name, s.query, `screenshots/${s.name}`);
  }
} else if (mode === 'playtest') {
  await playtest(process.argv[3] ?? '/tmp/emberfall-playtest.jpg');
} else {
  console.log('usage: node ember-shoot.mjs shot <name> <query> <out> | all | playtest [out]');
  process.exit(2);
}
