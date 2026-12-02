// Roda NA NUVEM (máquina do GitHub): desenha a parte <i> de <n> do filme e grava seg_<i>.mp4.
// Mesma conta do core/render/video.mjs do lemo (TOTAL = round(DUR*FPS), partes de ceil(TOTAL/n) quadros, JPEG 95 → x264 medium crf 14
// yuv420p): os pedaços saem iguais aos do PC e se juntam sem recodificar.
// uso (dentro do lemo): node parte.mjs <pasta-do-filme> <i> <n> <fps> <LxA> <saida.mp4>
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const [dir, i, n, fps, size, saida] = process.argv.slice(2);
const [W, H] = size.split('x').map(Number), FPS = Number(fps), I = Number(i), N = Number(n);
const { openDemo, glLost, closeServer } = await import(pathToFileURL(resolve('core/render/page.mjs')).href);

const sonda = await openDemo(dir, { w: W, h: H }); const DUR = await sonda.page.evaluate(() => window.DUR); await sonda.browser.close();
const TOTAL = Math.round(DUR * FPS), per = Math.ceil(TOTAL / N), a = I * per, b = Math.min(TOTAL, a + per);
console.log(`parte ${I}/${N}: quadros ${a}–${b - 1} de ${TOTAL}`);
const { browser, page } = await openDemo(dir, { w: W, h: H });
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p', saida], { stdio: ['pipe', 'inherit', 'inherit'] });
const fim = new Promise((ok) => ff.on('close', ok));
const t0 = Date.now();
for (let f = a; f < b; f++) {
  await page.evaluate((t) => window.render(t), f / FPS);
  const buf = await page.screenshot({ type: 'jpeg', quality: 95 });
  if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
  if ((f - a) % 60 === 59) { console.log(`${f - a + 1}/${b - a} ${((Date.now() - t0) / 1000).toFixed(0)}s`); const l = await glLost(page); if (l) { console.error('WebGL perdido: ' + l); process.exit(1); } }
}
ff.stdin.end(); const code = await fim; await browser.close(); closeServer();
if (code !== 0) { console.error('ffmpeg saiu com ' + code); process.exit(1); }
console.log(`pronto em ${((Date.now() - t0) / 1000).toFixed(0)}s`);
process.exit(0);
