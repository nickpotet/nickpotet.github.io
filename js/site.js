// Site behaviour: cookie consent, Yandex Metrika with goals, forms (leads, subscription), UTM capture.
(function () {
  var COUNTER = 34750595;
  var CONSENT_COOKIE = 'luch_consent';

  function getCookie(name) {
    var m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
    return m ? decodeURIComponent(m[1]) : null;
  }
  function setCookie(name, value, days) {
    document.cookie = name + '=' + encodeURIComponent(value) + '; path=/; max-age=' + days * 86400 + '; SameSite=Lax';
  }

  // ---------- Home slider ----------
  // The pictures of the slides after the first one load once the page has loaded, so they do not slow it down.
  window.addEventListener('load', function () {
    document.querySelectorAll('.hero__slide[data-bg]').forEach(function (slide) {
      slide.style.backgroundImage = "url('" + slide.getAttribute('data-bg') + "')";
      slide.removeAttribute('data-bg');
    });
  });

  // ---------- Yandex Metrika ----------
  // Decision 09.11.2026: Metrika runs right away; "Отказаться" switches it off and it is not loaded again.
  // The test copy (SITE_ENV=staging) is marked on <html> and never loads Metrika, whatever its domain.
  var isProduction = /(^|\.)luch-s\.com$/.test(location.hostname) && document.documentElement.dataset.env !== 'staging';
  var declined = getCookie(CONSENT_COOKIE) === 'declined';
  if (declined) window['disableYaCounter' + COUNTER] = true;

  function goal(name, params) {
    if (window.ym && !window['disableYaCounter' + COUNTER]) window.ym(COUNTER, 'reachGoal', name, params || {});
    if (window.__luchDebugGoals) window.__luchDebugGoals.push(name);
  }
  window.luchGoal = goal;

  if (isProduction && !declined) {
    (function (m, e, t, r, i, k, a) {
      m[i] = m[i] || function () { (m[i].a = m[i].a || []).push(arguments); };
      m[i].l = 1 * new Date();
      k = e.createElement(t); a = e.getElementsByTagName(t)[0];
      k.async = 1; k.src = r; a.parentNode.insertBefore(k, a);
    })(window, document, 'script', 'https://mc.yandex.ru/metrika/tag.js', 'ym');
    window.ym(COUNTER, 'init', { clickmap: true, trackLinks: true, accurateTrackBounce: true, webvisor: true });
  }

  // ---------- Cookie banner ----------
  function banner() {
    if (getCookie(CONSENT_COOKIE)) return;
    var box = document.createElement('div');
    box.className = 'cookie-banner';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', 'Использование cookie');
    box.innerHTML =
      '<p class="cookie-banner__text">Мы используем cookie и Яндекс Метрику, чтобы понимать, как улучшить сайт. ' +
      'Подробнее — в <a href="/privacy/">политике обработки персональных данных</a>.</p>' +
      '<div class="cookie-banner__actions">' +
      '<button type="button" class="btn btn--green" data-consent="accepted">Принять</button>' +
      '<button type="button" class="btn btn--outline" data-consent="declined">Отказаться</button></div>';
    box.addEventListener('click', function (e) {
      var choice = e.target.getAttribute && e.target.getAttribute('data-consent');
      if (!choice) return;
      setCookie(CONSENT_COOKIE, choice, 365);
      if (choice === 'declined') window['disableYaCounter' + COUNTER] = true;
      box.remove();
    });
    document.body.appendChild(box);
  }

  // ---------- Goals by action ----------
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var href = a.getAttribute('href');
    if (/^tel:/.test(href)) goal('phone_click');
    else if (/^mailto:/.test(href)) goal('email_click');
    else if (a.hasAttribute('download') || /\.(pdf|docx?|xlsx?|zip|rar|ies|ldt|dwg|rfa)(\?|$)/i.test(href)) goal('doc_download');
  });

  // ---------- UTM and yclid: remembered for the visit, sent with every form ----------
  var SOURCE_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'yclid'];
  try {
    var params = new URLSearchParams(location.search);
    if (SOURCE_KEYS.some(function (k) { return params.get(k); })) {
      var source = {};
      SOURCE_KEYS.forEach(function (k) { if (params.get(k)) source[k] = params.get(k); });
      sessionStorage.setItem('luch_source', JSON.stringify(source));
    }
  } catch (err) { /* storage may be blocked: forms still work without source */ }
  function storedSource() {
    try { return JSON.parse(sessionStorage.getItem('luch_source') || '{}'); } catch (err) { return {}; }
  }

  // ---------- Forms ----------
  var startedAt = Date.now();
  function message(form, text, ok) {
    var box = form.querySelector('.form-message');
    if (!box) {
      box = document.createElement('p');
      box.className = 'form-message';
      box.setAttribute('role', 'status');
      form.appendChild(box);
    }
    box.textContent = text;
    box.classList.toggle('form-message--error', !ok);
  }

  function prepare(form) {
    var fields = Object.assign({ page: location.pathname, startedAt: String(startedAt) }, storedSource());
    Object.keys(fields).forEach(function (name) {
      var input = form.querySelector('input[name="' + name + '"]');
      if (!input) {
        input = document.createElement('input');
        input.type = 'hidden';
        input.name = name;
        form.appendChild(input);
      }
      input.value = fields[name];
    });
  }

  document.querySelectorAll('form[data-form]').forEach(function (form) {
    prepare(form);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      prepare(form);
      var button = form.querySelector('[type="submit"]');
      var data = {};
      // Repeated names (table rows) are sent as arrays.
      new FormData(form).forEach(function (v, k) { data[k] = k in data ? [].concat(data[k], v) : v; });
      if (button) button.disabled = true;
      fetch(form.getAttribute('action'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(data),
      })
        .then(function (r) { return r.json().catch(function () { return { ok: false, message: 'Ошибка сервера' }; }); })
        .then(function (res) {
          message(form, res.message || (res.ok ? 'Отправлено' : 'Не удалось отправить'), res.ok);
          if (res.ok) {
            form.reset();
            form.dispatchEvent(new CustomEvent('luch:sent', { bubbles: true }));
            goal(form.getAttribute('data-form') === 'subscribe' ? 'subscribe' : 'lead_' + (data.type || 'kp'));
          }
        })
        .catch(function () { message(form, 'Не удалось отправить. Проверьте интернет или позвоните нам.', false); })
        .then(function () { if (button) button.disabled = false; });
    });
  });

  // After a plain (no-JS) form post the server redirects back with ?sent=1 or ?error=1.
  var q = new URLSearchParams(location.search);
  if (q.get('sent') || q.get('error')) {
    var first = document.querySelector('form[data-form]');
    if (first) message(first, q.get('sent') ? 'Спасибо! Заявка отправлена.' : 'Не удалось отправить, проверьте поля формы.', !!q.get('sent'));
  }

  // ---------- Missing images: a neutral placeholder instead of the browser's broken-image icon ----------
  // (legacy files newer than the last copy of the old site may be absent until the final sync)
  function placeholder(img) {
    if (img.dataset.broken) return;
    img.dataset.broken = '1';
    var box = document.createElement('span');
    box.className = (img.className || '') + ' img-fallback';
    box.setAttribute('aria-hidden', 'true');
    img.replaceWith(box);
  }
  document.addEventListener('error', function (e) {
    if (e.target && e.target.tagName === 'IMG') placeholder(e.target);
  }, true);
  document.querySelectorAll('img').forEach(function (img) {
    if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) placeholder(img);
  });

  // ---------- FAQ accordions: answers are in the HTML (readable without JS), collapsed once JS runs ----------
  // Opening and closing is handled by main.js (prototype section 28).
  document.querySelectorAll('[data-faq-answer]').forEach(function (a) { a.hidden = true; });

  // ---------- Article: the section being read is marked in the table of contents ----------
  var toc = document.querySelector('[data-article-toc]');
  if (toc && 'IntersectionObserver' in window) {
    var links = [].slice.call(toc.querySelectorAll('a'));
    var heads = links.map(function (a) { return document.getElementById(a.hash.slice(1)); });
    var mark = function () {
      var current = -1;
      heads.forEach(function (h, i) { if (h && h.getBoundingClientRect().top < 140) current = i; });
      links.forEach(function (a, i) {
        if (i === current) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
    };
    // Fires when a heading crosses the line under the sticky header, so there is no work on every scroll step.
    var watcher = new IntersectionObserver(mark, { rootMargin: '-140px 0px 0px 0px', threshold: [0, 1] });
    heads.forEach(function (h) { if (h) watcher.observe(h); });
  }

  banner();
})();
