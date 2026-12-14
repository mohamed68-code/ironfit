/* Screenshots: every page at 1440 and 390, English and Arabic. */
const http = require('http'), fs = require('fs'), path = require('path'), puppeteer = require('puppeteer-core');
const ROOT = '/downloads/IRONFIT', PORT = 8161, OUT = '/downloads/shots';
const T = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.mp4': 'video/mp4' };
const srv = http.createServer((q, r) => {
  let f = decodeURIComponent(q.url.split('?')[0]); if (f.endsWith('/')) f += 'index.html';
  const full = path.join(ROOT, f);
  if (!fs.existsSync(full) || fs.statSync(full).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': T[path.extname(full)] || 'application/octet-stream' });
  fs.createReadStream(full).pipe(r);
});
const PAGES = [['index', 'index.html'], ['analyzer', 'body-analyzer.html'], ['generator', 'workout-generator.html'],
  ['exercises', 'exercises.html'], ['details', 'exercise-details.html?ex=barbell-bench-press'],
  ['progress', 'progress.html'], ['contact', 'contact.html']];
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  await new Promise((r) => srv.listen(PORT, '127.0.0.1', r));
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const p = await b.newPage();
  await p.evaluateOnNewDocument(() => { try { localStorage.setItem('ironfit.onboarded', '1'); } catch (e) {} });
  const ready = async () => {
    await p.waitForFunction(() => !document.querySelector('.loader'), { timeout: 6000 }).catch(() => {});
    await new Promise((r) => setTimeout(r, 400));
  };
  for (const [name, url] of PAGES) {
    for (const [tag, w, h] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
      await p.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
      await p.goto('http://127.0.0.1:' + PORT + '/' + url, { waitUntil: 'networkidle2' });
      await ready();
      await p.screenshot({ path: OUT + '/ironfit-' + name + '-' + tag + '.png' });
      if (tag === 'desktop') {
        await p.evaluate(() => { if (window.IronI18n) { window.IronI18n.setLang('ar'); } });
        await new Promise((r) => setTimeout(r, 450));
        await p.screenshot({ path: OUT + '/ironfit-' + name + '-desktop-ar.png' });
        await p.evaluate(() => { if (window.IronI18n) { window.IronI18n.setLang('en'); } });
      }
    }
  }
  // a couple of interactive states
  await p.setViewport({ width: 1440, height: 900 });
  await p.goto('http://127.0.0.1:' + PORT + '/workout-generator.html', { waitUntil: 'networkidle2' });
  await ready();
  await p.click('#genForm button[type="submit"]');
  await new Promise((r) => setTimeout(r, 500));
  await p.screenshot({ path: OUT + '/ironfit-generator-result.png', fullPage: false });
  await p.goto('http://127.0.0.1:' + PORT + '/body-analyzer.html', { waitUntil: 'networkidle2' });
  await ready();
  await p.evaluate(() => {
    document.getElementById('age').value = '30'; document.getElementById('height').value = '178';
    document.getElementById('weight').value = '78'; document.getElementById('experience').value = 'intermediate';
    document.getElementById('goal').value = 'hypertrophy'; document.getElementById('days').value = '4';
    document.querySelector('input[name="equipment"][value="full-gym"]').checked = true;
  });
  await p.click('#analyzerForm button[type="submit"]');
  await new Promise((r) => setTimeout(r, 500));
  await p.screenshot({ path: OUT + '/ironfit-analyzer-result.png' });
  await b.close(); srv.close();
  console.log('shots done');
})();
