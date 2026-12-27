// 헤드리스 Chrome 을 DevTools 프로토콜로 다루는 작은 도구 (flow.mjs · crawl.mjs 가 쓴다)
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const freePort = () => new Promise((r) => {
  const s = createServer();
  s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => r(port)); });
});

export async function launch() {
  const port = await freePort();
  const dir = mkdtempSync(join(tmpdir(), 'nov-cdp-'));
  const chrome = spawn(CHROME, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
    '--disable-component-update', '--disable-background-networking', '--disable-sync', '--disable-default-apps',
    '--disable-extensions', '--disable-breakpad', '--disk-cache-size=20000000',
    // 지나온 화면을 메모리에 남기면(뒤로 가기 캐시) 탭 하나에 170MB 씩 쌓여 탭이 죽는다
    // Chrome 은 전에 본 화면의 가장 큰 그림을 기억했다가 다음에 미리 부른다(LCPP, HTTPS 에서만). 앞 장면이 연 화면의 그림이 뒤 장면의 '처음 부른 그림'에 섞이므로 끈다
    '--disable-features=BackForwardCache,OptimizationGuideModelDownloading,OptimizationHints,Translate,MediaRouter,LCPPLazyLoadImagePreload',
    '--allow-file-access-from-files', '--force-device-scale-factor=1',
    `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, 'about:blank',
  ], { stdio: 'ignore' });

  let address;
  for (let i = 0; i < 60 && !address; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      address = list.find((x) => x.type === 'page')?.webSocketDebuggerUrl;
    } catch { /* 아직 안 떴다 */ }
    if (!address) await wait(200);
  }

  const socket = new WebSocket(address);
  await new Promise((r) => { socket.onopen = r; });
  const waiting = new Map();
  const listeners = [];
  const logs = []; // 콘솔 오류
  let id = 0;
  let view = { width: 0, height: 0 }; // size() 로 정한 화면 크기

  socket.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id) {
      const [ok, no] = waiting.get(d.id);
      waiting.delete(d.id);
      if (d.error) no(new Error(JSON.stringify(d.error))); else ok(d.result);
      return;
    }
    if (d.method === 'Inspector.targetCrashed') { // 답이 영영 안 오므로 기다리던 것을 모두 끝낸다
      waiting.forEach(([, no]) => no(new Error('탭이 죽음 (메모리·디스크를 볼 것)')));
      waiting.clear();
    }
    if (d.method === 'Runtime.exceptionThrown') logs.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
    if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') logs.push(d.params.args.map((a) => a.value || a.description).join(' '));
    listeners.forEach((f) => f(d));
  };

  const send = (method, params = {}) => new Promise((ok, no) => {
    const i = ++id;
    waiting.set(i, [ok, no]);
    socket.send(JSON.stringify({ id: i, method, params }));
  });
  for (const domain of ['Page', 'Runtime', 'Inspector']) await send(`${domain}.enable`);

  const ev = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };

  return {
    send, ev, logs,
    on(f) { listeners.push(f); return () => listeners.splice(listeners.indexOf(f), 1); }, // 이벤트 듣기. 돌려준 것을 부르면 그만 듣는다
    size(width, height, deviceScaleFactor = 1) { view = { width, height }; return send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile: true }); },
    async go(url) {
      const loaded = new Promise((r) => { listeners.push((d) => { if (d.method === 'Page.loadEventFired') r(); }); });
      await send('Page.navigate', { url });
      await loaded;
      await ev('document.fonts.ready.then(() => 1)');
    },
    async press(x, y) {
      for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
    },
    async shot(file, clip) {
      // 늘 켜 두면 왼쪽에서 256px 뒤의 조각이 그려지기 전에 찍혀 탭바의 검색 원이 통째로 빠지곤 한다 → 화면보다 긴 것을 찍을 때만 켠다
      const captureBeyondViewport = !!clip && (clip.x < 0 || clip.y < 0 || clip.x + clip.width > view.width || clip.y + clip.height > view.height);
      const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport, ...(clip ? { clip: { scale: 1, ...clip } } : {}) });
      writeFileSync(file, Buffer.from(r.data, 'base64'));
    },
    async close() {
      const ended = new Promise((r) => { chrome.once('exit', r); setTimeout(r, 3000); });
      await Promise.race([send('Browser.close').catch(() => {}), wait(1500)]);
      if (process.platform === 'win32') spawnSync('taskkill', ['/PID', String(chrome.pid), '/T', '/F'], { stdio: 'ignore' }); else chrome.kill();
      await ended;
      for (let i = 0; i < 12; i++) { // 막 끝난 Chrome 이 파일을 잡고 있을 수 있다
        try { rmSync(dir, { recursive: true, force: true }); break; } catch { await wait(200); }
      }
    },
  };
}

// 명령줄에서 --이름=값 을 읽는다
export const option = (name, fallback) => {
  const found = process.argv.find((a) => a.startsWith(`--${name}=`));
  return found ? found.slice(name.length + 3) : fallback;
};
export const names = () => process.argv.slice(2).filter((a) => !a.startsWith('-'));
// --part=0/4 면 목록을 넷으로 나눈 첫 번째만 (여러 창에서 나눠 돌릴 때)
export const share = (list) => {
  const part = option('part', '');
  if (!part) return list;
  const [i, n] = part.split('/').map(Number);
  return list.filter((_, j) => j % n === i);
};
