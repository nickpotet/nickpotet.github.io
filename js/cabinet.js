// Designer cabinet: one script for /proektirovshchikam/ (sign-in), /user/, /projects/, /bonus/.
// Talks to /api/cabinet/* (CMS). All text from the server is put into the page with textContent, never as HTML.
(function () {
  var root = document.getElementById('cabinet');
  if (!root) return;
  var page = root.getAttribute('data-cabinet');
  var BASE = '/api/cabinet';
  var nf = new Intl.NumberFormat('ru-RU');
  var state = { me: null };

  // ---------- helpers ----------
  function h(tag, props) {
    var node = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      var v = props[k];
      if (v === null || v === undefined || v === false) return;
      if (k === 'class') node.className = v;
      else if (k === 'text') node.textContent = v;
      else if (k.slice(0, 2) === 'on') node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v === true ? '' : v);
    });
    for (var i = 2; i < arguments.length; i++) append(node, arguments[i]);
    return node;
  }
  function append(node, child) {
    if (child === null || child === undefined || child === false) return;
    if (Array.isArray(child)) return child.forEach(function (c) { append(node, c); });
    node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
  }
  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); return node; }
  function money(n) { return nf.format(Math.round(n || 0)); }
  function day(iso) { return iso ? new Date(iso).toLocaleDateString('ru-RU') : ''; }
  function sum(n) { return n || n === 0 ? money(n) + ' ₽' : '—'; }

  function api(path, options) {
    options = options || {};
    var init = { method: options.method || 'GET', credentials: 'same-origin', headers: { Accept: 'application/json' } };
    if (options.json) { init.method = 'POST'; init.headers['Content-Type'] = 'application/json'; init.body = JSON.stringify(options.json); }
    if (options.form) { init.method = 'POST'; init.body = options.form; }
    return fetch(BASE + path, init).then(function (r) {
      return r.json().catch(function () { return { ok: false, message: 'Ошибка сервера' }; });
    }).catch(function () { return { ok: false, message: 'Нет связи с сервером. Проверьте интернет.' }; });
  }

  function notice(text, ok) { return h('p', { class: 'form-message' + (ok ? '' : ' form-message--error'), role: ok ? 'status' : 'alert', text: text }); }
  function say(box, text, ok) { clear(box); if (text) box.appendChild(notice(text, ok)); }
  function field(label, input, hint) {
    return h('label', { class: 'cab-field' }, h('span', { class: 'form-label', text: label }), input, hint ? h('span', { class: 'cab-hint', text: hint }) : null);
  }
  function input(name, props) {
    return h('input', Object.assign({ class: 'form-input', name: name, type: 'text' }, props || {}));
  }
  function button(label, onclick, kind) {
    return h('button', { class: 'btn ' + (kind || 'btn--green'), type: 'button', onclick: onclick, text: label });
  }
  function busy(btn, fn) {
    return function (e) {
      if (e && e.preventDefault) e.preventDefault();
      btn.disabled = true;
      Promise.resolve(fn()).then(function () { btn.disabled = false; }, function () { btn.disabled = false; });
    };
  }
  function nav() {
    var items = [['/proektirovshchikam/projects/', 'projects', 'Проекты'], ['/proektirovshchikam/bonus/', 'bonus', 'Бонусы'], ['/proektirovshchikam/user/', 'user', 'Профиль'],
      ['/proektirovshchikam/specifikaciya/', '', 'Спецификация'], ['/proektirovshchikam/sravnenie/', '', 'Сравнение']];
    return h('nav', { class: 'cab-nav', 'aria-label': 'Кабинет' }, items.map(function (i) {
      return h('a', { class: 'cab-nav__link' + (i[1] === page ? ' is-active' : ''), href: i[0], text: i[2] });
    }));
  }
  function logoutButton() {
    return button('Выйти', function () { api('/logout', { json: {} }).then(function () { location.href = '/proektirovshchikam/'; }); }, 'btn--line');
  }
  function oauthUrl(provider, link) {
    // On the sign-in page the target is the page the visitor came from (?next=, checked by the server); elsewhere this page.
    var next = location.pathname === '/proektirovshchikam/'
      ? new URLSearchParams(location.search).get('next') || '/proektirovshchikam/projects/'
      : location.pathname;
    var p = new URLSearchParams({ next: next });
    if (link) p.set('link', '1');
    return BASE + '/oauth/' + provider + '/start?' + p.toString();
  }

  // ---------- sign-in ----------
  // Messages after Yandex ID / VK ID sign-in (?cab=<code> from the CMS). Only these texts are ever shown:
  // text taken from the address would let anyone put their own "official" notice on the page.
  var CAB_MESSAGES = {
    disabled: 'Этот способ входа ещё не подключён. Войдите по e-mail и паролю.',
    cancelled: 'Вход отменён.',
    expired: 'Вход не удался: ссылка устарела. Попробуйте ещё раз.',
    failed: 'Вход не удался. Попробуйте ещё раз или войдите по e-mail.',
    blocked: 'Доступ к кабинету закрыт. Напишите нам: sale@ominteh.ru.',
    'linked-elsewhere': 'Этот вход уже привязан к другому профилю.',
    'email-exists': 'Профиль с таким e-mail уже есть. Войдите по e-mail и паролю, а этот вход привяжите в профиле.',
    consent: 'Для регистрации нужно согласие на обработку персональных данных.'
  };
  function loginView(info) {
    var wrap = h('div', { class: 'cab-login' });
    var msg = h('div', { 'aria-live': 'polite' });
    var q = new URLSearchParams(location.search);
    if (q.get('cab')) msg.appendChild(notice(CAB_MESSAGES[q.get('cab')] || CAB_MESSAGES.failed, false));

    // Cabinet.astro has already taken the token out of the address (it must not reach Metrika).
    var resetToken = window.__cabResetToken || '';
    if (resetToken) {
      var pw = input('password', { type: 'password', autocomplete: 'new-password', required: 'required' });
      var rbox = h('div');
      var rbtn = h('button', { class: 'btn btn--green', type: 'submit', text: 'Сохранить пароль' });
      wrap.appendChild(h('form', { class: 'cab-card', onsubmit: busy(rbtn, function () {
        return api('/reset', { json: { token: resetToken, password: pw.value } }).then(function (r) {
          if (r.ok) location.href = '/proektirovshchikam/projects/'; else say(rbox, r.message, false);
        });
      }) }, h('h2', { class: 'cab-card__title', text: 'Новый пароль' }), field('Пароль', pw, 'От 8 знаков, не только цифры'), rbtn, rbox));
      return wrap;
    }

    var consent = h('input', { type: 'checkbox', id: 'cab-consent' });
    var consentBox = h('label', { class: 'cab-consent', for: 'cab-consent' }, consent,
      h('span', null, 'Я согласен на ', h('a', { href: info.consent, target: '_blank', rel: 'noopener', text: 'обработку персональных данных' })));
    var providers = h('div', { class: 'cab-providers' });
    (info.providers || []).forEach(function (p) {
      providers.appendChild(h('a', { class: 'btn btn--dark cab-provider', href: oauthUrl(p.name), 'data-provider': p.name, text: 'Войти через ' + p.title, onclick: function (e) {
        e.preventDefault();
        var url = oauthUrl(p.name) + (consent.checked ? '&consent=1' : '');
        location.href = url;
      } }));
    });
    var social = h('div', { class: 'cab-card' },
      h('h2', { class: 'cab-card__title', text: 'Вход и регистрация' }),
      info.providers && info.providers.length
        ? [h('p', { class: 'cab-hint', text: 'Новым проектировщикам: войдите через Яндекс ID или VK ID, отдельной регистрации нет. SMS не нужны.' }), consentBox, providers]
        : h('p', { class: 'cab-hint', text: 'Вход через Яндекс ID и VK ID подключается. Пока можно войти по e-mail и паролю, если вы уже работали в кабинете на старом сайте.' }));

    var email = input('email', { type: 'email', autocomplete: 'username', required: 'required' });
    var pass = input('password', { type: 'password', autocomplete: 'current-password', required: 'required' });
    var lbox = h('div', { 'aria-live': 'polite' });
    var lbtn = h('button', { class: 'btn btn--green', type: 'submit', text: 'Войти' });
    var forgot = h('button', { class: 'cab-link cab-link--button', type: 'button', text: 'Забыли пароль?', onclick: function () {
      if (!email.value) { say(lbox, 'Введите e-mail, мы отправим на него ссылку.', false); return; }
      api('/forgot', { json: { email: email.value } }).then(function (r) { say(lbox, r.message, r.ok); });
    } });
    var form = h('form', { class: 'cab-card', onsubmit: busy(lbtn, function () {
      // The server checks "next" (a path on this site only) and answers with the page to open.
      var next = new URLSearchParams(location.search).get('next') || '';
      return api('/login', { json: { email: email.value, password: pass.value, next: next } }).then(function (r) {
        if (r.ok) location.href = r.next || '/proektirovshchikam/projects/'; else say(lbox, r.message, false);
      });
    }) }, h('h2', { class: 'cab-card__title', text: 'Вход по e-mail' }), field('E-mail', email), field('Пароль', pass), h('div', { class: 'cab-actions' }, lbtn, forgot), lbox);

    wrap.appendChild(msg);
    wrap.appendChild(h('div', { class: 'cab-grid' }, social, form));
    return wrap;
  }

  // ---------- home ----------
  function programme(rules) {
    return h('div', { class: 'cab-card cab-about' },
      h('h2', { class: 'cab-card__title', text: 'Бонусная программа для проектировщиков' }),
      h('p', null, 'Загрузите проект, в котором применены светильники ЛУЧ-С. После проверки менеджером вы получите условные бонусы, а когда оборудование будет закуплено и реализация подтверждена, они станут фактическими.'),
      h('ul', { class: 'cab-list' },
        h('li', null, rules.percent + '% от суммы оборудования ЛУЧ-С в проекте.'),
        h('li', null, '1 бонус = ' + rules.rubPerBonus + ' ₽.'),
        h('li', null, 'Проект принимается от ' + money(rules.minSum) + ' ₽.'),
        h('li', null, 'Файлы проектов видите только вы и менеджер завода.')));
  }

  function homeView(info) {
    clear(root);
    if (!info.user) {
      root.appendChild(programme(info.rules));
      root.appendChild(loginView(info));
      return;
    }
    root.appendChild(nav());
    root.appendChild(h('div', { class: 'cab-card' }, h('h2', { class: 'cab-card__title', text: 'Здравствуйте, ' + (info.user.name || 'коллега') + '!' }),
      h('p', null, 'Здесь вы загружаете проекты и следите за бонусами.'),
      h('div', { class: 'cab-actions' }, h('a', { class: 'btn btn--green', href: '/proektirovshchikam/projects/', text: 'Мои проекты' }), h('a', { class: 'btn btn--line', href: '/proektirovshchikam/bonus/', text: 'Бонусы' }), logoutButton())));
    root.appendChild(programme(info.rules));
  }

  // ---------- projects ----------
  var HINTS = {
    draft: 'Заполните данные, добавьте файлы и отправьте проект на проверку.',
    review: 'Менеджер проверяет проект. Если понадобятся уточнения, он напишет в чате.',
    awaiting: 'Проект принят, условные бонусы начислены. Когда оборудование закуплено, сообщите о реализации.',
    realization_check: 'Менеджер проверяет реализацию. После подтверждения бонусы станут фактическими.',
    realized: 'Реализация подтверждена, фактические бонусы начислены.',
    rejected: 'Проект не прошёл проверку. Исправьте и отправьте снова.',
    closed: 'Проект закрыт.'
  };

  function badge(p) { return h('span', { class: 'cab-status cab-status--' + p.status, text: p.statusTitle }); }

  function projectsList() {
    var box = clear(root);
    box.appendChild(nav());
    var head = h('div', { class: 'cab-head' }, h('h2', { class: 'cab-card__title', text: 'Проекты' }), h('a', { class: 'btn btn--green', href: '#new', text: 'Добавить проект' }));
    box.appendChild(head);
    var holder = h('div', { class: 'cab-stack' }, h('p', { class: 'cab-loading', text: 'Загрузка…' }));
    box.appendChild(holder);
    api('/projects').then(function (r) {
      if (!r.ok) return clear(holder).appendChild(notice(r.message, false));
      clear(holder);
      if (!r.projects.length) return holder.appendChild(h('div', { class: 'cab-card' }, h('p', null, 'Проектов пока нет. Добавьте первый: он будет виден только вам и менеджеру.')));
      var rows = r.projects.map(function (p) {
        return h('tr', null,
          h('td', null, h('a', { class: 'cab-link cab-link--strong', href: '#' + p.id, text: p.address }), p.client ? h('div', { class: 'cab-hint', text: p.client }) : null),
          h('td', null, badge(p), p.unread ? h('span', { class: 'cab-unread', title: 'Новые сообщения', text: p.unread }) : null),
          h('td', { class: 'cab-num', text: sum(p.sum) }),
          h('td', { class: 'cab-num', text: p.bonus.available ? money(p.bonus.available) : p.bonus.provisional ? money(p.bonus.provisional) + ' (усл.)' : '—' }),
          h('td', { class: 'cab-num', text: day(p.updatedAt) }));
      });
      holder.appendChild(h('div', { class: 'table-responsive' }, h('table', { class: 'cab-table' },
        h('thead', null, h('tr', null, ['Объект', 'Статус', 'Сумма', 'Бонусы', 'Изменён'].map(function (t) { return h('th', { text: t }); }))), h('tbody', null, rows))));
    });
  }

  function projectView(id) {
    var box = clear(root);
    box.appendChild(nav());
    box.appendChild(h('p', null, h('a', { class: 'cab-link', href: '/proektirovshchikam/projects/', text: '← Все проекты' })));
    var holder = h('div', { class: 'cab-stack' }, h('p', { class: 'cab-loading', text: 'Загрузка…' }));
    box.appendChild(holder);

    function load() {
      (id === 'new' ? Promise.resolve({ ok: true, project: { status: 'draft', statusTitle: 'Заполняется', editable: true, address: '', client: '', engineer: '', description: '', sum: null }, files: [], messages: [] }) : api('/project?id=' + encodeURIComponent(id))).then(function (r) {
        clear(holder);
        if (!r.ok) return holder.appendChild(notice(r.message, false));
        draw(holder, r, load);
      });
    }
    load();
  }

  function draw(holder, r, reload) {
    var p = r.project;
    var isNew = !p.id;
    var editable = isNew || p.editable;
    var msg = h('div', { 'aria-live': 'polite' });

    holder.appendChild(h('div', { class: 'cab-head' }, h('h2', { class: 'cab-card__title', text: isNew ? 'Новый проект' : p.address }), isNew ? null : badge(p)));
    if (!isNew) holder.appendChild(h('p', { class: 'cab-hint', text: HINTS[p.status] || '' }));
    if (p.rejectReason) holder.appendChild(h('div', { class: 'form-message form-message--error', role: 'alert' }, h('b', { text: 'Причина отказа: ' }), p.rejectReason));

    // data
    var f = {
      address: input('address', { required: 'required', maxlength: 250, value: p.address || '' }),
      client: input('client', { maxlength: 250, value: p.client || '' }),
      engineer: input('engineer', { maxlength: 250, value: p.engineer || '' }),
      sum: input('sum', { inputmode: 'numeric', value: p.sum === null || p.sum === undefined ? '' : String(p.sum) }),
      description: h('textarea', { class: 'form-textarea', name: 'description', maxlength: 3000 })
    };
    f.description.value = p.description || '';
    Object.keys(f).forEach(function (k) { if (!editable) f[k].setAttribute('disabled', 'disabled'); });

    function values() {
      return { id: p.id, address: f.address.value, client: f.client.value, engineer: f.engineer.value, sum: f.sum.value, description: f.description.value };
    }
    var saveBtn = h('button', { class: 'btn btn--line', type: 'submit', text: 'Сохранить' });
    var submitBtn = button('Отправить на проверку', null);
    function save() {
      return api('/project', { json: values() }).then(function (res) {
        if (!res.ok) { say(msg, res.message, false); return null; }
        if (isNew) { location.hash = '#' + res.project.id; return null; }
        say(msg, res.message, true); return res.project;
      });
    }
    var form = h('form', { class: 'cab-card cab-form', onsubmit: busy(saveBtn, save) },
      h('div', { class: 'cab-fields' },
        field('Адрес объекта *', f.address), field('Заказчик *', f.client), field('Главный инженер проекта', f.engineer),
        field('Сумма оборудования ЛУЧ-С, ₽ *', f.sum, 'Минимум для программы: ' + money(state.me.rules.minSum) + ' ₽')),
      field('Описание', f.description),
      editable ? h('div', { class: 'cab-actions' }, saveBtn, isNew ? null : submitBtn,
        !isNew && p.status === 'draft' ? button('Удалить', function () {
          if (confirm('Удалить проект вместе с файлами?')) api('/project/delete', { json: { id: p.id } }).then(function (res) { if (res.ok) location.hash = ''; else say(msg, res.message, false); });
        }, 'btn--line') : null) : h('p', { class: 'cab-hint', text: 'Проект на проверке или принят: чтобы что-то изменить, напишите менеджеру в чате ниже.' }),
      msg);
    submitBtn.addEventListener('click', busy(submitBtn, function () {
      return save().then(function (saved) {
        if (isNew || !saved) return;
        return api('/project/submit', { json: { id: p.id } }).then(function (res) { if (res.ok) { reload(); } else say(msg, res.message, false); });
      });
    }));
    holder.appendChild(form);

    if (isNew) { holder.appendChild(h('p', { class: 'cab-hint', text: 'Сначала сохраните проект, затем появится загрузка файлов.' })); return; }

    // files
    var fmsg = h('div', { 'aria-live': 'polite' });
    var list = h('ul', { class: 'cab-files' }, r.files.map(function (file) {
      return h('li', null, h('a', { class: 'cab-link', href: BASE + '/file?id=' + file.id, text: file.name }), h('span', { class: 'cab-hint', text: ' ' + Math.max(1, Math.round(file.size / 1024)) + ' КБ' }),
        p.editable ? h('button', { class: 'cab-x', type: 'button', 'aria-label': 'Удалить файл ' + file.name, text: '×', onclick: function () {
          api('/project/file/delete', { json: { id: file.id } }).then(function (res) { if (res.ok) reload(); else say(fmsg, res.message, false); });
        } }) : null);
    }));
    var canUpload = Boolean(p.canUpload); // the server's rule (FILES_OPEN in cms/src/lib/bonus.ts)
    var picker = h('input', { type: 'file', multiple: 'multiple', class: 'cab-file', 'aria-label': 'Добавить файлы' });
    var upBtn = button('Загрузить', null, 'btn--line');
    upBtn.addEventListener('click', busy(upBtn, function () {
      var files = Array.prototype.slice.call(picker.files);
      if (!files.length) { say(fmsg, 'Выберите файлы.', false); return null; }
      var chain = Promise.resolve(true);
      files.forEach(function (file) {
        chain = chain.then(function (ok) {
          if (!ok) return false;
          var fd = new FormData(); fd.set('id', p.id); fd.set('file', file);
          say(fmsg, 'Загружаем ' + file.name + '…', true);
          return api('/project/file', { form: fd }).then(function (res) { if (!res.ok) { say(fmsg, file.name + ': ' + res.message, false); return false; } return true; });
        });
      });
      return chain.then(function (ok) { if (ok) reload(); });
    }));
    holder.appendChild(h('div', { class: 'cab-card' }, h('h3', { class: 'cab-card__title', text: 'Файлы проекта' }),
      r.files.length ? list : h('p', { class: 'cab-hint', text: 'Файлов пока нет. Подойдут спецификация, чертежи, PDF, DWG, Excel и архивы до ' + state.me.maxFileMb + ' МБ.' }),
      canUpload ? h('div', { class: 'cab-actions' }, picker, upBtn) : null, fmsg));

    // realization
    if (p.status === 'awaiting') {
      var rm = h('div', { 'aria-live': 'polite' });
      var city = input('buyerCity', { value: p.buyerCity || '' }), comp = input('buyerCompany', { value: p.buyerCompany || '' }), date = input('realizationDate', { type: 'date', value: p.realizationDate || '' });
      var rb = h('button', { class: 'btn btn--green', type: 'submit', text: 'Сообщить о реализации' });
      holder.appendChild(h('form', { class: 'cab-card', onsubmit: busy(rb, function () {
        return api('/project/realization', { json: { id: p.id, buyerCity: city.value, buyerCompany: comp.value, realizationDate: date.value } }).then(function (res) { if (res.ok) reload(); else say(rm, res.message, false); });
      }) }, h('h3', { class: 'cab-card__title', text: 'Оборудование закуплено?' }), h('p', { class: 'cab-hint', text: 'Укажите, кто и где купил светильники, и приложите документы (счёт, накладную) в файлах проекта.' }),
        h('div', { class: 'cab-fields' }, field('Город покупки *', city), field('Компания-покупатель *', comp), field('Дата реализации *', date)), rb, rm));
    } else if (p.buyerCompany) {
      holder.appendChild(h('p', { class: 'cab-hint', text: 'Реализация: ' + p.buyerCompany + ', ' + p.buyerCity + (p.realizationDate ? ', ' + day(p.realizationDate) : '') }));
    }

    // chat
    var cmsg = h('div', { 'aria-live': 'polite' });
    var log = h('div', { class: 'cab-chat' }, r.messages.length ? r.messages.map(chatMessage) : h('p', { class: 'cab-hint', text: 'Сообщений пока нет.' }));
    var text = h('textarea', { class: 'form-textarea', name: 'text', maxlength: 3000, 'aria-label': 'Сообщение менеджеру', placeholder: 'Сообщение менеджеру' });
    var sb = h('button', { class: 'btn btn--line', type: 'submit', text: 'Отправить' });
    holder.appendChild(h('form', { class: 'cab-card', onsubmit: busy(sb, function () {
      return api('/project/message', { json: { id: p.id, text: text.value } }).then(function (res) {
        if (!res.ok) return say(cmsg, res.message, false);
        text.value = ''; say(cmsg, '');
        if (!log.querySelector('.cab-msg')) clear(log);
        log.appendChild(chatMessage(res.message));
      });
    }) }, h('h3', { class: 'cab-card__title', text: 'Чат с менеджером' }), log, text, h('div', { class: 'cab-actions' }, sb), cmsg));
  }

  function chatMessage(m) {
    return h('div', { class: 'cab-msg cab-msg--' + m.from }, h('div', { class: 'cab-msg__who', text: (m.from === 'staff' ? 'Менеджер' : 'Вы') + ', ' + day(m.createdAt) }), h('div', { class: 'cab-msg__text', text: m.text }));
  }

  function route() {
    var id = location.hash.replace('#', '');
    if (id) projectView(id); else projectsList();
  }

  // ---------- bonuses ----------
  var TYPES = { provisional: 'Условные бонусы', provisional_cancel: 'Снятие условных', actual: 'Фактические бонусы', payout: 'Выплата', adjustment: 'Корректировка' };
  function bonusView() {
    clear(root);
    root.appendChild(nav());
    var holder = h('div', { class: 'cab-stack' }, h('p', { class: 'cab-loading', text: 'Загрузка…' }));
    root.appendChild(holder);
    api('/bonus').then(function (r) {
      clear(holder);
      if (!r.ok) return holder.appendChild(notice(r.message, false));
      var card = function (label, value, hint) { return h('div', { class: 'cab-balance' }, h('div', { class: 'cab-balance__label', text: label }), h('div', { class: 'cab-balance__value', text: money(value) }), h('div', { class: 'cab-hint', text: hint })); };
      holder.appendChild(h('div', { class: 'cab-balances' },
        card('Фактические', r.balance.available, 'Заработаны и ещё не выплачены'),
        card('Условные', r.balance.provisional, 'По принятым проектам, ждут реализации'),
        card('Выплачено', r.balance.paid, 'Всего за всё время')));
      holder.appendChild(h('p', { class: 'cab-hint', text: r.rules.percent + '% от суммы оборудования, 1 бонус = ' + r.rules.rubPerBonus + ' ₽, проекты от ' + money(r.rules.minSum) + ' ₽. Выплаты оформляет менеджер: свяжитесь с ним через чат проекта или по телефону.' }));
      if (!r.entries.length) return holder.appendChild(h('div', { class: 'cab-card' }, h('p', null, 'Операций пока нет. Бонусы появятся после того, как менеджер примет проект.')));
      holder.appendChild(h('div', { class: 'table-responsive' }, h('table', { class: 'cab-table' },
        h('thead', null, h('tr', null, ['Дата', 'Операция', 'Проект', 'Бонусы'].map(function (t) { return h('th', { text: t }); }))),
        h('tbody', null, r.entries.map(function (e) {
          return h('tr', null, h('td', { text: day(e.createdAt) }), h('td', null, TYPES[e.type] || e.type, e.comment ? h('div', { class: 'cab-hint', text: e.comment }) : null), h('td', { text: e.project || '—' }),
            h('td', { class: 'cab-num ' + (e.amount < 0 ? 'cab-neg' : ''), text: (e.amount > 0 ? '+' : '') + money(e.amount) }));
        })))));
    });
  }

  // ---------- profile ----------
  function userView(info) {
    var u = info.user;
    clear(root);
    root.appendChild(nav());
    var pmsg = h('div', { 'aria-live': 'polite' });
    var fields = { name: input('name', { value: u.name, autocomplete: 'name', required: 'required' }), phone: input('phone', { type: 'tel', value: u.phone, autocomplete: 'tel' }),
      company: input('company', { value: u.company, autocomplete: 'organization' }), city: input('city', { value: u.city, autocomplete: 'address-level2' }) };
    var pb = h('button', { class: 'btn btn--green', type: 'submit', text: 'Сохранить' });
    root.appendChild(h('form', { class: 'cab-card', onsubmit: busy(pb, function () {
      return api('/profile', { json: { name: fields.name.value, phone: fields.phone.value, company: fields.company.value, city: fields.city.value } }).then(function (r) { say(pmsg, r.message, r.ok); });
    }) }, h('h2', { class: 'cab-card__title', text: 'Профиль' }),
      h('div', { class: 'cab-fields' }, field('Имя *', fields.name), field('Телефон', fields.phone), field('Компания', fields.company), field('Город', fields.city)), pb, pmsg));

    // e-mail and password
    var emsg = h('div', { 'aria-live': 'polite' });
    var email = input('email', { type: 'email', value: u.email, autocomplete: 'email' });
    var eb = h('button', { class: 'btn btn--line', type: 'submit', text: u.emailConfirmed ? 'Изменить e-mail' : 'Подтвердить e-mail' });
    var accountCard = h('div', { class: 'cab-card' }, h('h2', { class: 'cab-card__title', text: 'Вход по e-mail и паролю' }),
      h('form', { onsubmit: busy(eb, function () { return api('/email', { json: { email: email.value } }).then(function (r) { say(emsg, r.message, r.ok); }); }) },
        field('E-mail', email, u.emailConfirmed ? 'Адрес подтверждён' : 'Мы отправим письмо со ссылкой для подтверждения'), eb, emsg));
    if (u.emailConfirmed) {
      var wmsg = h('div', { 'aria-live': 'polite' });
      var cur = input('current', { type: 'password', autocomplete: 'current-password' }), pw = input('password', { type: 'password', autocomplete: 'new-password', required: 'required' });
      var wb = h('button', { class: 'btn btn--line', type: 'submit', text: 'Сохранить пароль' });
      accountCard.appendChild(h('form', { class: 'cab-sub', onsubmit: busy(wb, function () {
        return api('/password', { json: { current: cur.value, password: pw.value } }).then(function (r) { say(wmsg, r.message, r.ok); if (r.ok) { cur.value = ''; pw.value = ''; } });
      }) }, h('h3', { class: 'cab-card__title', text: 'Пароль' }), field('Текущий пароль', cur, 'Если пароль ещё не задавали, оставьте пустым'), field('Новый пароль', pw, 'От 8 знаков, не только цифры'), wb, wmsg));
    }
    root.appendChild(accountCard);

    // linked providers
    var links = h('div', { class: 'cab-actions' });
    (info.providers || []).forEach(function (p) {
      var on = p.name === 'yandex' ? u.yandex : u.vk;
      links.appendChild(on ? h('span', { class: 'cab-status cab-status--realized', text: p.title + ' привязан' }) : h('a', { class: 'btn btn--line', href: oauthUrl(p.name, true), text: 'Привязать ' + p.title }));
    });
    if (links.childNodes.length) root.appendChild(h('div', { class: 'cab-card' }, h('h2', { class: 'cab-card__title', text: 'Быстрый вход' }), links));
    root.appendChild(h('div', { class: 'cab-actions' }, logoutButton()));
  }

  // ---------- start ----------
  api('/me').then(function (info) {
    if (!info.ok) { clear(root).appendChild(notice(info.message, false)); return; }
    state.me = info;
    if (page === 'home') return homeView(info);
    if (!info.user) {
      clear(root);
      root.appendChild(h('div', { class: 'cab-card' }, h('p', null, 'Чтобы открыть этот раздел, войдите в кабинет.'), h('a', { class: 'btn btn--green', href: '/proektirovshchikam/?next=' + encodeURIComponent(location.pathname), text: 'Войти' })));
      return;
    }
    if (page === 'projects') { route(); window.addEventListener('hashchange', route); }
    else if (page === 'bonus') bonusView();
    else if (page === 'user') userView(info);
  });
})();
