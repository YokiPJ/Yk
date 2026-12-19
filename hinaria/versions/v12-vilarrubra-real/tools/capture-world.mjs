import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const URL = process.env.HINARIA_URL || 'http://localhost:8081/';
const OUT = process.argv[2] || 'prints_mapa';
const PORT = 9223;
const PROFILE = join('.tmp_chrome_prof_' + process.pid);

mkdirSync(OUT, { recursive: true });
mkdirSync(PROFILE, { recursive: true });

const SPOTS = [
  ['01_praca_do_sol', 34, 35, 0],
  ['02_cais_lanternas', 51, 34, -0.35],
  ['03_cidadela_palacio', 34, 15, 0],
  ['04_jardim_yoki', 14, 15, 0],
  ['05_ferraria_bram', 40, 29, 0],
  ['06_ponte_velha', 73, 55, 0.2],
  ['07_lagoa_floresta', 53, 90, 0],
  ['08_ruinas_ardu', 90, 52, 0],
  ['09_caverna_sombria', 97, 95, 0],
  ['10_costa_nacar_farol', 63, 119, 0],
  ['11_costa_nacar_ilha', 54, 145, 0],
  ['12_bosque_ambar', 119, 56, 0],
  ['13_coroa_geada', 131, 86, 0],
  ['14_areias_ilyr', 96, 126, 0],
  ['15_caldeira_veu', 134, 129, 0],
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  '--headless=new',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${PROFILE}`,
  '--window-size=1280,720',
  '--enable-webgl',
  '--ignore-gpu-blocklist',
  '--use-gl=angle',
  '--use-angle=swiftshader-webgl',
  '--enable-unsafe-swiftshader',
  '--no-first-run',
  '--no-default-browser-check',
  URL,
], { stdio: 'ignore' });

async function getWsUrl() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json`);
      const list = await res.json();
      const page = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
      if (page) return page.webSocketDebuggerUrl;
    } catch {}
    await sleep(200);
  }
  throw new Error('Chrome DevTools não respondeu');
}

async function run() {
  const wsUrl = await getWsUrl();
  const ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

  let id = 0;
  const pending = new Map();
  const logs = [];

  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { res, rej } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) rej(new Error(msg.error.message));
      else res(msg.result);
    } else if (msg.method === 'Runtime.consoleAPICalled') {
      const text = msg.params.args.map((a) => a.value ?? a.description ?? '').join(' ');
      if (msg.params.type === 'error' || msg.params.type === 'warning') {
        logs.push(`[${msg.params.type}] ${text}`);
      }
    } else if (msg.method === 'Runtime.exceptionThrown') {
      logs.push(`[exception] ${msg.params.exceptionDetails.text}`);
    }
  };

  const send = (method, params = {}) => new Promise((res, rej) => {
    const cur = ++id;
    pending.set(cur, { res, rej });
    ws.send(JSON.stringify({ id: cur, method, params }));
  });

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });

  // Wait for gameState.P to exist
  for (let i = 0; i < 60; i++) {
    const r = await send('Runtime.evaluate', { expression: 'Boolean(window.gameState && window.gameState.P && window.gameState.renderer)', returnByValue: true });
    if (r.result?.value) break;
    await sleep(250);
  }

  // Enter game cleanly (dismiss cover & character creator if open)
  await send('Runtime.evaluate', {
    expression: `(() => {
      const g = window.gameState;
      if (g.dom?.cover?.isConnected) g.dom.cover.remove();
      if (g.dom?.cc) g.dom.cc.style.display = 'none';
      g.ccOpen = false;
      g.optionsOpen = false;
      g.journalOpen = false;
      g.started = true;
      g.arrival = 0;
      g.zoom = 1.15;
      // Hide UI overlays slightly? Keep HUD or keep clean? Keep minimap/HUD for context!
      return { waterVerts: g.waterMesh?.geometry?.attributes?.position?.count || 0, waterY: g.waterMesh?.position?.y };
    })()`,
    returnByValue: true,
  });

  await sleep(700);

  for (const [name, x, z, yaw] of SPOTS) {
    const info = await send('Runtime.evaluate', {
      expression: `(() => {
        const g = window.gameState;
        g.P.x = g.P.tx = ${x};
        g.P.z = g.P.tz = ${z};
        const h = g.getHeightAt(${x}, ${z});
        g.P.mesh.position.set(${x}, h, ${z});
        g.L.set(${x}, h, ${z});
        g.yaw = ${yaw};
        g.zoom = 1.25;
        // Sample water height vs ground height nearby
        let waterTiles = 0, minGH = 99, maxGH = -99;
        for (let dx = -8; dx <= 8; dx++) for (let dz = -8; dz <= 8; dz++) {
          const tx = ${x} + dx, tz = ${z} + dz;
          if (tx >= 0 && tz >= 0 && tx < g.W && tz < g.W && g.G[tx][tz] === 3) {
            waterTiles++;
            const gh = g.getHeightAt(tx, tz);
            if (gh < minGH) minGH = gh;
            if (gh > maxGH) maxGH = gh;
          }
        }
        return { x: ${x}, z: ${z}, h: +h.toFixed(3), zone: g.ZN[${x}]?.[${z}], waterTiles, minGH: waterTiles ? +minGH.toFixed(3) : null, maxGH: waterTiles ? +maxGH.toFixed(3) : null };
      })()`,
      returnByValue: true,
    });
    await sleep(350);
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(OUT, `${name}.png`), Buffer.from(shot.data, 'base64'));
    console.log(name, JSON.stringify(info.result?.value));
  }

  console.log('CONSOLE_LOGS:', logs.length);
  for (const l of logs.slice(0, 30)) console.log(' ', l);
  ws.close();
}

try {
  await run();
} finally {
  chrome.kill();
  await sleep(400);
  try { rmSync(PROFILE, { recursive: true, force: true }); } catch {}
}
