/* ==========================================================================
   IRONFIT — workout-generator.js
   Builds a weekly plan from the exercise database: split by training days,
   sets/reps/rest by goal, exercise count by session length, filtered by the
   equipment the lifter actually has and the joints they asked us to protect.
   ========================================================================== */
(function () {
  'use strict';

  var t = function (k, v) { return window.IronI18n.t(k, v); };
  var STORE = 'ironfit.plan';

  /* ------------------------------------------------------ prescriptions -- */
  var PRESCRIPTIONS = [
    { goal: 'hypertrophy', sets: 4, reps: '8–12', rest: '60–90s' },
    { goal: 'strength',    sets: 5, reps: '3–5',  rest: '150–180s' },
    { goal: 'fatloss',     sets: 3, reps: '12–15', rest: '45–60s' },
    { goal: 'endurance',   sets: 3, reps: '15–20', rest: '30–45s' }
  ];

  var SPLITS = {
    2: ['full', 'full'],
    3: ['full', 'full', 'full'],
    4: ['upper', 'lower', 'upper', 'lower'],
    5: ['push', 'pull', 'legs', 'upper', 'lower'],
    6: ['push', 'pull', 'legs', 'push', 'pull', 'legs']
  };

  var DAY_MUSCLES = {
    full:  ['legs', 'chest', 'back', 'shoulders', 'abs'],
    upper: ['chest', 'back', 'shoulders', 'biceps', 'triceps'],
    lower: ['legs', 'legs', 'abs'],
    push:  ['chest', 'shoulders', 'triceps', 'chest'],
    pull:  ['back', 'back', 'biceps', 'abs'],
    legs:  ['legs', 'legs', 'legs', 'abs']
  };

  var EXCLUDE_FOR_LIMIT = {
    knee: ['squats', 'leg-press', 'leg-extension'],
    back: ['squats', 'chest-supported-row'],
    shoulder: ['dumbbell-shoulder-press', 'lateral-raises', 'overhead-triceps-extension', 'pull-ups'],
    wrist: ['push-ups', 'close-grip-push-ups']
  };

  var EQUIP_ALLOW = {
    bodyweight: ['bodyweight'],
    dumbbells: ['bodyweight', 'dumbbell'],
    full: ['bodyweight', 'dumbbell', 'barbell', 'cable', 'machine']
  };

  function exercisesPerSession(duration) {
    if (duration === '30') { return 4; }
    if (duration === '45') { return 5; }
    if (duration === '60') { return 6; }
    return 8;
  }

  function pool(opts) {
    var allow = EQUIP_ALLOW[opts.equipment] || EQUIP_ALLOW.full;
    var blocked = [];
    (opts.limitations || []).forEach(function (lim) {
      (EXCLUDE_FOR_LIMIT[lim] || []).forEach(function (id) { blocked.push(id); });
    });
    var words = (opts.exclusions || '').toLowerCase().split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    var level = opts.experience;
    return window.IronExercises.all.filter(function (ex) {
      if (allow.indexOf(ex.equipment) === -1) { return false; }
      if (blocked.indexOf(ex.id) !== -1) { return false; }
      if (level === 'beginner' && ex.difficulty === 'advanced') { return false; }
      if (words.some(function (w) { return ex.name.en.toLowerCase().indexOf(w) !== -1 || ex.id.indexOf(w) !== -1; })) { return false; }
      return true;
    });
  }

  function pick(list, muscle, used, count) {
    var out = [];
    var candidates = list.filter(function (ex) { return ex.muscle === muscle && used.indexOf(ex.id) === -1; });
    candidates.sort(function (a, b) {
      var rank = { compound: 0, core: 1, isolation: 2 };
      return (rank[a.type] || 3) - (rank[b.type] || 3);
    });
    for (var i = 0; i < candidates.length && out.length < count; i += 1) { out.push(candidates[i]); }
    return out;
  }

  function generate(opts) {
    var list = pool(opts);
    var days = SPLITS[opts.days] || SPLITS[3];
    var perDay = exercisesPerSession(opts.duration);
    var plan = [];
    var used = [];

    days.forEach(function (type, index) {
      var muscles = DAY_MUSCLES[type];
      var chosen = [];
      // one pass round-robin over the day's muscles so the day stays balanced
      var guard = 0;
      while (chosen.length < perDay && guard < 60) {
        guard += 1;
        var muscle = muscles[chosen.length % muscles.length];
        var got = pick(list, muscle, used.concat(chosen.map(function (c) { return c.id; })), 1);
        if (!got.length) {
          // that muscle has nothing left; try the others before giving up
          var spare = muscles.filter(function (m) { return pick(list, m, used.concat(chosen.map(function (c) { return c.id; })), 1).length; });
          if (!spare.length) { break; }
          got = pick(list, spare[0], used.concat(chosen.map(function (c) { return c.id; })), 1);
        }
        chosen.push(got[0]);
      }
      chosen.forEach(function (c) { used.push(c.id); });
      plan.push({ day: index + 1, type: type, exercises: chosen.map(function (c) { return { id: c.id, done: false }; }) });
    });

    return {
      goal: opts.goal,
      experience: opts.experience,
      days: opts.days,
      duration: opts.duration,
      equipment: opts.equipment,
      limitations: opts.limitations || [],
      exclusions: opts.exclusions || '',
      split: days,
      plan: plan,
      createdAt: new Date().toISOString()
    };
  }

  /* ----------------------------------------------------------- rendering -- */
  function plan() { return state.plan; }

  var state = { plan: null };

  function prescribe(goal) {
    for (var i = 0; i < PRESCRIPTIONS.length; i += 1) { if (PRESCRIPTIONS[i].goal === goal) { return PRESCRIPTIONS[i]; } }
    return PRESCRIPTIONS[0];
  }

  function splitName(planObj) {
    var kinds = {};
    planObj.split.forEach(function (k) { kinds[k] = (kinds[k] || 0) + 1; });
    return planObj.split.map(function (k) { return t('gen.split.' + k); }).join(' · ');
  }

  function totalExercises(planObj) {
    return planObj.plan.reduce(function (n, d) { return n + d.exercises.length; }, 0);
  }

  function renderSummary() {
    var box = document.getElementById('planSummary');
    if (!box || !state.plan) { return; }
    var p = prescribe(state.plan.goal);
    var volume = totalExercises(state.plan) * p.sets;
    box.innerHTML =
      '<div class="kpi is-accent"><span>' + t('gen.summarySplit') + '</span><b>' + state.plan.days + ' ' + t('gen.daysUnit') + '</b></div>' +
      '<div class="kpi"><span>' + t('gen.summaryExercises') + '</span><b>' + totalExercises(state.plan) + '</b></div>' +
      '<div class="kpi"><span>' + t('gen.summaryVolume') + '</span><b>' + volume + ' ' + t('gen.setsUnit') + '</b></div>' +
      '<div class="kpi"><span>' + t('gen.summaryTime') + '</span><b>' + state.plan.duration + ' ' + t('gen.minUnit') + '</b></div>';
  }

  function renderWeek() {
    var wrap = document.getElementById('planWeek');
    if (!wrap) { return; }
    var empty = document.getElementById('planEmpty');
    if (!state.plan) {
      wrap.innerHTML = '';
      if (empty) { empty.hidden = false; }
      return;
    }
    if (empty) { empty.hidden = true; }
    var p = prescribe(state.plan.goal);
    wrap.innerHTML = '';

    state.plan.plan.forEach(function (day, dayIndex) {
      var card = document.createElement('article');
      card.className = 'day-card';
      var done = day.exercises.filter(function (e) { return e.done; }).length;
      var rows = '';
      day.exercises.forEach(function (row, exIndex) {
        var ex = window.IronExercises.byId(row.id);
        if (!ex) { return; }
        rows += '<tr class="' + (row.done ? 'is-done' : '') + '">' +
          '<td class="num">' + (exIndex + 1) + '</td>' +
          '<td><label class="check"><input type="checkbox" data-day="' + dayIndex + '" data-ex="' + exIndex + '"' + (row.done ? ' checked' : '') + '>' +
            '<span class="sr-only">' + t('gen.markDone') + '</span></label></td>' +
          '<td><a class="ex-link" href="exercise-details.html?ex=' + ex.id + '">' + window.IronExercises.name(ex) + '</a>' +
            '<span class="small muted">' + t('muscle.' + ex.muscle) + ' · ' + t('equip.' + ex.equipment) + '</span></td>' +
          '<td class="num">' + p.sets + ' × ' + p.reps + '</td>' +
          '<td class="num">' + p.rest + '</td>' +
          '<td class="num"><button class="icon-btn" type="button" data-swap="' + dayIndex + ':' + exIndex + '" aria-label="' + t('gen.replace') + '" title="' + t('gen.replace') + '">⇄</button></td>' +
        '</tr>';
      });
      card.innerHTML =
        '<div class="day-head"><div><h3>' + t('gen.split.' + day.type) + '</h3>' +
          '<div class="day-meta"><span>' + t('gen.day') + ' ' + day.day + '</span>' +
          '<span class="day-count">' + done + '/' + day.exercises.length + '</span>' +
          '<span>' + p.sets + ' × ' + p.reps + ' · ' + p.rest + '</span></div></div></div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr>' +
          '<th class="num">#</th><th>' + t('gen.done') + '</th><th>' + t('gen.exercise') + '</th>' +
          '<th class="num">' + t('gen.sets') + ' × ' + t('gen.reps') + '</th>' +
          '<th class="num">' + t('gen.rest') + '</th>' +
          '<th class="num">' + t('gen.actions') + '</th>' +
        '</tr></thead><tbody>' + rows + '</tbody></table></div>';
      wrap.appendChild(card);
    });
    renderSummary();
  }

  function swap(dayIndex, exIndex) {
    var row = state.plan.plan[dayIndex].exercises[exIndex];
    var current = window.IronExercises.byId(row.id);
    if (!current) { return; }
    var inPlan = [];
    state.plan.plan.forEach(function (d) { d.exercises.forEach(function (e) { inPlan.push(e.id); }); });
    var alternatives = pool(state.plan).filter(function (ex) {
      return ex.muscle === current.muscle && inPlan.indexOf(ex.id) === -1;
    });
    if (!alternatives.length) {
      toast(t('gen.noReplacement'));
      return;
    }
    var next = alternatives[Math.floor(Math.random() * alternatives.length)];
    row.id = next.id;
    row.done = false;
    save(true);
    renderWeek();
    toast(t('gen.replaced', { name: window.IronExercises.name(next) }));
  }

  function toast(message) {
    var el = document.getElementById('ironToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'ironToast';
      el.className = 'toast';
      el.setAttribute('role', 'status');
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.classList.add('is-visible');
    window.clearTimeout(el._timer);
    el._timer = window.setTimeout(function () { el.classList.remove('is-visible'); }, 2600);
  }

  function save(silent) {
    if (!state.plan) { return; }
    try { window.localStorage.setItem(STORE, JSON.stringify(state.plan)); } catch (e) { /* storage full or blocked */ }
    if (!silent) { toast(t('gen.saved')); }
  }

  function load() {
    try {
      var raw = window.localStorage.getItem(STORE);
      if (raw) { state.plan = JSON.parse(raw); }
    } catch (e) { state.plan = null; }
  }

  /* ------------------------------------------------------------- wiring -- */
  function readForm() {
    var limitField = document.getElementById('genLimits');
    var limit = limitField ? limitField.value : 'none';
    return {
      goal: document.getElementById('genGoal').value,
      experience: document.getElementById('genExp').value,
      days: parseInt(document.getElementById('genDays').value, 10),
      duration: document.getElementById('genDuration').value,
      equipment: document.getElementById('genEquip').value,
      limitations: limit && limit !== 'none' ? [limit] : [],
      exclusions: (document.getElementById('genExclude') || {}).value || ''
    };
  }

  /* The analyzer hands its answers over through localStorage. */
  function applyPrefill() {
    var raw = null;
    try { raw = window.localStorage.getItem('ironfit.prefill'); } catch (e) { return; }
    if (!raw) { return; }
    var pre;
    try { pre = JSON.parse(raw); } catch (e) { return; }
    var set = function (id, value) {
      var el = document.getElementById(id);
      if (el && value !== undefined && value !== null && value !== '') { el.value = value; }
    };
    set('genGoal', pre.goal);
    set('genExp', pre.experience);
    set('genDays', pre.days);
    set('genDuration', pre.duration);
    set('genEquip', pre.equipment);
    set('genLimits', (pre.limitations || [])[0] || 'none');
    set('genExclude', pre.exclusions);
    try { window.localStorage.removeItem('ironfit.prefill'); } catch (e) { /* ignore */ }
    state.plan = generate(readForm());
  }

  function boot() {
    var form = document.getElementById('genForm');
    if (!form) { return; }
    load();
    applyPrefill();
    renderWeek();

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      state.plan = generate(readForm());
      save(true);
      renderWeek();
      document.getElementById('planWeek').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    document.getElementById('planWeek').addEventListener('change', function (e) {
      var box = e.target.closest('input[type="checkbox"][data-day]');
      if (!box || !state.plan) { return; }
      var d = parseInt(box.getAttribute('data-day'), 10);
      var x = parseInt(box.getAttribute('data-ex'), 10);
      state.plan.plan[d].exercises[x].done = box.checked;
      var row = box.closest('tr');
      if (row) { row.classList.toggle('is-done', box.checked); }
      save(true);
      renderSummary();
      var head = box.closest('.day-card') ? box.closest('.day-card').querySelector('.day-count') : null;
      var done = state.plan.plan[d].exercises.filter(function (ex) { return ex.done; }).length;
      if (head) { head.textContent = done + '/' + state.plan.plan[d].exercises.length; }
    });

    document.getElementById('planWeek').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-swap]');
      if (!btn || !state.plan) { return; }
      var parts = btn.getAttribute('data-swap').split(':');
      swap(parseInt(parts[0], 10), parseInt(parts[1], 10));
    });

    var saveBtn = document.getElementById('genSave');
    if (saveBtn) { saveBtn.addEventListener('click', function () { save(false); }); }
    var printBtn = document.getElementById('genPrint');
    if (printBtn) { printBtn.addEventListener('click', function () { window.print(); }); }
    var again = document.getElementById('genAgain');
    if (again) {
      again.addEventListener('click', function () {
        state.plan = generate(readForm());
        save(true);
        renderWeek();
        toast(t('gen.regenerated'));
      });
    }

    document.addEventListener('ironfit:lang', function () { renderWeek(); });
  }

  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', boot); } else { boot(); }

  window.IronGenerator = {
    prescriptions: function () { return PRESCRIPTIONS; },
    generate: generate,
    state: function () { return state; },
    toast: toast
  };
})();
