/* ==========================================================================
   IRONFIT — progress.js
   Body-weight log, session count, personal records, a hand-drawn SVG chart
   and a CSV export. Everything is stored on the device, nothing is uploaded.
   ========================================================================== */
(function () {
  'use strict';

  var t = function (k, v) { return window.IronI18n.t(k, v); };
  var ENTRIES = 'ironfit.entries';
  var PRS = 'ironfit.prs';
  var GOAL = 'ironfit.progressGoal';

  var state = { entries: [], prs: [], range: 90, goalSessions: 4 };

  /* ------------------------------------------------------------- storage */
  function read(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }

  function write(key, value) {
    try { window.localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; }
  }

  function load() {
    state.entries = read(ENTRIES, []);
    state.prs = read(PRS, []);
    state.goalSessions = read(GOAL, 4);
    state.entries.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
  }

  function save() {
    write(ENTRIES, state.entries);
    write(PRS, state.prs);
  }

  /* ---------------------------------------------------------------- maths */
  function daysAgo(iso, days) {
    var d = new Date(iso + 'T00:00:00');
    var cutoff = new Date();
    cutoff.setHours(0, 0, 0, 0);
    cutoff.setDate(cutoff.getDate() - days);
    return d >= cutoff;
  }

  function visible() {
    if (state.range === 'all') { return state.entries.slice(); }
    return state.entries.filter(function (e) { return daysAgo(e.date, state.range); });
  }

  function weekOf(iso) {
    var d = new Date(iso + 'T00:00:00');
    var day = (d.getDay() + 6) % 7;
    d.setDate(d.getDate() - day);
    return d.toISOString().slice(0, 10);
  }

  function weekSessions() {
    var now = new Date();
    var monday = new Date(now);
    monday.setHours(0, 0, 0, 0);
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
    var iso = monday.toISOString().slice(0, 10);
    return state.entries.filter(function (e) { return weekOf(e.date) === iso; })
      .reduce(function (n, e) { return n + (e.sessions || 0); }, 0);
  }

  function streak() {
    var weeks = {};
    state.entries.forEach(function (e) {
      var w = weekOf(e.date);
      weeks[w] = (weeks[w] || 0) + (e.sessions || 0);
    });
    var keys = Object.keys(weeks).sort().reverse();
    var run = 0;
    var cursor = new Date();
    cursor.setHours(0, 0, 0, 0);
    cursor.setDate(cursor.getDate() - ((cursor.getDay() + 6) % 7));
    for (var i = 0; i < 60; i += 1) {
      var key = cursor.toISOString().slice(0, 10);
      if ((weeks[key] || 0) > 0) {
        run += 1;
        cursor.setDate(cursor.getDate() - 7);
      } else if (i === 0) {
        cursor.setDate(cursor.getDate() - 7); // this week may still be in progress
      } else {
        break;
      }
    }
    return run;
  }

  /* ------------------------------------------------------------- painting */
  function kpi(label, value, sub, accent) {
    return '<div class="kpi' + (accent ? ' is-accent' : '') + '"><span>' + label + '</span><b>' + value + '</b>' +
      (sub ? '<small>' + sub + '</small>' : '') + '</div>';
  }

  function paintKpis() {
    var box = document.getElementById('progressKpis');
    if (!box) { return; }
    var list = state.entries;
    if (!list.length) {
      box.innerHTML = kpi(t('pr.kpiWeight'), '—', '', true) + kpi(t('pr.kpiChange'), '—') +
        kpi(t('pr.kpiEntries'), '0') + kpi(t('pr.kpiSessions'), '0') + kpi(t('pr.kpiStreak'), '0');
      return;
    }
    var first = list[0].weight;
    var last = list[list.length - 1].weight;
    var change = Math.round((last - first) * 10) / 10;
    var totalSessions = list.reduce(function (n, e) { return n + (e.sessions || 0); }, 0);
    box.innerHTML =
      kpi(t('pr.kpiWeight'), last + ' kg', list[list.length - 1].date, true) +
      kpi(t('pr.kpiChange'), (change > 0 ? '+' : '') + change + ' kg', t('pr.kpiChangeSub')) +
      kpi(t('pr.kpiEntries'), String(list.length), t('pr.kpiEntriesSub')) +
      kpi(t('pr.kpiSessions'), String(totalSessions), t('pr.kpiSessionsSub')) +
      kpi(t('pr.kpiStreak'), String(streak()), t('pr.kpiStreakSub'));
  }

  function paintChart() {
    var wrap = document.getElementById('chartWrap');
    if (!wrap) { return; }
    var list = visible().filter(function (e) { return typeof e.weight === 'number'; });
    if (list.length < 2) {
      wrap.innerHTML = '<div class="chart-empty">' + t('pr.chartEmpty') + '</div>';
      return;
    }
    var W = 720, H = 260, PAD = 34;
    var values = list.map(function (e) { return e.weight; });
    var min = Math.min.apply(null, values), max = Math.max.apply(null, values);
    if (max - min < 1) { max = min + 1; }
    var x = function (i) { return PAD + (i * (W - PAD * 2)) / (list.length - 1); };
    var y = function (v) { return H - PAD - ((v - min) * (H - PAD * 2)) / (max - min); };
    var pts = list.map(function (e, i) { return x(i).toFixed(1) + ',' + y(e.weight).toFixed(1); }).join(' ');
    var area = PAD + ',' + (H - PAD) + ' ' + pts + ' ' + (W - PAD) + ',' + (H - PAD);
    var grid = '';
    for (var g = 0; g <= 4; g += 1) {
      var gy = (H - PAD) - (g * (H - PAD * 2)) / 4;
      var gv = (min + (g * (max - min)) / 4).toFixed(1);
      grid += '<line x1="' + PAD + '" y1="' + gy + '" x2="' + (W - PAD) + '" y2="' + gy + '" class="chart-grid"/>' +
        '<text x="6" y="' + (gy + 4) + '" class="chart-label">' + gv + '</text>';
    }
    var dots = list.map(function (e, i) {
      return '<circle cx="' + x(i).toFixed(1) + '" cy="' + y(e.weight).toFixed(1) + '" r="3.5" class="chart-dot"><title>' + e.date + ' · ' + e.weight + ' kg</title></circle>';
    }).join('');
    var labels = '';
    var step = Math.ceil(list.length / 6);
    list.forEach(function (e, i) {
      if (i % step !== 0 && i !== list.length - 1) { return; }
      labels += '<text x="' + x(i).toFixed(1) + '" y="' + (H - 10) + '" class="chart-label" text-anchor="middle">' + e.date.slice(5) + '</text>';
    });
    wrap.innerHTML =
      '<svg class="line-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + t('pr.chartTitle') + '">' +
        '<defs>' +
          '<linearGradient id="chartGrad" x1="0" y1="0" x2="1" y2="0">' +
            '<stop offset="0%" stop-color="#A855F7"/><stop offset="100%" stop-color="#38BDF8"/>' +
          '</linearGradient>' +
          '<linearGradient id="chartArea" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0%" stop-color="#A855F7" stop-opacity=".45"/><stop offset="100%" stop-color="#A855F7" stop-opacity="0"/>' +
          '</linearGradient>' +
        '</defs>' +
        grid +
        '<polygon points="' + area + '" class="chart-area"/>' +
        '<polyline points="' + pts + '" class="chart-line"/>' +
        dots + labels +
      '</svg>';
  }

  function paintPrs() {
    var box = document.getElementById('prList');
    if (!box) { return; }
    if (!state.prs.length) {
      box.innerHTML = '<li class="empty-line">' + t('pr.prEmpty') + '</li>';
      return;
    }
    box.innerHTML = '';
    state.prs.slice().sort(function (a, b) { return b.weight - a.weight; }).forEach(function (pr, index) {
      var li = document.createElement('li');
      li.className = 'pr-item';
      li.innerHTML = '<div><b>' + pr.lift + '</b><span>' + pr.date + '</span></div>' +
        '<strong class="pr-value">' + pr.weight + ' kg</strong>' +
        '<button type="button" class="row-del" data-pr="' + index + '" aria-label="' + t('pr.delete') + '">×</button>';
      box.appendChild(li);
    });
  }

  function paintGoal() {
    var done = weekSessions();
    var bar = document.getElementById('goalBar');
    var note = document.getElementById('goalNote');
    var pct = Math.min(100, Math.round((done / state.goalSessions) * 100));
    if (bar) {
      bar.style.setProperty('--fill', pct + '%');
      bar.setAttribute('aria-valuenow', String(pct));
    }
    if (note) {
      note.textContent = done >= state.goalSessions
        ? t('pr.goalDone', { done: done, goal: state.goalSessions })
        : t('pr.goalLeft', { left: state.goalSessions - done, goal: state.goalSessions });
    }
    var field = document.getElementById('goalSessions');
    if (field && document.activeElement !== field) { field.value = state.goalSessions; }
  }

  function paintHistory() {
    var body = document.getElementById('historyBody');
    if (!body) { return; }
    var list = state.entries.slice().reverse();
    var empty = document.getElementById('historyEmpty');
    if (empty) { empty.hidden = list.length !== 0; }
    body.innerHTML = '';
    list.forEach(function (e) {
      var tr = document.createElement('tr');
      tr.innerHTML = '<td>' + e.date + '</td><td class="num">' + (e.weight != null ? e.weight + ' kg' : '—') + '</td>' +
        '<td class="num">' + (e.waist != null ? e.waist + ' cm' : '—') + '</td>' +
        '<td class="num">' + (e.sessions != null ? e.sessions : '—') + '</td>' +
        '<td>' + (e.notes || '') + '</td>' +
        '<td><button type="button" class="row-del" data-del="' + e.date + '" aria-label="' + t('pr.delete') + '">×</button></td>';
      body.appendChild(tr);
    });
    var week = document.getElementById('weekStats');
    if (week) {
      var done = weekSessions();
      week.textContent = t('pr.weekLine', { done: done, goal: state.goalSessions, total: state.entries.reduce(function (n, e) { return n + (e.sessions || 0); }, 0) });
    }
  }

  function paintAll() {
    paintKpis();
    paintChart();
    paintPrs();
    paintGoal();
    paintHistory();
  }

  /* ---------------------------------------------------------------- input */
  function today() { return new Date().toISOString().slice(0, 10); }

  function boot() {
    var form = document.getElementById('entryForm');
    if (!form) { return; }
    load();
    var dateField = document.getElementById('entryDate');
    if (dateField && !dateField.value) { dateField.value = today(); }
    paintAll();

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var err = document.getElementById('entryWeightError');
      var date = dateField.value;
      var weight = parseFloat(document.getElementById('entryWeight').value);
      if (!date) {
        if (err) { err.textContent = t('pr.invalidDate'); err.classList.add('is-shown'); }
        return;
      }
      if (!(weight >= 30 && weight <= 300)) {
        if (err) { err.textContent = t('pr.invalidWeight'); err.classList.add('is-shown'); }
        return;
      }
      if (err) { err.textContent = ''; err.classList.remove('is-shown'); }

      var existing = state.entries.filter(function (x) { return x.date === date; })[0];
      if (existing) {
        state.entries = state.entries.filter(function (x) { return x.date !== date; });
      }
      var waist = parseFloat(document.getElementById('entryWaist').value);
      var sessions = parseInt(document.getElementById('entrySessions').value, 10);
      state.entries.push({
        date: date,
        weight: weight,
        waist: isNaN(waist) ? null : waist,
        sessions: isNaN(sessions) ? 0 : sessions,
        notes: (document.getElementById('entryNotes').value || '').slice(0, 120)
      });
      state.entries.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
      save();
      paintAll();
      window.IronGenerator && window.IronGenerator.toast(existing ? t('pr.duplicate') : t('pr.saved'));
      form.reset();
      if (dateField) { dateField.value = today(); }
    });

    document.getElementById('historyBody').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-del]');
      if (!btn) { return; }
      var date = btn.getAttribute('data-del');
      if (!window.confirm(t('pr.confirmDelete', { date: date }))) { return; }
      state.entries = state.entries.filter(function (x) { return x.date !== date; });
      save();
      paintAll();
      window.IronGenerator && window.IronGenerator.toast(t('pr.deleted'));
    });

    var prForm = document.getElementById('prForm');
    if (prForm) {
      prForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var lift = document.getElementById('prLift').value;
        var weight = parseFloat(document.getElementById('prWeight').value);
        if (!(weight >= 1 && weight <= 500)) { return; }
        var existing = state.prs.filter(function (p) { return p.lift === lift; })[0];
        if (existing) {
          if (weight > existing.weight) { existing.weight = weight; existing.date = today(); }
        } else {
          state.prs.push({ lift: lift, weight: weight, date: today() });
        }
        save();
        paintPrs();
        window.IronGenerator && window.IronGenerator.toast(t('pr.prSaved'));
        document.getElementById('prWeight').value = '';
      });
    }

    document.getElementById('prList').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-pr]');
      if (!btn) { return; }
      var index = parseInt(btn.getAttribute('data-pr'), 10);
      var sorted = state.prs.slice().sort(function (a, b) { return b.weight - a.weight; });
      var target = sorted[index];
      state.prs = state.prs.filter(function (p) { return p !== target; });
      save();
      paintPrs();
    });

    var goalField = document.getElementById('goalSessions');
    if (goalField) {
      goalField.addEventListener('change', function () {
        var value = parseInt(goalField.value, 10);
        state.goalSessions = value >= 1 && value <= 7 ? value : 4;
        write(GOAL, state.goalSessions);
        paintGoal();
      });
    }

    document.querySelectorAll('[data-range]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var value = btn.getAttribute('data-range');
        state.range = value === 'all' ? 'all' : parseInt(value, 10);
        document.querySelectorAll('[data-range]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
        paintChart();
      });
    });

    var exportBtn = document.getElementById('exportBtn');
    if (exportBtn) {
      exportBtn.addEventListener('click', function () {
        var rows = [['date', 'weight_kg', 'waist_cm', 'sessions', 'notes']].concat(
          state.entries.map(function (e) { return [e.date, e.weight, e.waist == null ? '' : e.waist, e.sessions || 0, '"' + (e.notes || '').replace(/"/g, '""') + '"']; })
        );
        var csv = rows.map(function (r) { return r.join(','); }).join('\r\n');
        var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        var link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'ironfit-progress.csv';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(link.href);
      });
    }

    document.addEventListener('ironfit:lang', paintAll);
  }

  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', boot); } else { boot(); }

  window.IronProgress = { entries: function () { return state.entries; } };
})();
