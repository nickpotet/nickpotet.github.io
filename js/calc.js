// Savings calculator (/calculator/). Formula from the old site:
//   yearly cost = power, kW × lamps × tariff × hours a day × 365;
//   ЛУЧ-220-С with a sensor works 1 h (ФА) or the equivalent of 6 h (ДФА) a day instead of the lamp's hours.
// Payback = price of all luminaires / monthly saving (the old site divided the price of one luminaire).
(function () {
  'use strict';
  var cfg = window.__calc;
  var form = document.querySelector('[data-calc]');
  if (!cfg || !form) return;

  var rub = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });
  function money(v) { return rub.format(Math.round(v)) + ' ₽'; }
  function num(name, min, max, fallback) {
    var v = parseFloat(String(form.elements[name].value).replace(',', '.'));
    return isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
  }
  function checked(name) { return form.querySelector('input[name="' + name + '"]:checked').value; }
  function months(n) {
    var m = Math.ceil(n);
    var w = m % 10 === 1 && m % 100 !== 11 ? 'месяц' : m % 10 >= 2 && m % 10 <= 4 && (m % 100 < 12 || m % 100 > 14) ? 'месяца' : 'месяцев';
    return m + ' ' + w;
  }
  function out(key, text) { form.querySelector('[data-out="' + key + '"]').textContent = text; }

  function compute() {
    var type = checked('type');
    var oldW = Number(checked('power'));
    var pair = cfg.powers.filter(function (p) { return p[0] === oldW; })[0];
    var ledW = pair[1];
    var count = Math.round(num('count', 1, 10000, 10));
    var tariff = num('tariff', 0.5, 30, 7);
    var hours = Number(checked('hours'));
    var ledHours = cfg.hoursByType[type] || hours;

    var oldYear = oldW / 1000 * count * tariff * hours * 365;
    var newYear = ledW / 1000 * count * tariff * ledHours * 365;
    var saving = oldYear - newYear;
    var model = (cfg.models[type] || {})[ledW];
    var payback = model && saving > 0 ? (model.price * count) / (saving / 12) : null;

    form.querySelector('[data-calc-led]').textContent = ledW + ' Вт';
    out('year', money(saving));
    out('decade', money(saving * 10));
    out('payback', payback == null ? '—' : payback < 1 ? 'меньше месяца' : months(payback));
    out('oldMonth', money(oldYear / 12));
    out('newMonth', money(newYear / 12));
    chart(oldYear, newYear);

    var box = form.querySelector('[data-calc-model]');
    box.hidden = !model;
    if (model) {
      var link = box.querySelector('[data-model-link]');
      link.textContent = model.title;
      link.href = model.path;
      box.querySelector('[data-model-price]').textContent = money(model.price) + ' за шт. · ' + count + ' шт. — ' + money(model.price * count);
      var add = box.querySelector('[data-calc-add]');
      add.setAttribute('data-spec-add', model.id);
      add.setAttribute('data-qty', count);
      var hidden = document.querySelector('#requestForm input[name="model"]');
      if (!hidden) {
        hidden = document.createElement('input');
        hidden.type = 'hidden';
        hidden.name = 'model';
        var target = document.querySelector('#requestForm form');
        if (target) target.appendChild(hidden);
      }
      hidden.value = model.title + ', ' + count + ' шт. (из калькулятора)';
    }
  }

  // Cumulative cost over 10 years: two straight lines from zero, drawn as inline SVG.
  function chart(oldYear, newYear) {
    // The chart is drawn at its real width so axis labels keep a readable size on phones.
    var box = form.querySelector('[data-calc-chart]');
    var W = Math.max(280, Math.round(box.clientWidth || 560)), H = W < 420 ? 200 : 220, L = 48, R = 12, T = 12, B = 28;
    var max = Math.max(oldYear * 10, 1);
    var step = Math.pow(10, Math.floor(Math.log10(max / 4)));
    var nice = [1, 2, 2.5, 5, 10].map(function (k) { return k * step; }).filter(function (s) { return max / s <= 5; })[0] || step * 10;
    var top = Math.ceil(max / nice) * nice;
    function x(year) { return L + (W - L - R) * year / 10; }
    function y(v) { return T + (H - T - B) * (1 - v / top); }
    var short = new Intl.NumberFormat('ru-RU', { notation: 'compact', maximumFractionDigits: 1 });
    var grid = '';
    for (var v = 0; v <= top + 1e-9; v += nice) {
      grid += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '" class="calc-chart__grid"/>' +
        '<text x="' + (L - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end" class="calc-chart__tick">' + short.format(v) + '</text>';
    }
    for (var yr = 0; yr <= 10; yr += 2) {
      grid += '<text x="' + x(yr) + '" y="' + (H - 8) + '" text-anchor="middle" class="calc-chart__tick">' + (yr ? yr + ' г.' : '0') + '</text>';
    }
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Лампы накаливания: ' + money(oldYear * 10) +
      ' за 10 лет, ЛУЧ-220-С: ' + money(newYear * 10) + '">' + grid +
      '<path d="M' + x(0) + ' ' + y(0) + ' L' + x(10) + ' ' + y(oldYear * 10) + ' L' + x(10) + ' ' + y(newYear * 10) + ' Z" class="calc-chart__gap"/>' +
      '<line x1="' + x(0) + '" y1="' + y(0) + '" x2="' + x(10) + '" y2="' + y(oldYear * 10) + '" class="calc-chart__old"/>' +
      '<line x1="' + x(0) + '" y1="' + y(0) + '" x2="' + x(10) + '" y2="' + y(newYear * 10) + '" class="calc-chart__new"/>' +
      '</svg>' +
      '<div class="calc-chart__legend"><span class="calc-chart__key calc-chart__key--old">Лампы накаливания · ' + money(oldYear * 10) +
      '</span><span class="calc-chart__key calc-chart__key--new">ЛУЧ-220-С · ' + money(newYear * 10) + '</span></div>';
    box.innerHTML = svg;
  }

  var resizeTimer;
  window.addEventListener('resize', function () { clearTimeout(resizeTimer); resizeTimer = setTimeout(compute, 150); });
  form.addEventListener('input', compute);
  form.addEventListener('change', compute);
  compute();
})();
