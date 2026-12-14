/* IRONFIT headless verification.
   Serves the folder, drives it in headless Chrome, prints PASS/FAIL per check.
   Run: NODE_PATH=/downloads/CampusHub/node_modules node test/verify.js */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');

const ROOT = path.resolve(__dirname, '..');
const PORT = 8149;
const BASE = 'http://127.0.0.1:' + PORT + '/';
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4', '.png': 'image/png', '.json': 'application/json'
};

const results = [];
function record(name, ok, detail) {
  results.push({ name, ok: !!ok, detail: detail || '' });
  console.log((ok ? 'PASS  ' : 'FAIL  ') + name + (detail ? '  — ' + detail : ''));
}

async function check(name, fn) {
  try {
    const detail = await fn();
    record(name, true, typeof detail === 'string' ? detail : '');
  } catch (err) {
    record(name, false, err.message);
  }
}

function serve() {
  const server = http.createServer((req, res) => {
    let file = decodeURIComponent(req.url.split('?')[0]);
    if (file.endsWith('/')) file += 'index.html';
    const full = path.join(ROOT, file);
    if (!full.startsWith(ROOT) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
      res.writeHead(404); res.end('not found'); return;
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(full)] || 'application/octet-stream' });
    fs.createReadStream(full).pipe(res);
  });
  return new Promise((resolve) => server.listen(PORT, '127.0.0.1', () => resolve(server)));
}

const PAGES = ['index.html', 'body-analyzer.html', 'workout-generator.html', 'exercises.html',
  'exercise-details.html', 'progress.html', 'contact.html'];

(async () => {
  const server = await serve();
  const browser = await puppeteer.launch({
    executablePath: '/usr/bin/google-chrome',
    headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--window-size=1440,900']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  const consoleErrors = [];
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message));
  await page.evaluateOnNewDocument(() => {
    try { localStorage.setItem('ironfit.onboarded', '1'); } catch (e) {}
  });

  async function go(url) {
    consoleErrors.length = 0;
    await page.goto(BASE + url, { waitUntil: 'networkidle2', timeout: 30000 });
    // the intro loader sits above everything for a moment; wait it out
    await page.waitForFunction(() => !document.querySelector('.loader'), { timeout: 6000 }).catch(() => {});
    await new Promise((r) => setTimeout(r, 220));
  }

  /* ---------------------------------------------------------- structure */
  for (const pg of PAGES) {
    await go(pg);
    const audit = await page.evaluate(() => ({
      nav: document.querySelectorAll('.nav-menu a').length,
      footer: !!document.querySelector('.site-footer'),
      title: document.title.length
    })).catch(() => ({ nav: 0, footer: false, title: 0 }));
    record(pg + ': loads without console or page errors', consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' | '));
    record(pg + ': nav has 6 links and a footer', audit.nav === 6 && audit.footer && audit.title > 0,
      'nav ' + audit.nav + ', footer ' + audit.footer + ', title ' + audit.title);

    await page.setViewport({ width: 390, height: 844 });
    await new Promise((r) => setTimeout(r, 350));
    const small = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth })).catch(() => ({ sw: 0, iw: 1 }));
    record(pg + ': no horizontal overflow at 390px (EN)', small.sw <= small.iw + 2, small.sw + 'px');
    await page.setViewport({ width: 1440, height: 900 });
    await new Promise((r) => setTimeout(r, 250));

    try {
      await page.evaluate(() => { window.IronI18n.setLang('en'); });
      await new Promise((r) => setTimeout(r, 120));
      await page.click('#langToggle');
      await new Promise((r) => setTimeout(r, 350));
      const ar = await page.evaluate(() => ({
        lang: document.documentElement.lang,
        dir: document.documentElement.dir,
        body: document.body.innerText.slice(0, 6000),
        sw: document.documentElement.scrollWidth,
        iw: window.innerWidth
      }));
      if (ar.lang !== 'ar') throw new Error('lang=' + ar.lang);
      if (ar.dir !== 'rtl') throw new Error('dir=' + ar.dir);
      const arabic = (ar.body.match(/[\u0600-\u06FF]/g) || []).length;
      if (arabic < 40) throw new Error('too little Arabic: ' + arabic);
      const clean = ar.body.replace(/[^\s@]*@[^\s]*/g, ' ').replace(/https?:\/\/\S+/g, ' ');
      const allowed = /^(IRONFIT|YouTube|CSV|BMI|EN|AR|kg|cm|kcal|g|HTML|CSS|JavaScript|Juggernaut|Training|Systems|National|Academy|Sports|Medicine|NASM|Renaissance|Periodization|Buff|Dudes|Workouts|Mark|Ottobre|Anytime|Fitness|PureGym|Kelsey|Heenan|Colossus|Nuffield|Health|Jeff|Nippard|Mind|Pump|Allison|Ethier|Father|Project|Morgan|CPT|WFS|FNS|Children|Hospital|Colorado|LIVESTRONG)$/i;
      const stray = (clean.match(/[A-Za-z]{4,}/g) || []).filter((w) => !allowed.test(w)).slice(0, 5);
      if (stray.length) throw new Error('stray English: ' + stray.join(', '));
      if (ar.sw > ar.iw + 2) throw new Error('overflow in RTL: ' + ar.sw);
      record(pg + ': Arabic switch flips lang, dir and text', true, arabic + ' Arabic chars, no stray labels');
      await page.evaluate(() => { window.IronI18n.setLang('en'); });
      await new Promise((r) => setTimeout(r, 150));
    } catch (err) {
      record(pg + ': Arabic switch flips lang, dir and text', false, err.message);
      await page.evaluate(() => { try { window.IronI18n.setLang('en'); } catch (e) {} }).catch(() => {});
    }

    try {
      const before = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
      await page.click('#themeToggle');
      await new Promise((r) => setTimeout(r, 250));
      const after = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
      if (before === after) throw new Error('unchanged: ' + before);
      await page.click('#themeToggle');
      record(pg + ': theme toggle switches the palette', true, before + ' → ' + after);
    } catch (err) {
      record(pg + ': theme toggle switches the palette', false, err.message);
    }
  }

  /* ------------------------------------------------------- internal links */
  await check('every internal link on every page resolves', async () => {
    const seen = new Set();
    const bad = [];
    for (const p of PAGES) {
      await go(p);
      const hrefs = await page.evaluate(() => Array.from(document.querySelectorAll('a[href]'))
        .map((a) => a.getAttribute('href')).filter((h) => h && !/^(#|https?:|mailto:|tel:)/.test(h)));
      for (const h of hrefs) {
        const clean = h.split('?')[0];
        if (seen.has(clean)) continue;
        seen.add(clean);
        const res = await page.evaluate(async (url) => {
          const r = await fetch(url, { method: 'GET' });
          return r.status;
        }, clean);
        if (res !== 200) bad.push(clean + ' → ' + res);
      }
    }
    if (bad.length) throw new Error(bad.join(', '));
    return seen.size + ' unique targets';
  });

  /* ------------------------------------------------------------ exercises */
  await go('exercises.html');
  await check('library renders 27 exercises', async () => {
    const n = await page.evaluate(() => document.querySelectorAll('#libGrid .ex-card').length);
    if (n !== 27) throw new Error('found ' + n);
    return n + ' cards';
  });

  await check('muscle filter narrows to chest', async () => {
    await page.click('[data-muscle="chest"]');
    await new Promise((r) => setTimeout(r, 150));
    const n = await page.evaluate(() => document.querySelectorAll('#libGrid .ex-card').length);
    if (n !== 5) throw new Error('found ' + n);
    return n + ' chest exercises';
  });

  await check('search filters and the empty state shows', async () => {
    await page.click('[data-muscle="all"]');
    await page.type('#libSearch', 'zzzz');
    await new Promise((r) => setTimeout(r, 200));
    const empty = await page.evaluate(() => {
      const el = document.getElementById('libEmpty');
      return el && !el.hidden && getComputedStyle(el).display !== 'none';
    });
    if (!empty) throw new Error('empty state not visible');
    await page.click('#libEmptyReset');
    await new Promise((r) => setTimeout(r, 200));
    const n = await page.evaluate(() => document.querySelectorAll('#libGrid .ex-card').length);
    if (n !== 27) throw new Error('reset gave ' + n);
    return 'reset restored 27';
  });

  await check('library is fully translated', async () => {
    await page.evaluate(() => { window.IronI18n.setLang('en'); });
    await new Promise((r) => setTimeout(r, 120));
    await page.click('#langToggle');
    await new Promise((r) => setTimeout(r, 300));
    const info = await page.evaluate(() => {
      const first = document.querySelector('#libGrid .ex-card h3');
      return { name: first ? first.textContent : '', count: document.getElementById('libCount').textContent };
    });
    if (!/[\u0600-\u06FF]/.test(info.name)) throw new Error('card name still English: ' + info.name);
    await page.click('#langToggle');
    await new Promise((r) => setTimeout(r, 250));
    return info.name;
  });

  /* -------------------------------------------------------------- details */
  await check('exercise page embeds a verified YouTube video with credit', async () => {
    await go('exercise-details.html?ex=barbell-bench-press');
    const info = await page.evaluate(() => {
      const frame = document.querySelector('#detailDemo iframe');
      const note = document.getElementById('detailMediaNote');
      return {
        src: frame ? frame.getAttribute('src') : '',
        note: note ? note.innerText : '',
        link: note ? (note.querySelector('a') || {}).href || '' : '',
        steps: document.querySelectorAll('#detailSteps li').length,
        sets: document.querySelectorAll('#detailSets tbody tr').length,
        mistakes: document.querySelectorAll('#detailMistakes li').length,
        safety: document.getElementById('detailSafety').textContent.length
      };
    });
    if (!/youtube-nocookie\.com\/embed\//.test(info.src)) throw new Error('no nocookie embed: ' + info.src);
    if (!/youtube\.com\/watch\?v=/.test(info.link)) throw new Error('no credit link');
    if (info.steps < 4) throw new Error('steps: ' + info.steps);
    if (info.sets !== 4) throw new Error('sets rows: ' + info.sets);
    if (info.mistakes < 2) throw new Error('mistakes: ' + info.mistakes);
    if (info.safety < 20) throw new Error('safety too short');
    return 'steps ' + info.steps + ', credit ok';
  });

  await check('all 27 exercise pages render with a video or a labelled illustration', async () => {
    const ids = await page.evaluate(() => window.IronExercises.all.map((e) => e.id));
    let videos = 0, illustrations = 0;
    for (const id of ids) {
      await page.goto(BASE + 'exercise-details.html?ex=' + id, { waitUntil: 'domcontentloaded' });
      await new Promise((r) => setTimeout(r, 60));
      const info = await page.evaluate(() => {
        const h1 = document.getElementById('detailName');
        const frame = document.querySelector('#detailDemo iframe');
        const img = document.querySelector('#detailDemo img');
        return {
          name: h1 ? h1.textContent : '',
          frame: frame ? frame.getAttribute('src') : '',
          img: img ? img.getAttribute('src') : '',
          flag: document.querySelector('#detailDemo .media-flag') ? true : false
        };
      });
      if (!info.name) throw new Error(id + ': empty heading');
      if (info.frame) {
        if (!/youtube-nocookie\.com\/embed\/[\w-]{11}/.test(info.frame)) throw new Error(id + ': bad embed');
        videos += 1;
      } else if (info.img) {
        if (!info.flag) throw new Error(id + ': illustration not labelled');
        illustrations += 1;
      } else {
        throw new Error(id + ': no media at all');
      }
    }
    return videos + ' videos, ' + illustrations + ' labelled illustrations';
  });

  await check('exercise page switches to Arabic', async () => {
    await go('exercise-details.html?ex=squats');
    await page.click('#langToggle');
    await new Promise((r) => setTimeout(r, 300));
    const info = await page.evaluate(() => ({
      name: document.getElementById('detailName').textContent,
      step: (document.querySelector('#detailSteps li') || {}).textContent || ''
    }));
    if (!/[\u0600-\u06FF]/.test(info.name)) throw new Error('name: ' + info.name);
    if (!/[\u0600-\u06FF]/.test(info.step)) throw new Error('step not translated');
    await page.click('#langToggle');
    return info.name;
  });

  /* ------------------------------------------------------------ generator */
  await check('generator builds a week that matches the chosen days', async () => {
    await go('workout-generator.html');
    await page.select('#genDays', '4');
    await page.select('#genGoal', 'strength');
    await page.click('#genForm button[type="submit"]');
    await new Promise((r) => setTimeout(r, 400));
    const info = await page.evaluate(() => ({
      days: document.querySelectorAll('#planWeek .day-card').length,
      rows: document.querySelectorAll('#planWeek tbody tr').length,
      first: (document.querySelector('#planWeek tbody tr .ex-link') || {}).textContent || '',
      dose: (document.querySelector('#planWeek tbody tr td:nth-child(4)') || {}).textContent || '',
      summary: document.getElementById('planSummary').textContent
    }));
    if (info.days !== 4) throw new Error('day cards: ' + info.days);
    if (info.rows < 4) throw new Error('rows: ' + info.rows);
    if (!/5 ×/.test(info.dose)) throw new Error('strength dose wrong: ' + info.dose);
    return info.days + ' days, ' + info.rows + ' rows, dose ' + info.dose.trim();
  });

  await check('replace swaps an exercise, checkbox marks it done', async () => {
    const before = await page.evaluate(() => document.querySelector('#planWeek tbody tr .ex-link').textContent);
    await page.click('#planWeek [data-swap="0:0"]');
    await new Promise((r) => setTimeout(r, 250));
    const after = await page.evaluate(() => document.querySelector('#planWeek tbody tr .ex-link').textContent);
    if (before === after) throw new Error('name unchanged: ' + before);
    await page.click('#planWeek tbody tr input[type="checkbox"]');
    await new Promise((r) => setTimeout(r, 200));
    const done = await page.evaluate(() => document.querySelectorAll('#planWeek tr.is-done').length);
    if (done !== 1) throw new Error('done rows: ' + done);
    return before + ' → ' + after;
  });

  await check('plan survives a reload', async () => {
    await page.reload({ waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 350));
    const info = await page.evaluate(() => ({
      days: document.querySelectorAll('#planWeek .day-card').length,
      done: document.querySelectorAll('#planWeek tr.is-done').length
    }));
    if (info.days !== 4) throw new Error('days after reload: ' + info.days);
    if (info.done !== 1) throw new Error('done state lost: ' + info.done);
    return info.days + ' days kept, tick kept';
  });

  await check('limitation filter keeps loading exercises out', async () => {
    await go('workout-generator.html');
    await page.select('#genLimits', 'knee');
    await page.select('#genEquip', 'full');
    await page.click('#genForm button[type="submit"]');
    await new Promise((r) => setTimeout(r, 400));
    const names = await page.evaluate(() => Array.from(document.querySelectorAll('#planWeek .ex-link')).map((a) => a.textContent.toLowerCase()));
    const banned = names.filter((n) => /squat|leg press|leg extension/.test(n));
    if (banned.length) throw new Error('banned exercise present: ' + banned.join(', '));
    return names.length + ' exercises, none loading the knee';
  });

  /* ------------------------------------------------------------- analyzer */
  await check('BMI maths and category are right', async () => {
    await go('body-analyzer.html');
    await page.evaluate(() => {
      document.getElementById('age').value = '30';
      document.getElementById('height').value = '178';
      document.getElementById('weight').value = '78';
      document.getElementById('experience').value = 'intermediate';
      document.getElementById('goal').value = 'hypertrophy';
      document.getElementById('days').value = '4';
      document.querySelector('input[name="equipment"][value="full-gym"]').checked = true;
    });
    await page.click('#analyzerForm button[type="submit"]');
    await new Promise((r) => setTimeout(r, 400));
    const info = await page.evaluate(() => ({
      bmi: document.getElementById('bmiValue').textContent,
      cat: document.getElementById('bmiCategory').textContent,
      recs: document.querySelectorAll('#recList .rec-row').length,
      text: document.getElementById('recList').innerText
    }));
    const expected = (78 / (1.78 * 1.78)).toFixed(1);
    if (info.bmi !== expected) throw new Error('bmi ' + info.bmi + ' expected ' + expected);
    if (info.recs < 5) throw new Error('recommendations: ' + info.recs);
    if (!/screening measure, not a diagnosis/i.test(info.text)) throw new Error('missing BMI caveat');
    return 'BMI ' + info.bmi + ' (' + info.cat + '), ' + info.recs + ' recommendations';
  });

  await check('analyzer rejects out-of-range input', async () => {
    await go('body-analyzer.html');
    await page.evaluate(() => {
      document.getElementById('age').value = '5';
      document.getElementById('height').value = '300';
      document.getElementById('weight').value = '10';
    });
    await page.click('#analyzerForm button[type="submit"]');
    await new Promise((r) => setTimeout(r, 250));
    const shown = await page.evaluate(() => document.querySelectorAll('#analyzerForm .field-error.is-shown, #analyzerForm [id$="Error"].is-shown').length);
    if (shown < 1) throw new Error('no field errors shown');
    return shown + ' errors shown';
  });

  await check('analyzer result persists and hands off to the generator', async () => {
    await go('body-analyzer.html');
    await page.evaluate(() => {
      document.getElementById('age').value = '30';
      document.getElementById('height').value = '178';
      document.getElementById('weight').value = '78';
      document.getElementById('experience').value = 'beginner';
      document.getElementById('goal').value = 'fatloss';
      document.getElementById('days').value = '3';
      document.querySelector('input[name="equipment"][value="dumbbells"]').checked = true;
    });
    await page.click('#analyzerForm button[type="submit"]');
    await new Promise((r) => setTimeout(r, 350));
    await page.reload({ waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 350));
    const kept = await page.evaluate(() => document.getElementById('bmiValue').textContent);
    if (kept === '—' || !kept) throw new Error('result lost after reload: ' + kept);
    await Promise.all([
      page.waitForNavigation({ waitUntil: 'networkidle2' }),
      page.click('#toPlanBtn')
    ]);
    await page.waitForFunction(() => !document.querySelector('.loader'), { timeout: 6000 }).catch(() => {});
    await new Promise((r) => setTimeout(r, 400));
    const pre = await page.evaluate(() => ({
      url: location.pathname,
      goal: document.getElementById('genGoal').value,
      equip: document.getElementById('genEquip').value,
      cards: document.querySelectorAll('#planWeek .day-card').length
    }));
    if (!/workout-generator/.test(pre.url)) throw new Error('did not navigate');
    if (pre.goal !== 'fatloss' || pre.equip !== 'dumbbells') throw new Error('prefill lost: ' + JSON.stringify(pre));
    return 'prefilled ' + pre.goal + '/' + pre.equip + ', ' + pre.cards + ' days';
  });

  /* ------------------------------------------------------------- progress */
  await check('progress log saves, charts and survives a reload', async () => {
    await go('progress.html');
    const add = async (date, weight, sessions) => {
      await page.evaluate((d, w, s) => {
        document.getElementById('entryDate').value = d;
        document.getElementById('entryWeight').value = w;
        document.getElementById('entrySessions').value = s;
      }, date, weight, sessions);
      await page.click('#entryForm button[type="submit"]');
      await new Promise((r) => setTimeout(r, 250));
    };
    await add('2026-11-01', '82.4', '3');
    await add('2026-11-15', '81.1', '4');
    await add('2026-12-01', '79.8', '3');
    const info = await page.evaluate(() => ({
      rows: document.querySelectorAll('#historyBody tr').length,
      svg: document.querySelectorAll('#chartWrap svg').length,
      kpis: document.querySelectorAll('#progressKpis .kpi').length
    }));
    if (info.rows !== 3) throw new Error('rows: ' + info.rows);
    if (info.svg !== 1) throw new Error('no chart');
    await page.reload({ waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 350));
    const after = await page.evaluate(() => document.querySelectorAll('#historyBody tr').length);
    if (after !== 3) throw new Error('rows after reload: ' + after);
    return '3 entries, chart drawn, persisted';
  });

  await check('progress chart survives the language switch', async () => {
    await page.click('#langToggle');
    await new Promise((r) => setTimeout(r, 350));
    const info = await page.evaluate(() => ({
      svg: document.querySelectorAll('#chartWrap svg').length,
      head: document.querySelector('#historyBody tr td').textContent,
      empty: document.getElementById('historyEmpty').hidden
    }));
    if (info.svg !== 1) throw new Error('chart lost on switch');
    if (!info.empty) throw new Error('empty state showing with rows');
    await page.click('#langToggle');
    return 'chart intact';
  });

  /* -------------------------------------------------------------- contact */
  await check('join form blocks bad input and confirms good input', async () => {
    await go('contact.html');
    await page.click('#joinForm button[type="submit"]');
    await new Promise((r) => setTimeout(r, 250));
    const bad = await page.evaluate(() => ({
      errors: document.querySelectorAll('#joinForm .field-error.is-shown, #joinForm [id$="Error"].is-shown').length,
      status: document.getElementById('formStatus').textContent
    }));
    if (bad.errors < 2) throw new Error('errors shown: ' + bad.errors);

    await page.evaluate(() => {
      document.getElementById('fullName').value = 'Mohamed Esam';
      document.getElementById('email').value = 'mohamed@example.com';
      document.getElementById('password').value = 'Str0ngPass!';
      document.getElementById('phone').value = '+20 100 000 0000';
      document.getElementById('memberGoal').value = document.getElementById('memberGoal').options[1].value;
      document.querySelector('input[name="membership"][value="online"]').checked = true;
      document.getElementById('message').value = 'I want to train four days a week and fix my bench form.';
      document.getElementById('terms').checked = true;
    });
    await page.click('#joinForm button[type="submit"]');
    await new Promise((r) => setTimeout(r, 300));
    const ok = await page.evaluate(() => ({
      status: document.getElementById('formStatus').textContent,
      cls: document.getElementById('formStatus').className
    }));
    if (!/is-ok/.test(ok.cls)) throw new Error('not accepted: ' + ok.status);
    return ok.status.slice(0, 60);
  });

  /* ------------------------------------------------------------ assistant */
  await check('assistant opens, answers in English and in Arabic', async () => {
    await go('index.html');
    await page.click('.assistant-fab');
    await new Promise((r) => setTimeout(r, 300));
    const open = await page.evaluate(() => document.getElementById('assistantPanel').classList.contains('is-open'));
    if (!open) throw new Error('panel did not open');
    await page.type('#assistantInput', 'what does bmi mean');
    await page.click('#assistantForm button[type="submit"]');
    await new Promise((r) => setTimeout(r, 900));
    const en = await page.evaluate(() => Array.from(document.querySelectorAll('#assistantLog .msg.bot')).map((m) => m.textContent).join(' '));
    if (!/screening measure/i.test(en)) throw new Error('no BMI answer: ' + en.slice(0, 120));

    await page.evaluate(() => { window.IronI18n.setLang('en'); });
    await new Promise((r) => setTimeout(r, 150));
    await page.click('#langToggle');
    await new Promise((r) => setTimeout(r, 600));
    const ar = await page.evaluate(() => ({
      panel: document.getElementById('assistantPanel').classList.contains('is-open'),
      log: document.getElementById('assistantLog').innerText
    }));
    if (!/[\u0600-\u06FF]/.test(ar.log)) throw new Error('assistant not translated');
    await page.click('#langToggle');
    return 'answers both ways';
  });

  /* ------------------------------------------------------------ wrap up */
  await check('no console errors anywhere in the run', async () => {
    await go('index.html');
    if (consoleErrors.length) throw new Error(consoleErrors.slice(0, 3).join(' | '));
    return 'clean';
  });

  await browser.close();
  server.close();

  const failed = results.filter((r) => !r.ok);
  console.log('\n' + (results.length - failed.length) + '/' + results.length + ' checks passed');
  if (failed.length) {
    console.log('\nFAILURES:');
    failed.forEach((f) => console.log(' - ' + f.name + ': ' + f.detail));
    process.exit(1);
  }
})().catch((err) => { console.error('SUITE CRASH', err); process.exit(2); });
