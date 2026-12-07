// Designer tools: comparison and specification. Both are kept in this browser (localStorage);
// model data comes from /data/models.json, built from the CMS together with the site.
(function () {
  'use strict';

  var KEY = { compare: 'luch_compare', spec: 'luch_spec', project: 'luch_spec_project' };
  var COMPARE_MAX = 6;
  var COMPARE_MAX_PHONE = 4;
  var QTY_MAX = 100000;
  var phone = window.matchMedia('(max-width: 767px)');

  // ---------- Storage ----------
  function read(key, fallback) {
    try {
      var value = JSON.parse(localStorage.getItem(key));
      return value == null ? fallback : value;
    } catch (err) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (err) { /* private mode: works until reload */ }
    memory[key] = value;
    refresh();
  }
  var memory = {};
  function get(key, fallback) { return key in memory ? memory[key] : read(key, fallback); }

  function compareIds() {
    var list = get(KEY.compare, []);
    return Array.isArray(list) ? list.filter(function (id) { return typeof id === 'number'; }) : [];
  }
  function specItems() {
    var list = get(KEY.spec, []);
    return Array.isArray(list)
      ? list.filter(function (i) { return i && typeof i.id === 'number' && i.qty > 0; })
      : [];
  }
  function clampQty(v) {
    var n = Math.floor(Number(v));
    return !isFinite(n) || n < 1 ? 1 : Math.min(QTY_MAX, n);
  }

  // ---------- Model feed ----------
  var feedPromise;
  function feed() {
    if (!feedPromise) {
      feedPromise = fetch('/data/models.json', { credentials: 'same-origin' })
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (data) {
          data.byId = {};
          data.models.forEach(function (m) { data.byId[m.id] = m; });
          return data;
        });
    }
    return feedPromise;
  }

  // ---------- Formatting ----------
  var nf = new Intl.NumberFormat('ru-RU');
  var nf2 = new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  function rub(v) { return nf2.format(v) + ' ₽'; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function day(iso) {
    // "5 ноября 2026 г." without the final dot: the sentence adds its own.
    return new Date(iso).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Omsk' }).replace(/\.$/, '');
  }
  function goal(name) { if (window.luchGoal) window.luchGoal(name); }

  var ICON = {
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    minus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 12h12"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 6v12M6 12h12"/></svg>',
  };

  // ---------- Toast ----------
  var toast, toastTimer;
  function notify(text, link) {
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'tools-toast';
      toast.setAttribute('role', 'status');
      document.body.appendChild(toast);
    }
    toast.innerHTML = '<span>' + esc(text) + '</span>' + (link ? '<a href="' + link.href + '">' + esc(link.text) + '</a>' : '');
    toast.classList.remove('is-visible');
    void toast.offsetWidth; // restart the entrance
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('is-visible'); }, 4200);
  }

  // ---------- Actions ----------
  var COMPARE_URL = '/proektirovshchikam/sravnenie/';
  var SPEC_URL = '/proektirovshchikam/specifikaciya/';

  function toggleCompare(id) {
    var ids = compareIds();
    var at = ids.indexOf(id);
    if (at >= 0) {
      ids.splice(at, 1);
      write(KEY.compare, ids);
      renderCompare();
      notify('Модель убрана из сравнения');
      return;
    }
    var max = phone.matches ? COMPARE_MAX_PHONE : COMPARE_MAX;
    if (ids.length >= max) {
      notify('В сравнении уже ' + ids.length + ' моделей. Уберите одну, чтобы добавить новую.', { href: COMPARE_URL, text: 'К сравнению' });
      return;
    }
    ids.push(id);
    write(KEY.compare, ids);
    goal('compare_add');
    notify('Добавлено к сравнению', { href: COMPARE_URL, text: 'Сравнить (' + ids.length + ')' });
  }

  function addToSpec(id, sku, qty) {
    var items = specItems();
    var same = items.filter(function (i) { return i.id === id && (i.sku || '') === (sku || ''); })[0];
    if (same) same.qty = clampQty(same.qty + qty);
    else items.push({ id: id, sku: sku || '', qty: clampQty(qty) });
    write(KEY.spec, items);
    goal('spec_add');
    notify('Добавлено в спецификацию: ' + qty + ' шт.', { href: SPEC_URL, text: 'Открыть' });
  }

  // ---------- Counters and button states (every page) ----------
  function refresh() {
    var counts = { compare: compareIds().length, spec: specItems().length };
    document.querySelectorAll('[data-tools-count]').forEach(function (el) {
      var n = counts[el.getAttribute('data-tools-count')];
      var changed = el.textContent !== String(n);
      el.textContent = n;
      el.hidden = !n;
      // The visible number is part of the link's accessible name ("Спецификация, 3").
      var link = el.closest('a[aria-label]');
      if (link) link.setAttribute('aria-label', (link.getAttribute('title') || '') + (n ? ', ' + n : ''));
      if (changed && n) { el.classList.remove('is-bump'); void el.offsetWidth; el.classList.add('is-bump'); }
    });
    var ids = compareIds();
    document.querySelectorAll('[data-compare-toggle]').forEach(function (btn) {
      var on = ids.indexOf(Number(btn.getAttribute('data-compare-toggle'))) >= 0;
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      var label = btn.querySelector('[data-label]');
      if (label) label.textContent = on ? 'В сравнении' : 'Сравнить';
    });
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target : null;
    if (!t) return;
    var cmp = t.closest('[data-compare-toggle]');
    if (cmp) {
      e.preventDefault();
      toggleCompare(Number(cmp.getAttribute('data-compare-toggle')));
      return;
    }
    var add = t.closest('[data-spec-add]');
    if (add) {
      e.preventDefault();
      var box = add.closest('[data-spec-form]');
      var id = Number(add.getAttribute('data-spec-add') || (box && box.getAttribute('data-id')));
      var skuSel = box && box.querySelector('[data-spec-sku]');
      var qtyInput = box && box.querySelector('[data-qty]');
      addToSpec(id, skuSel ? skuSel.value : (add.getAttribute('data-sku') || ''), qtyInput ? clampQty(qtyInput.value) : clampQty(add.getAttribute('data-qty') || 1));
      return;
    }
    var step = t.closest('[data-qty-step]');
    if (step && step.closest('[data-spec-form]')) {
      var input = step.closest('[data-spec-form]').querySelector('[data-qty]');
      input.value = clampQty(Number(input.value) + Number(step.getAttribute('data-qty-step')));
    }
  });

  // Another tab changed the lists: follow it.
  window.addEventListener('storage', function (e) {
    if (e.key === KEY.compare || e.key === KEY.spec) {
      delete memory[e.key];
      refresh();
      renderPages();
    }
  });

  // ---------- Shared page states ----------
  function setFilled(root, filled) {
    root.querySelectorAll('[data-when-filled]').forEach(function (el) { el.hidden = !filled; });
    root.querySelectorAll('[data-when-empty]').forEach(function (el) { el.hidden = filled; });
  }
  function loadError(root) {
    root.innerHTML = '<div class="tools-empty"><p class="tools-empty__title">Не удалось загрузить данные</p>' +
      '<p class="tools-empty__text">Проверьте интернет и обновите страницу.</p></div>';
  }

  // ---------- Comparison page ----------
  var compareRoot = document.querySelector('[data-compare-page]');
  function renderCompare() {
    if (!compareRoot) return;
    var ids = compareIds();
    if (!ids.length) { setFilled(compareRoot, false); return; }
    feed().then(function (data) {
      var models = ids.map(function (id) { return data.byId[id]; }).filter(Boolean);
      if (models.length !== ids.length) write(KEY.compare, models.map(function (m) { return m.id; }));
      setFilled(compareRoot, models.length > 0);
      if (!models.length) return;

      var head = '<th scope="col" class="compare-table__corner"><span class="compare-table__count">' + models.length +
        ' ' + plural(models.length, 'модель', 'модели', 'моделей') + '</span></th>' + models.map(function (m) {
        return '<th scope="col" class="compare-model">' +
          '<button type="button" class="compare-model__remove" data-compare-toggle="' + m.id + '" aria-label="Убрать ' + esc(m.title) + ' из сравнения">' + ICON.close + '</button>' +
          '<a class="compare-model__image" href="' + esc(m.path) + '" tabindex="-1">' +
          (m.image ? '<img src="' + esc(m.image) + '" alt="" loading="lazy">' : '<span>Фото готовится</span>') + '</a>' +
          '<span class="compare-model__category">' + esc(m.category) + '</span>' +
          '<a class="compare-model__title" href="' + esc(m.path) + '">' + esc(m.title) + '</a>' +
          '<span class="compare-model__price">' + (m.price ? rub(m.price) : 'Цена по запросу') + '</span>' +
          '<button type="button" class="btn btn--green compare-model__add" data-spec-add="' + m.id + '">В спецификацию</button>' +
          '</th>';
      }).join('');

      var rows = [];
      data.specs.forEach(function (def) {
        var values = models.map(function (m) { return m.specs[def.key] || ''; });
        if (!values.some(Boolean)) return;
        rows.push({ label: def.label, values: values });
      });
      rows.push({
        label: 'Артикулы',
        values: models.map(function (m) {
          return m.variants.length ? m.variants.map(function (v) { return v.sku; }).join(', ') : '';
        }),
      });

      var body = rows.map(function (r) {
        var filled = r.values.filter(Boolean);
        var same = models.length > 1 && filled.length === r.values.length && filled.every(function (v) { return v === filled[0]; });
        return '<tr class="' + (same ? 'is-same' : 'is-diff') + '"><th scope="row">' + esc(r.label) + '</th>' +
          r.values.map(function (v) { return '<td>' + (v ? esc(v) : '<span class="compare-table__none">—</span>') + '</td>'; }).join('') + '</tr>';
      }).join('');

      var table = compareRoot.querySelector('[data-compare-table]');
      table.innerHTML = '<table class="compare-table" style="--cols:' + models.length + '"><thead><tr>' + head + '</tr></thead><tbody>' + body + '</tbody></table>';
      compareRoot.classList.toggle('is-diff-only', compareRoot.querySelector('[data-compare-diff]').checked);
    }).catch(function () { loadError(compareRoot); });
  }
  if (compareRoot) {
    compareRoot.querySelector('[data-compare-diff]').addEventListener('change', function (e) {
      compareRoot.classList.toggle('is-diff-only', e.target.checked);
    });
    compareRoot.querySelector('[data-compare-clear]').addEventListener('click', function () {
      write(KEY.compare, []);
      renderCompare();
    });
  }

  function plural(n, one, few, many) {
    var m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return one;
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
    return many;
  }

  // ---------- Specification page ----------
  var specRoot = document.querySelector('[data-spec-page]');
  var specRequest = document.querySelector('[data-spec-request]');
  function syncRequest() {
    if (!specRequest) return;
    var items = specItems();
    specRequest.hidden = !items.length;
    specRequest.querySelector('[data-spec-items]').value = JSON.stringify(items);
    specRequest.querySelector('[data-spec-project-field]').value = get(KEY.project, '') || '';
  }

  function variantLabel(v) {
    var attrs = Object.keys(v.attributes).map(function (k) { return v.attributes[k]; }).join(', ');
    return v.sku + (attrs ? ' · ' + attrs : '');
  }

  function renderSpec() {
    if (!specRoot) return;
    var items = specItems();
    syncRequest();
    if (!items.length) { setFilled(specRoot, false); return; }
    feed().then(function (data) {
      var known = items.filter(function (i) { return data.byId[i.id]; });
      if (known.length !== items.length) { write(KEY.spec, known); items = known; syncRequest(); }
      setFilled(specRoot, items.length > 0);
      if (!items.length) return;

      var total = 0, unpriced = 0, priceDate = '';
      var html = items.map(function (item, index) {
        var m = data.byId[item.id];
        var sum = m.price ? m.price * item.qty : null;
        if (sum) total += sum; else unpriced++;
        if (m.priceDate && m.priceDate > priceDate) priceDate = m.priceDate;
        var sku = '';
        if (m.variants.length > 1) {
          sku = '<label class="spec-row__sku"><span class="visually-hidden">Исполнение</span><select data-row-sku>' +
            '<option value=""' + (item.sku ? '' : ' selected') + '>Выберите исполнение</option>' +
            m.variants.map(function (v) {
              return '<option value="' + esc(v.sku) + '"' + (v.sku === item.sku ? ' selected' : '') + '>' + esc(variantLabel(v)) + '</option>';
            }).join('') + '</select></label>';
        } else if (m.variants.length === 1) {
          sku = '<span class="spec-row__meta">Артикул ' + esc(m.variants[0].sku) + '</span>';
        }
        return '<div class="spec-row" role="listitem" data-index="' + index + '">' +
          '<a class="spec-row__image" href="' + esc(m.path) + '" tabindex="-1" aria-hidden="true">' +
          (m.image ? '<img src="' + esc(m.image) + '" alt="" loading="lazy">' : '') + '</a>' +
          '<div class="spec-row__info"><span class="spec-row__category">' + esc(m.category) + '</span>' +
          '<a class="spec-row__title" href="' + esc(m.path) + '">' + esc(m.title) + '</a>' + sku + '</div>' +
          '<div class="qty" role="group" aria-label="Количество">' +
          '<button type="button" class="qty__btn" data-row-step="-1" aria-label="Меньше">' + ICON.minus + '</button>' +
          '<input class="qty__input" type="number" inputmode="numeric" min="1" max="' + QTY_MAX + '" value="' + item.qty + '" data-row-qty aria-label="Количество, шт.">' +
          '<button type="button" class="qty__btn" data-row-step="1" aria-label="Больше">' + ICON.plus + '</button></div>' +
          '<div class="spec-row__price"><span class="spec-row__caption">Цена</span>' + (m.price ? rub(m.price) : 'по запросу') + '</div>' +
          '<div class="spec-row__sum"><span class="spec-row__caption">Сумма</span>' + (sum ? rub(sum) : '—') + '</div>' +
          '<button type="button" class="spec-row__remove" data-row-remove aria-label="Убрать ' + esc(m.title) + ' из спецификации">' + ICON.close + '</button>' +
          '</div>';
      }).join('');

      var list = specRoot.querySelector('[data-spec-list]');
      var focused = document.activeElement && list.contains(document.activeElement) ? document.activeElement : null;
      var focusIndex = focused && focused.closest('.spec-row') ? focused.closest('.spec-row').getAttribute('data-index') : null;
      var focusRole = focused ? ['data-row-qty', 'data-row-sku'].filter(function (a) { return focused.hasAttribute(a); })[0] : null;
      list.innerHTML = html;
      if (focusIndex != null && focusRole) {
        var again = list.querySelector('.spec-row[data-index="' + focusIndex + '"] [' + focusRole + ']');
        if (again) again.focus();
      }

      specRoot.querySelector('[data-spec-total]').textContent = rub(Math.round(total * 100) / 100);
      specRoot.querySelector('[data-spec-note]').textContent =
        (unpriced ? 'Позиции с ценой по запросу в итог не входят. ' : '') +
        'Цены розничные, с НДС' + (priceDate ? ', на ' + day(priceDate) : '') + '. Не является публичной офертой.';
    }).catch(function () { loadError(specRoot); });
  }

  function updateItem(index, change) {
    var items = specItems();
    if (!items[index]) return;
    change(items[index], items);
    write(KEY.spec, items.filter(function (i) { return i.qty > 0; }));
    renderSpec();
  }

  if (specRoot) {
    var project = specRoot.querySelector('[data-spec-project]');
    project.value = get(KEY.project, '') || '';
    project.addEventListener('input', function () { write(KEY.project, project.value.slice(0, 150)); syncRequest(); });

    specRoot.addEventListener('click', function (e) {
      var row = e.target.closest('.spec-row');
      var index = row ? Number(row.getAttribute('data-index')) : -1;
      var step = e.target.closest('[data-row-step]');
      if (step) {
        updateItem(index, function (item) { item.qty = clampQty(item.qty + Number(step.getAttribute('data-row-step'))); });
        return;
      }
      if (e.target.closest('[data-row-remove]')) {
        updateItem(index, function (item) { item.qty = 0; });
        return;
      }
      var exp = e.target.closest('[data-spec-export]');
      if (exp) exportSpec(exp);
      if (e.target.closest('[data-spec-clear]') && window.confirm('Очистить спецификацию?')) {
        write(KEY.spec, []);
        renderSpec();
      }
    });
    specRoot.addEventListener('change', function (e) {
      var row = e.target.closest('.spec-row');
      if (!row) return;
      var index = Number(row.getAttribute('data-index'));
      if (e.target.hasAttribute('data-row-qty')) {
        updateItem(index, function (item) { item.qty = clampQty(e.target.value); });
      } else if (e.target.hasAttribute('data-row-sku')) {
        updateItem(index, function (item, items) {
          var twin = items.filter(function (i) { return i !== item && i.id === item.id && i.sku === e.target.value; })[0];
          if (twin) { twin.qty = clampQty(twin.qty + item.qty); item.qty = 0; } else item.sku = e.target.value;
        });
      }
    });
  }

  function exportSpec(button) {
    var format = button.getAttribute('data-spec-export');
    var box = specRoot.querySelector('[data-spec-message]');
    var label = button.textContent;
    button.disabled = true;
    button.textContent = 'Готовим файл…';
    box.hidden = true;
    fetch('/api/spec/export', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        format: format,
        items: specItems(),
        project: get(KEY.project, '') || '',
      }),
    })
      .then(function (r) {
        if (!r.ok) return r.json().catch(function () { return {}; }).then(function (res) { throw new Error(res.message || ''); });
        var name = (/filename="([^"]+)"/.exec(r.headers.get('Content-Disposition') || '') || [])[1] || 'specifikaciya.' + format;
        return r.blob().then(function (blob) {
          var url = URL.createObjectURL(blob);
          var a = document.createElement('a');
          a.href = url;
          a.download = name;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
          goal('doc_download');
        });
      })
      .catch(function (err) {
        box.hidden = false;
        box.classList.add('form-message--error');
        box.textContent = (err && err.message) || 'Не удалось подготовить файл. Попробуйте ещё раз или позвоните нам.';
      })
      .then(function () { button.disabled = false; button.textContent = label; });
  }

  function renderPages() { renderCompare(); renderSpec(); }

  refresh();
  renderPages();
})();
