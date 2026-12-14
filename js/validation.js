/* ==========================================================================
   IRONFIT — validation.js
   Client-side validation for the join form. Native constraints do the basics;
   this adds live feedback, a password strength meter and a character counter.
   ========================================================================== */
(function () {
  'use strict';

  var t = function (k, v) { return window.IronI18n.t(k, v); };

  function setError(field, errorId, message) {
    var el = document.getElementById(errorId);
    if (el) {
      el.textContent = message || '';
      el.classList.toggle('is-shown', Boolean(message));
    }
    if (field) { field.setAttribute('aria-invalid', message ? 'true' : 'false'); }
  }

  function strength(password) {
    var score = 0;
    if (password.length >= 8) { score += 1; }
    if (password.length >= 12) { score += 1; }
    if (/[A-Z]/.test(password) && /[a-z]/.test(password)) { score += 1; }
    if (/\d/.test(password)) { score += 1; }
    if (/[^A-Za-z0-9]/.test(password)) { score += 1; }
    return Math.min(3, Math.max(1, Math.ceil(score / 2)));
  }

  function boot() {
    var form = document.getElementById('joinForm');
    if (!form) { return; }

    var name = document.getElementById('fullName');
    var email = document.getElementById('email');
    var password = document.getElementById('password');
    var phone = document.getElementById('phone');
    var goal = document.getElementById('memberGoal');
    var message = document.getElementById('message');
    var terms = document.getElementById('terms');
    var counter = document.getElementById('messageCount');
    var hint = document.getElementById('passwordHint');
    var status = document.getElementById('formStatus');
    var toggle = document.getElementById('togglePassword');

    function countChars() {
      if (counter && message) {
        counter.textContent = t('ct.charCount', { n: message.value.length, max: 600 });
      }
    }
    if (message) {
      countChars();
      message.addEventListener('input', function () {
        countChars();
        if (message.value.length >= 20) { setError(message, 'messageError', ''); }
      });
    }

    if (toggle && password) {
      toggle.addEventListener('click', function () {
        var shown = password.type === 'text';
        password.type = shown ? 'password' : 'text';
        toggle.setAttribute('aria-pressed', String(!shown));
        toggle.textContent = shown ? t('ct.show') : t('ct.hide');
      });
    }

    if (password && hint) {
      password.addEventListener('input', function () {
        if (!password.value) {
          hint.textContent = t('ct.passwordHint');
          hint.removeAttribute('data-strength');
          return;
        }
        var level = strength(password.value);
        hint.textContent = t('ct.pw' + level);
        hint.setAttribute('data-strength', String(level));
        if (password.value.length >= 8) { setError(password, 'passwordError', ''); }
      });
    }

    if (name) {
      name.addEventListener('blur', function () {
        var ok = name.value.trim().length >= 3;
        setError(name, 'fullNameError', ok ? '' : t('ct.errName'));
      });
    }

    if (email) {
      email.addEventListener('blur', function () {
        var ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim());
        setError(email, 'emailError', ok ? '' : t('ct.errEmail'));
      });
    }

    if (phone) {
      phone.addEventListener('blur', function () {
        var value = phone.value.trim();
        var ok = !value || /^[+]?[\d\s()-]{8,20}$/.test(value);
        setError(phone, 'phoneError', ok ? '' : t('ct.errPhone'));
      });
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var problems = [];

      if (name && name.value.trim().length < 3) { setError(name, 'fullNameError', t('ct.errName')); problems.push(name); }
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim())) { setError(email, 'emailError', t('ct.errEmail')); problems.push(email); }
      if (password && password.value.length < 8) { setError(password, 'passwordError', t('ct.errPassword')); problems.push(password); }
      if (phone && phone.value.trim() && !/^[+]?[\d\s()-]{8,20}$/.test(phone.value.trim())) { setError(phone, 'phoneError', t('ct.errPhone')); problems.push(phone); }
      if (goal && !goal.value) { setError(goal, 'memberGoalError', t('ct.errGoal')); problems.push(goal); }
      if (message && message.value.trim().length < 20) { setError(message, 'messageError', t('ct.errMessage')); problems.push(message); }
      if (terms && !terms.checked) { setError(terms, 'termsError', t('ct.errTerms')); problems.push(terms); }

      var membership = document.querySelector('input[name="membership"]:checked');
      if (!membership) {
        setError(null, 'membershipError', t('ct.errMembership'));
        problems.push(document.querySelector('input[name="membership"]'));
      } else {
        setError(null, 'membershipError', '');
      }

      if (problems.length) {
        if (status) { status.textContent = t('ct.fixErrors'); status.className = 'form-status is-error'; }
        if (problems[0] && problems[0].focus) { problems[0].focus(); }
        return;
      }

      // Demo build: there is no server behind this form, and we say so.
      if (status) {
        status.textContent = t('ct.ok');
        status.className = 'form-status is-ok';
      }
      form.reset();
      countChars();
      if (hint) { hint.textContent = t('ct.passwordHint'); hint.removeAttribute('data-strength'); }
      ['fullNameError', 'emailError', 'passwordError', 'phoneError', 'memberGoalError', 'messageError', 'termsError', 'membershipError'].forEach(function (id) {
        setError(null, id, '');
      });
    });

    document.addEventListener('ironfit:lang', countChars);
  }

  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', boot); } else { boot(); }
})();
