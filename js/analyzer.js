/* ==========================================================================
   IRONFIT — analyzer.js
   Body metrics → BMI (a screening measure, not a diagnosis) → a plain-language
   read on training and food, then a hand-off to the plan generator.
   ========================================================================== */
(function () {
  'use strict';

  var t = function (k, v) { return window.IronI18n.t(k, v); };
  var STORE = 'ironfit.analyzer';
  var PREFILL = 'ironfit.prefill';

  var BANDS = [
    { max: 18.5, key: 'an.catUnder' },
    { max: 25,   key: 'an.catNormal' },
    { max: 30,   key: 'an.catOver' },
    { max: 999,  key: 'an.catObese' }
  ];

  function band(bmi) {
    for (var i = 0; i < BANDS.length; i += 1) { if (bmi < BANDS[i].max) { return BANDS[i]; } }
    return BANDS[BANDS.length - 1];
  }

  function bmiOf(weightKg, heightCm) {
    var m = heightCm / 100;
    return Math.round((weightKg / (m * m)) * 10) / 10;
  }

  function setError(id, message) {
    var el = document.getElementById(id);
    if (!el) { return; }
    el.textContent = message || '';
    el.classList.toggle('is-shown', Boolean(message));
    var field = document.getElementById(id.replace('Error', ''));
    if (field) { field.setAttribute('aria-invalid', message ? 'true' : 'false'); }
  }

  function equipmentChoice() {
    var picked = document.querySelector('input[name="equipment"]:checked');
    return picked ? picked.value : '';
  }

  function readForm() {
    return {
      age: parseFloat((document.getElementById('age') || {}).value),
      gender: (document.getElementById('gender') || {}).value || 'male',
      height: parseFloat((document.getElementById('height') || {}).value),
      weight: parseFloat((document.getElementById('weight') || {}).value),
      experience: (document.getElementById('experience') || {}).value || 'beginner',
      goal: (document.getElementById('goal') || {}).value || 'hypertrophy',
      days: parseInt((document.getElementById('days') || {}).value, 10) || 3,
      duration: (document.getElementById('duration') || {}).value || '45',
      equipment: equipmentChoice(),
      limitations: [(document.getElementById('limitations') || {}).value || 'none'],
      exclusions: ((document.getElementById('exclusions') || {}).value || '').trim()
    };
  }

  function validate(data) {
    var ok = true;
    setError('ageError', '');
    setError('heightError', '');
    setError('weightError', '');
    setError('experienceError', '');
    setError('goalError', '');
    setError('daysError', '');
    setError('equipmentError', '');

    if (!(data.age >= 14 && data.age <= 90)) { setError('ageError', t('an.errAge')); ok = false; }
    if (!(data.height >= 120 && data.height <= 230)) { setError('heightError', t('an.errHeight')); ok = false; }
    if (!(data.weight >= 35 && data.weight <= 250)) { setError('weightError', t('an.errWeight')); ok = false; }
    if (!data.experience) { setError('experienceError', t('an.choose')); ok = false; }
    if (!data.goal) { setError('goalError', t('an.choose')); ok = false; }
    if (!data.days) { setError('daysError', t('an.choose')); ok = false; }
    if (!data.equipment) { setError('equipmentError', t('an.choose')); ok = false; }
    return ok;
  }

  /* ------------------------------------------------------------- calories */
  function estimates(data) {
    var male = data.gender !== 'female';
    var bmr = 10 * data.weight + 6.25 * data.height - 5 * data.age + (male ? 5 : -161);
    var factor = data.days >= 5 ? 1.55 : data.days >= 3 ? 1.375 : 1.2;
    var maintenance = Math.round((bmr * factor) / 10) * 10;
    var adjust = { fatloss: -0.2, hypertrophy: 0.1, strength: 0.1, endurance: 0.05, general: 0 }[data.goal];
    if (adjust === undefined) { adjust = 0; }
    var target = Math.round((maintenance * (1 + adjust)) / 10) * 10;
    var proteinLow = Math.round(data.weight * 1.6);
    var proteinHigh = Math.round(data.weight * 2.2);
    return { maintenance: maintenance, target: target, proteinLow: proteinLow, proteinHigh: proteinHigh };
  }

  function splitFor(days) {
    if (days >= 6) { return 'push · pull · legs ×2'; }
    if (days === 5) { return 'push · pull · legs · upper · lower'; }
    if (days === 4) { return 'upper · lower ×2'; }
    return t('gen.split.full');
  }

  /* -------------------------------------------------------------- render */
  function paintRing(bmi) {
    var ring = document.getElementById('bmiRing');
    var grad = document.getElementById('ringGrad');
    var marker = document.getElementById('bmiMarker');
    var value = document.getElementById('bmiValue');
    var cat = document.getElementById('bmiCategory');
    var pct = Math.max(0, Math.min(1, (bmi - 14) / (40 - 14)));

    if (value) { value.textContent = bmi.toFixed(1); }
    if (cat) { cat.textContent = t(band(bmi).key); }
    if (ring) {
      var r = parseFloat(ring.getAttribute('r')) || 54;
      var circ = 2 * Math.PI * r;
      ring.style.strokeDasharray = circ.toFixed(1);
      ring.style.strokeDashoffset = (circ * (1 - pct)).toFixed(1);
    }
    if (grad) {
      var bar = grad.getBoundingClientRect();
      if (bar.width) { grad.style.setProperty('--fill', (pct * 100).toFixed(1) + '%'); }
    }
    if (marker) { marker.style.left = (pct * 100).toFixed(1) + '%'; }
  }

  function paintSummary(data, bmi) {
    var map = {
      sumHeight: data.height + ' cm',
      sumWeight: data.weight + ' kg',
      sumGoal: t('goal.' + data.goal),
      sumDays: data.days + ' ' + t('an.daysUnit'),
      sumSplit: splitFor(data.days)
    };
    Object.keys(map).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) { el.textContent = map[id]; }
    });
    var bmiLine = document.getElementById('sumBmi');
    if (bmiLine) { bmiLine.textContent = bmi.toFixed(1) + ' · ' + t(band(bmi).key); }
  }

  function paintRecommendations(data, bmi) {
    var box = document.getElementById('recList');
    if (!box) { return; }
    var est = estimates(data);
    var items = [
      { k: 'an.recBmi', v: t('an.recBmiText', { bmi: bmi.toFixed(1), cat: t(band(bmi).key) }) },
      { k: 'an.recFrequency', v: t('an.recFrequencyText', { days: data.days }) },
      { k: 'an.recSplit', v: splitFor(data.days) },
      { k: 'an.recGoal', v: t('goal.' + data.goal) + ' · ' + t('goal.' + data.goal + 'Text') },
      { k: 'an.recCalories', v: t('an.recCaloriesText', { maintenance: est.maintenance, target: est.target }) },
      { k: 'an.recProtein', v: est.proteinLow + '–' + est.proteinHigh + ' g / ' + t('an.perDay') }
    ];
    var limit = (data.limitations || []).filter(function (l) { return l && l !== 'none'; })[0];
    if (limit) { items.push({ k: 'an.recLimit', v: t('an.recLimitText', { area: t('an.lim' + limit.charAt(0).toUpperCase() + limit.slice(1)) }) }); }

    box.innerHTML = '';
    items.forEach(function (item) {
      var row = document.createElement('div');
      row.className = 'rec-row';
      row.innerHTML = '<b>' + t(item.k) + '</b><span>' + item.v + '</span>';
      box.appendChild(row);
    });
  }

  function showResult(data) {
    var bmi = bmiOf(data.weight, data.height);
    paintRing(bmi);
    paintSummary(data, bmi);
    paintRecommendations(data, bmi);
    var panel = document.getElementById('analyzerResult');
    if (panel) { panel.hidden = false; panel.classList.add('is-live'); }
    var empty = document.getElementById('analyzerEmpty');
    if (empty) { empty.hidden = true; }
    try { window.localStorage.setItem(STORE, JSON.stringify(data)); } catch (e) { /* ignore */ }
  }

  function restore() {
    var raw = null;
    try { raw = window.localStorage.getItem(STORE); } catch (e) { return false; }
    if (!raw) { return false; }
    var data;
    try { data = JSON.parse(raw); } catch (e) { return false; }
    var set = function (id, v) { var el = document.getElementById(id); if (el && v !== undefined && v !== null) { el.value = v; } };
    set('age', data.age); set('gender', data.gender); set('height', data.height); set('weight', data.weight);
    set('experience', data.experience); set('goal', data.goal); set('days', data.days); set('duration', data.duration);
    set('limitations', (data.limitations || ['none'])[0]);
    set('exclusions', data.exclusions);
    if (data.equipment) {
      var radio = document.querySelector('input[name="equipment"][value="' + data.equipment + '"]');
      if (radio) { radio.checked = true; }
    }
    showResult(data);
    return true;
  }

  function boot() {
    var form = document.getElementById('analyzerForm');
    if (!form) { return; }
    restore();

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = readForm();
      if (!validate(data)) {
        var first = form.querySelector('[aria-invalid="true"]');
        if (first) { first.focus(); }
        return;
      }
      showResult(data);
      var panel = document.getElementById('analyzerResult');
      if (panel) { panel.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    });

    var reset = document.getElementById('anReset');
    if (reset) {
      reset.addEventListener('click', function () {
        form.reset();
        try { window.localStorage.removeItem(STORE); } catch (err) { /* ignore */ }
        ['ageError', 'heightError', 'weightError', 'experienceError', 'goalError', 'daysError', 'equipmentError'].forEach(function (id) { setError(id, ''); });
        var panel = document.getElementById('analyzerResult');
        if (panel) { panel.hidden = true; panel.classList.remove('is-live'); }
        var empty = document.getElementById('analyzerEmpty');
        if (empty) { empty.hidden = false; }
      });
    }

    var toPlan = document.getElementById('toPlanBtn');
    if (toPlan) {
      toPlan.addEventListener('click', function () {
        var data = readForm();
        if (!validate(data)) { return; }
        var map = { 'full-gym': 'full', dumbbells: 'dumbbells', home: 'dumbbells', bodyweight: 'bodyweight' };
        var prefill = {
          goal: data.goal,
          experience: data.experience,
          days: data.days,
          duration: data.duration,
          equipment: map[data.equipment] || 'full',
          limitations: (data.limitations || [])[0] || 'none',
          exclusions: data.exclusions
        };
        try { window.localStorage.setItem(PREFILL, JSON.stringify(prefill)); } catch (e) { /* ignore */ }
        window.location.href = 'workout-generator.html';
      });
    }

    document.addEventListener('ironfit:lang', function () {
      var raw = null;
      try { raw = window.localStorage.getItem(STORE); } catch (e) { return; }
      if (!raw) { return; }
      try { showResult(JSON.parse(raw)); } catch (e) { /* ignore */ }
    });
  }

  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', boot); } else { boot(); }

  window.IronAnalyzer = { bmiOf: bmiOf, band: band };
})();
