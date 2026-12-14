/* ==========================================================================
   IRONFIT — assistant.js
   A small rule-based coach that lives on every page. It answers from a fixed
   set of topics in both languages, links to the right page, and says plainly
   when a question is outside what a demo site should answer (pain, injury,
   medical advice).
   ========================================================================== */
(function () {
  'use strict';

  var t = function (k, v) { return window.IronI18n.t(k, v); };
  var SEEN = 'ironfit.onboarded';

  var TOPICS = [
    { key: 'bmi', words: ['bmi', 'body mass', 'weight range', 'كثافة', 'بي ام اي', 'وزني', 'مؤشر'] },
    { key: 'plan', words: ['plan', 'program', 'split', 'routine', 'خطة', 'برنامج', 'تقسيم', 'جدول'] },
    { key: 'exercise', words: ['exercise', 'technique', 'form', 'library', 'تمرين', 'تمارين', 'تقنية', 'مكتبة'] },
    { key: 'video', words: ['video', 'youtube', 'watch', 'فيديو', 'يوتيوب'] },
    { key: 'protein', words: ['protein', 'eat', 'food', 'calorie', 'nutrition', 'بروتين', 'أكل', 'اكل', 'سعرات', 'تغذية'] },
    { key: 'rest', words: ['rest', 'sleep', 'recovery', 'sore', 'راحة', 'نوم', 'استشفاء', 'تعبان'] },
    { key: 'beginner', words: ['beginner', 'start', 'new', 'first time', 'مبتدئ', 'أبدأ', 'ابدا', 'جديد'] },
    { key: 'pain', words: ['pain', 'hurt', 'injury', 'knee', 'shoulder', 'back pain', 'ألم', 'الم', 'إصابة', 'اصابة', 'ركبة', 'كتف', 'ظهري'] },
    { key: 'progress', words: ['progress', 'log', 'track', 'record', 'تقدم', 'سجل', 'متابعة'] },
    { key: 'join', words: ['join', 'membership', 'price', 'cost', 'subscribe', 'اشتراك', 'سعر', 'تكلفة', 'انضم'] },
    { key: 'language', words: ['arabic', 'english', 'language', 'عربي', 'انجليزي', 'لغة'] },
    { key: 'team', words: ['team', 'who made', 'who built', 'فريق', 'مين عمل', 'مطور'] }
  ];

  var ACTIONS = {
    bmi: { href: 'body-analyzer.html', label: 'an.title' },
    plan: { href: 'workout-generator.html', label: 'gen.title' },
    exercise: { href: 'exercises.html', label: 'lib.title' },
    progress: { href: 'progress.html', label: 'pr.title' },
    join: { href: 'contact.html', label: 'ct.title' }
  };

  var state = { open: false, step: 0 };

  function pick(text) {
    var lower = text.toLowerCase();
    for (var i = 0; i < TOPICS.length; i += 1) {
      var topic = TOPICS[i];
      for (var j = 0; j < topic.words.length; j += 1) {
        if (lower.indexOf(topic.words[j]) !== -1) { return topic.key; }
      }
    }
    return null;
  }

  function build() {
    var root = document.createElement('div');
    root.className = 'assistant-root';
    root.innerHTML =
      '<button class="assistant-fab" type="button" aria-expanded="false" aria-controls="assistantPanel" aria-label="' + t('ass.open') + '">' +
        '<span class="fab-orb" aria-hidden="true"></span>' +
        '<span class="fab-dot" aria-hidden="true"></span>' +
      '</button>' +
      '<section class="assistant-panel" id="assistantPanel" aria-label="' + t('ass.name') + '">' +
        '<header class="assistant-head">' +
          '<div class="assistant-orb" aria-hidden="true"></div>' +
          '<div><b>' + t('ass.name') + '</b><span><i></i>' + t('ass.subtitle') + '</span></div>' +
          '<button class="close-assistant" type="button" aria-label="' + t('ass.close') + '">×</button>' +
        '</header>' +
        '<div class="chat-log" id="assistantLog" role="log" aria-live="polite"></div>' +
        '<div class="quick-actions" id="assistantChips"></div>' +
        '<form class="chat-input-row" id="assistantForm">' +
          '<input id="assistantInput" type="text" autocomplete="off" placeholder="' + t('ass.placeholder') + '" aria-label="' + t('ass.placeholder') + '">' +
          '<button type="submit" aria-label="' + t('ass.send') + '">→</button>' +
        '</form>' +
      '</section>';
    document.body.appendChild(root);
    return root;
  }

  function logLine(role, text, action) {
    var log = document.getElementById('assistantLog');
    if (!log) { return null; }
    var row = document.createElement('div');
    row.className = 'msg ' + role;
    row.textContent = text;
    if (action) {
      var a = document.createElement('a');
      a.className = 'assistant-action';
      a.href = action.href;
      a.textContent = t(action.label) + ' →';
      row.appendChild(document.createElement('br'));
      row.appendChild(a);
    }
    log.appendChild(row);
    log.scrollTop = log.scrollHeight;
    return row;
  }

  function reply(text) {
    var log = document.getElementById('assistantLog');
    if (!log) { return; }
    var typing = document.createElement('div');
    typing.className = 'msg bot is-typing';
    typing.textContent = t('ass.typing');
    log.appendChild(typing);
    log.scrollTop = log.scrollHeight;
    window.setTimeout(function () {
      if (typing.parentNode) { typing.remove(); }
      var found = pick(text);
      var body = found ? { text: t('ass.a.' + found), action: ACTIONS[found] } : { text: t('ass.fallback') };
      logLine('bot', body.text, body.action);
    }, 480);
  }

  function chips() {
    var box = document.getElementById('assistantChips');
    if (!box) { return; }
    box.innerHTML = '';
    ['ass.chip1', 'ass.chip2', 'ass.chip3', 'ass.chip4'].forEach(function (key, index) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = t(key);
      b.setAttribute('data-chip', String(index + 1));
      box.appendChild(b);
    });
  }

  /* ----------------------------------------------------------- onboarding */
  function onboard() {
    var log = document.getElementById('assistantLog');
    if (!log) { return; }
    log.innerHTML = '';
    var step = state.step;
    var card = document.createElement('div');
    card.className = 'msg bot onboard-card';
    card.innerHTML = '<span class="onboard-step">' + (step + 1) + ' / 4</span>' +
      '<b>' + t('ass.onbStep' + (step + 1) + 'Title') + '</b>' +
      '<p>' + t('ass.onbStep' + (step + 1) + 'Text') + '</p>';
    var actions = document.createElement('div');
    actions.className = 'onboard-actions';

    if (step > 0) {
      var back = document.createElement('button');
      back.type = 'button';
      back.className = 'btn btn-ghost btn-sm';
      back.textContent = t('ass.onbBack');
      back.addEventListener('click', function () { state.step -= 1; onboard(); });
      actions.appendChild(back);
    }
    var next = document.createElement('button');
    next.type = 'button';
    next.className = 'btn btn-primary btn-sm';
    next.textContent = step === 3 ? t('ass.onbFinish') : t('ass.onbNext');
    next.addEventListener('click', function () {
      if (step === 3) { finishOnboard(); return; }
      state.step += 1;
      onboard();
    });
    actions.appendChild(next);

    var skip = document.createElement('button');
    skip.type = 'button';
    skip.className = 'onboard-skip';
    skip.textContent = t('ass.onbSkip');
    skip.addEventListener('click', finishOnboard);
    actions.appendChild(skip);

    card.appendChild(actions);
    log.appendChild(card);
  }

  function finishOnboard() {
    try { window.localStorage.setItem(SEEN, '1'); } catch (e) { /* ignore */ }
    var log = document.getElementById('assistantLog');
    if (log) { log.innerHTML = ''; }
    logLine('bot', t('ass.welcome'));
  }

  /* --------------------------------------------------------------- wiring */
  function openPanel() {
    state.open = true;
    var panel = document.getElementById('assistantPanel');
    var fab = document.querySelector('.assistant-fab');
    if (panel) { panel.classList.add('is-open'); }
    if (fab) { fab.setAttribute('aria-expanded', 'true'); fab.classList.add('is-visible'); }
    var input = document.getElementById('assistantInput');
    if (input && !seenOnboarding()) { input.blur(); }
  }

  function closePanel() {
    state.open = false;
    var panel = document.getElementById('assistantPanel');
    var fab = document.querySelector('.assistant-fab');
    if (panel) { panel.classList.remove('is-open'); }
    if (fab) { fab.setAttribute('aria-expanded', 'false'); }
  }

  function seenOnboarding() {
    try { return window.localStorage.getItem(SEEN) === '1'; } catch (e) { return true; }
  }

  function revealFabOnScroll() {
    var fab = document.querySelector('.assistant-fab');
    if (!fab) { return; }
    var check = function () {
      if (window.scrollY > 380) { fab.classList.add('is-visible'); }
    };
    window.addEventListener('scroll', check, { passive: true });
    check();
  }

  function boot() {
    if (document.querySelector('.assistant-root')) { return; }
    build();
    wire();
    revealFabOnScroll();
    chips();

    if (!seenOnboarding()) {
      state.step = 0;
      onboard();
      openPanel();
    } else {
      logLine('bot', t('ass.welcome'));
    }
  }

  function wire() {
    var fab = document.querySelector('.assistant-fab');
    var close = document.querySelector('.close-assistant');
    var form = document.getElementById('assistantForm');
    var input = document.getElementById('assistantInput');

    fab.addEventListener('click', function () { state.open ? closePanel() : openPanel(); });
    close.addEventListener('click', closePanel);

    document.getElementById('assistantChips').addEventListener('click', function (e) {
      var chip = e.target.closest('[data-chip]');
      if (!chip) { return; }
      logLine('user', chip.textContent);
      reply(chip.textContent);
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var text = input.value.trim();
      if (!text) { return; }
      logLine('user', text);
      input.value = '';
      reply(text);
    });
  }

  function rebuild() {
    var root = document.querySelector('.assistant-root');
    var wasOpen = state.open;
    if (root) { root.remove(); }
    build();
    wire();
    revealFabOnScroll();
    chips();
    if (wasOpen) { openPanel(); }
    if (seenOnboarding()) { logLine('bot', t('ass.welcome')); }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  document.addEventListener('ironfit:lang', rebuild);

  window.IronAssistant = { open: openPanel, close: closePanel };
})();
