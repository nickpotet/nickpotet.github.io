// Сообщаем странице, что скрипт загрузился (см. защиту в <head>)
window.__luchReady = true;

document.addEventListener('DOMContentLoaded', function () {

  // ==========================================
  // 1. Плавное появление блоков при скролле (.reveal)
  // ==========================================
  var reveals = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    reveals.forEach(function (el) { el.classList.add('active'); });
  } else {
    var observer = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('active');
          obs.unobserve(entry.target);
        }
      });
    }, { root: null, rootMargin: '0px', threshold: 0.15 });
    reveals.forEach(function (el) { observer.observe(el); });
  }

  // ==========================================
  // 2. Слайдер на главной странице (home.html)
  // ==========================================
  (function () {
    // Slides come from the CMS (window.__heroSlides); the prototype demo list is the fallback.
    var slides = window.__heroSlides || [
      {
        title: 'Модернизация корпуса ЛУЧ для ЖКХ исп. 4',
        text: 'Основание корпуса имеет гладкую поверхность',
        btnText: 'Смотреть каталог',
        btnLink: 'catalog.html'
      },
      {
        title: 'Сделано в России',
        text: 'Вся продукция внесена в Реестр радиоэлектронной промышленности, сертификат СТ-1 подтверждает российское происхождение',
        btnText: 'О заводе',
        btnLink: 'about.html'
      },
      {
        title: 'Склады в Москве, Петербурге и Омске',
        text: 'Отгружаем в течение 24 часов с ближайшего к вам склада',
        btnText: 'Связаться с нами',
        btnLink: '#contact'
      }
    ];

    var slideEls = document.querySelectorAll('.hero__slide');
    var titleEl = document.getElementById('heroTitle');
    var textEl = document.getElementById('heroText');
    var btnEl = document.getElementById('heroBtn');
    var contentEl = document.getElementById('heroContent');
    var dotsBox = document.getElementById('heroDots');
    var prevBtn = document.getElementById('heroPrev');
    var nextBtn = document.getElementById('heroNext');
    var hero = document.getElementById('hero');

    if (!slideEls.length || !hero) return;

    var current = 0;
    var timer = null;
    var INTERVAL = 8000;

    slides.forEach(function (_, i) {
      var dot = document.createElement('button');
      dot.className = 'hero__dot' + (i === 0 ? ' is-active' : '');
      dot.type = 'button';
      dot.setAttribute('aria-label', 'Слайд ' + (i + 1));
      dot.addEventListener('click', function () {
        goTo(i);
        restartTimer();
      });
      dotsBox.appendChild(dot);
    });

    var dotEls = dotsBox.querySelectorAll('.hero__dot');

    function goTo(index) {
      if (index < 0) index = slides.length - 1;
      if (index >= slides.length) index = 0;

      contentEl.classList.add('fade-out');

      setTimeout(function () {
        slideEls[current].classList.remove('is-active');
        dotEls[current].classList.remove('is-active');
        current = index;
        slideEls[current].classList.add('is-active');
        dotEls[current].classList.add('is-active');

        titleEl.textContent = slides[current].title;
        textEl.textContent = slides[current].text;
        btnEl.textContent = slides[current].btnText;
        btnEl.setAttribute('href', slides[current].btnLink);

        contentEl.classList.remove('fade-out');
      }, 400);
    }

    function next() { goTo(current + 1); }
    function prev() { goTo(current - 1); }
    // No auto-rotation for visitors who asked for reduced motion (WCAG 2.2.2); the arrows and dots still work.
    var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Paused while the mouse is over the slider or focus is inside it; a click on an arrow does not resume it.
    var hovered = false;
    var focused = false;
    function startTimer() { stopTimer(); if (!still && !hovered && !focused) timer = setInterval(next, INTERVAL); }
    function stopTimer() { if (timer) clearInterval(timer); timer = null; }
    function restartTimer() { stopTimer(); startTimer(); }

    nextBtn.addEventListener('click', function () { next(); restartTimer(); });
    prevBtn.addEventListener('click', function () { prev(); restartTimer(); });
    // Mouse only: a tap on a phone sends pointerenter without a matching pointerleave and would stop the slider for good.
    hero.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { hovered = true; stopTimer(); } });
    hero.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { hovered = false; startTimer(); } });
    // Keyboard users: the slide stays while focus is inside the slider. Focus left on an arrow by a mouse click or a tap
    // does not count (it is not :focus-visible), otherwise the slider would stay stopped after one click.
    hero.addEventListener('focusin', function (e) {
      var keyboard = true;
      try { keyboard = e.target.matches(':focus-visible'); } catch (err) {}
      if (keyboard) { focused = true; stopTimer(); }
    });
    hero.addEventListener('focusout', function (e) { if (!hero.contains(e.relatedTarget)) { focused = false; startTimer(); } });

    startTimer();
  })();

  // ==========================================
  // 3. Видео о заводе: запуск по нажатию кнопки (home.html / about.html)
  // ==========================================
  (function () {
    var box = document.getElementById('plantVideo') || document.getElementById('plantVideoAbout');
    if (!box) return;
    
    var playBtn = box.querySelector('.video-embed__play');
    if (!playBtn) return;

    playBtn.addEventListener('click', function () {
      var iframe = document.createElement('iframe');
      iframe.src = box.getAttribute('data-src');
      iframe.title = 'Обзор производства';
      iframe.setAttribute('frameborder', '0');
      iframe.setAttribute('allow', 'clipboard-write; autoplay; fullscreen');
      iframe.setAttribute('allowfullscreen', '');

      iframe.addEventListener('load', function () {
        try {
          iframe.contentWindow.postMessage(JSON.stringify({ type: 'player:play', data: {} }), '*');
        } catch (e) {}
      });

      box.appendChild(iframe);
      playBtn.remove();
    });
  })();

  // ==========================================
  // 4. Теги в новостях (главная и news.html)
  // ==========================================
  (function () {
    var newsTags = document.querySelectorAll('.news__filter-btn');
    if (!newsTags.length) return;
    
    newsTags.forEach(function (tag) {
      tag.addEventListener('click', function () {
        newsTags.forEach(function (t) { t.classList.remove('is-active'); });
        tag.classList.add('is-active');
      });
    });
  })();

  // ==========================================
  // 5. Фильтр каталога и документации по категориям
  // ==========================================
  (function () {
    var tags = document.querySelectorAll('.catalog-tag');
    var cards = document.querySelectorAll('.catalog-card');
    if (!tags.length) return;

    tags.forEach(function (tag) {
      tag.addEventListener('click', function () {
        tags.forEach(function (t) { t.classList.remove('is-active'); });
        tag.classList.add('is-active');

        var filterValue = tag.getAttribute('data-filter');

        if (cards.length && filterValue) {
          cards.forEach(function (card) {
            var categoryValue = card.getAttribute('data-category');
            if (filterValue === 'all' || filterValue === categoryValue) {
              card.classList.remove('is-hidden');
              card.classList.remove('active');
              void card.offsetWidth; 
              card.classList.add('active');
            } else {
              card.classList.add('is-hidden');
            }
          });
        }
      });
    });
  })();

  // ==========================================
  // 6. Карта дилеров: умный поиск (home.html)
  // ==========================================
  (function () {
    var map = document.getElementById('dealersMap');
    var list = document.getElementById('dealersList');
    var searchInput = document.getElementById('dealersSearch');
    var clearBtn = document.getElementById('dealersSearchClear');
    
    if (!map || !list) return;

    // ===== Данные городов и дилеров =====
    var CITIES = [
      {
        id: 'omsk', name: 'Омск', bbox: [73.31, 54.95, 73.43, 55.02], marker: [54.989342, 73.368212],
        dealers: [
          { title: 'Омский завод «Электротехника и Автоматика»', address: 'Россия, г. Омск, ул. 10 лет Октября, 221', phone: '+7 (3812) 919-210, 919-125', phoneHref: '+73812919210', email: 'info@ominteh.ru' },
          { title: 'ООО ТД "Электростиль"', address: 'г. Омск, ул. 10 лет Октября 199', phone: '+7 (3812) 36-83-05, 57-21-86', phoneHref: '+73812368305', email: 'info@electrostyle.org' },
          { title: 'ИП Чесноков Н. Т.', address: 'г. Омск, ул. 3-я Заводская 20', phone: '+7 (3812) 67-12-82, 67-19-99', phoneHref: '+73812671282', email: 'electro@chesnokov.ru' },
          { title: 'ТД "ЛЮМЕН"', address: 'г. Омск, ул. Ленина, 10', phone: '+7 (3812) 00-00-00', phoneHref: '+73812000000', email: '' }
        ]
      },
      {
        id: 'moscow', name: 'Москва', bbox: [37.4973, 55.6858, 37.7373, 55.8258], marker: null,
        dealers: [
          { title: 'Склад в Москве', address: 'г. Москва, ул. Складская, 1', phone: '+7 (495) 228-00-97', phoneHref: '+74952280097', email: 'info@ominteh.ru' }
        ]
      },
      {
        id: 'spb', name: 'Санкт-Петербург', bbox: [30.2151, 59.8643, 30.4551, 60.0043], marker: null,
        dealers: [
          { title: 'Склад в Санкт-Петербурге', address: 'г. Санкт-Петербург, пр. Обуховской обороны, 120', phone: '8 (812) 495-61-55', phoneHref: '+78124956155', email: 'info@ominteh.ru' }
        ]
      },
      {
        id: 'ekb', name: 'Екатеринбург', bbox: [60.50, 56.75, 60.75, 56.92], marker: [56.8389, 60.6057],
        dealers: [
          { title: 'ООО «Урал-Свет»', address: 'г. Екатеринбург, ул. Малышева, 51', phone: '+7 (343) 200-00-00', phoneHref: '+73432000000', email: 'sales@uralsvet.ru' }
        ]
      }
    ];

    var ICONS = {
      pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>',
      phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>',
      mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>'
    };

    function mapUrl(city) {
      var url = 'https://www.openstreetmap.org/export/embed.html?bbox=' + city.bbox.join('%2C') + '&layer=mapnik';
      if (city.marker) url += '&marker=' + city.marker.join('%2C');
      return url;
    }

    function renderList(query) {
      var q = (query || '').toLowerCase().trim();
      var html = '';
      var foundAny = false;

      CITIES.forEach(function (city) {
        var cityMatches = city.name.toLowerCase().indexOf(q) !== -1;
        
        var matchedDealers = city.dealers.filter(function (d) {
          return !q || cityMatches || 
                 d.title.toLowerCase().indexOf(q) !== -1 || 
                 d.address.toLowerCase().indexOf(q) !== -1;
        });

        if (matchedDealers.length > 0) {
          foundAny = true;
          
          html += '<button class="dealer-city-title" data-id="' + city.id + '">';
          html += '<span>' + city.name + '</span>';
          html += '<span style="font-size:13px; font-weight:normal; color:#636772;">на карте →</span>';
          html += '</button>';

          matchedDealers.forEach(function (d) {
            html += '<div class="dealer-card">';
            html += '<div class="dealer-card__title">' + d.title + '</div>';
            html += '<div class="dealer-card__info">';
            if (d.address) html += '<div class="dealer-card__row">' + ICONS.pin + '<span>' + d.address + '</span></div>';
            if (d.phone) html += '<div class="dealer-card__row">' + ICONS.phone + '<a href="tel:' + d.phoneHref + '">' + d.phone + '</a></div>';
            if (d.email) html += '<div class="dealer-card__row">' + ICONS.mail + '<a href="mailto:' + d.email + '">' + d.email + '</a></div>';
            html += '</div></div>';
          });
        }
      });

      if (!foundAny) {
        html = '<div class="dealers-empty">По вашему запросу ничего не найдено</div>';
      }

      list.innerHTML = html;
    }

    list.addEventListener('click', function (e) {
      var btn = e.target.closest('.dealer-city-title');
      if (!btn) return;
      
      var cityId = btn.getAttribute('data-id');
      var city = CITIES.find(function(c) { return c.id === cityId; });
      
      if (city) {
        map.src = mapUrl(city);
      }
    });

    if (searchInput) {
      searchInput.addEventListener('input', function () {
        renderList(searchInput.value);
        if (clearBtn) clearBtn.hidden = !searchInput.value;
      });
    }
    
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        searchInput.value = '';
        clearBtn.hidden = true;
        renderList('');
        searchInput.focus();
      });
    }

    map.src = mapUrl(CITIES[0]);
    renderList('');
  })();

  // ==========================================
  // 7. Слайдер светового потока (zhkh.html)
  // ==========================================
  (function () {
    var slider = document.getElementById('lumensSlider');
    var output = document.getElementById('lumensValue');
    
    if (slider && output) {
      slider.addEventListener('input', function () {
        output.textContent = this.value;
      });
    }
  })();

  // ==========================================
  // 8. Калькулятор энергоэффективности (calculator.html)
  // ==========================================
  (function () {
    var sliderIncPower = document.getElementById('incPower');
    if (!sliderIncPower) return;

    var sliderIncCount = document.getElementById('incCount');
    var sliderTariff = document.getElementById('tariff');
    var sliderLedCount = document.getElementById('ledCount');
    var displayLedPower = document.getElementById('ledPowerDisplay');
    var displayTariff = document.getElementById('tariffDisplay');
    var valPayback = document.getElementById('statPayback');
    var valMonth = document.getElementById('statMonth');
    var valYear = document.getElementById('statYear');
    var valTotal = document.getElementById('statTotal');
    var svgChart = document.getElementById('calcChart');
    
    var currentType = 'none';
    var currentHours = 6;

    var typeBtns = document.querySelectorAll('#calcType .calc-btn');
    typeBtns.forEach(function(btn) {
      btn.addEventListener('click', function() {
        typeBtns.forEach(function(b) { b.classList.remove('is-active'); });
        this.classList.add('is-active');
        currentType = this.getAttribute('data-val');
        calculate();
      });
    });

    var hoursBtns = document.querySelectorAll('#calcHours .calc-btn');
    hoursBtns.forEach(function(btn) {
      btn.addEventListener('click', function() {
        hoursBtns.forEach(function(b) { b.classList.remove('is-active'); });
        this.classList.add('is-active');
        currentHours = parseFloat(this.getAttribute('data-val'));
        calculate();
      });
    });

    function updateSliderFill(el) {
      var val = ((el.value - el.min) / (el.max - el.min)) * 100;
      el.style.setProperty('--val', val + '%');
    }

    // ----- Параметры расчёта -----
    // Сверены со скриншотом-эталоном: при 40 Вт, 1 лампе, 6 ч/сутки и тарифе 0.8 руб.
    // получается 103.7 мес. окупаемости, 0.4 руб./мес., 65 руб. экономии в год и 648 руб. за 10 лет.
    var DAYS_PER_YEAR = 365;                    // год считаем по 365 дням
    var YEARS = 10;                             // горизонт графика
    var LED_RATIO = 3 / 40;                     // 40 Вт лампы накаливания ≈ 3 Вт светодиодной
    var LED_PRICE = { none: 560, fa: 560, dfa: 560 }; // цена одного светильника, руб. (для ФА и ДФА уточнить)
    var SENSOR_FACTOR = { none: 1, fa: 0.8, dfa: 0.6 }; // датчик сокращает время работы

    var chartCosts = { inc: 0, led: 0 };
    var chartState = null;
    var chartBox = svgChart ? svgChart.parentNode : null;
    var tooltip = document.getElementById('calcTooltip');

    function fmt(n, d) { return n.toFixed(d).replace(/\.0+$/, ''); }

    function calculate() {
      updateSliderFill(sliderIncPower);
      updateSliderFill(sliderIncCount);
      updateSliderFill(sliderTariff);
      updateSliderFill(sliderLedCount);

      var pInc = parseFloat(sliderIncPower.value);
      var countInc = parseFloat(sliderIncCount.value);
      var tariff = parseFloat(sliderTariff.value);
      var countLed = parseFloat(sliderLedCount.value);
      var hours = currentHours;

      var pLedBase = pInc * LED_RATIO;
      var pLedActual = pLedBase * SENSOR_FACTOR[currentType];

      displayLedPower.textContent = fmt(pLedBase, 1);
      displayTariff.textContent = tariff.toFixed(1);

      var costIncYear = (pInc * countInc * hours * DAYS_PER_YEAR) / 1000 * tariff;
      var costLedYear = (pLedActual * countLed * hours * DAYS_PER_YEAR) / 1000 * tariff;

      var savingsYear = Math.max(costIncYear - costLedYear, 0);
      var savingsMonth = savingsYear / 12;
      var savingsTotal = savingsYear * YEARS;
      var payback = savingsMonth > 0 ? (countLed * LED_PRICE[currentType]) / savingsMonth : 0;

      valPayback.textContent = payback > 0 ? payback.toFixed(1) : '0';
      valMonth.textContent = (costLedYear / 12).toFixed(1);
      valYear.textContent = Math.round(savingsYear);
      valTotal.textContent = Math.round(savingsTotal);

      chartCosts = { inc: costIncYear, led: costLedYear };
      drawChart();
    }

    // «Красивый» шаг оси: 1, 2, 2.5, 5 × 10^n, не более 5 делений
    function niceStep(max) {
      if (max <= 0) return 1;
      var raw = max / 5;
      var pow = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10));
      var m = raw / pow;
      var nice = m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10;
      return nice * pow;
    }

    function drawChart() {
      var width = (chartBox && chartBox.clientWidth) || 600;
      var height = (chartBox && chartBox.clientHeight) || 300;
      var padding = { top: 20, right: 20, bottom: 30, left: 48 };
      var costInc = chartCosts.inc, costLed = chartCosts.led;

      var maxVal = Math.max(costInc, costLed) * YEARS;
      var step = niceStep(maxVal);
      var ticks = Math.max(Math.ceil(maxVal / step - 1e-9), 1);
      var maxCost = step * ticks;

      var chartWidth = width - padding.left - padding.right;
      var chartHeight = height - padding.top - padding.bottom;

      function getX(year) { return padding.left + (year / YEARS) * chartWidth; }
      function getY(val) { return padding.top + chartHeight - (val / maxCost) * chartHeight; }

      svgChart.setAttribute('viewBox', '0 0 ' + width + ' ' + height);

      var svgContent = '';
      for (var i = 0; i <= ticks; i++) {
        var yVal = step * i;
        var yPos = getY(yVal);
        var label = (yVal % 1 === 0) ? yVal : yVal.toFixed(1);
        svgContent += '<line x1="' + padding.left + '" y1="' + yPos + '" x2="' + (width - padding.right) + '" y2="' + yPos + '" stroke="#F4F4F4" stroke-width="1" />';
        svgContent += '<text x="' + (padding.left - 10) + '" y="' + (yPos + 4) + '" text-anchor="end" fill="#636772" font-size="12">' + label + '</text>';
      }
      for (var k = 0; k <= YEARS; k++) {
        var xPos = getX(k);
        svgContent += '<line x1="' + xPos + '" y1="' + padding.top + '" x2="' + xPos + '" y2="' + (height - padding.bottom) + '" stroke="#F4F4F4" stroke-width="1" />';
        svgContent += '<text x="' + xPos + '" y="' + (height - 10) + '" text-anchor="middle" fill="#636772" font-size="12">' + k + '</text>';
      }

      var ptsInc = '', ptsLed = '';
      for (var year = 0; year <= YEARS; year++) {
        var x = getX(year);
        var yInc = getY(costInc * year);
        var yLed = getY(costLed * year);
        ptsInc += x + ',' + yInc + ' ';
        ptsLed += x + ',' + yLed + ' ';
        if (year > 0) {
          svgContent += '<circle cx="' + x + '" cy="' + yInc + '" r="2" fill="#A1A3A8" />';
          svgContent += '<circle cx="' + x + '" cy="' + yLed + '" r="2" fill="#78B900" />';
        }
      }
      svgContent += '<polyline points="' + ptsInc + '" fill="none" stroke="#A1A3A8" stroke-width="1.5" />';
      svgContent += '<polyline points="' + ptsLed + '" fill="none" stroke="#78B900" stroke-width="1.5" />';
      svgContent += '<line x1="' + padding.left + '" y1="' + padding.top + '" x2="' + padding.left + '" y2="' + (height - padding.bottom) + '" stroke="#F4F4F4" stroke-width="1" />';
      svgContent += '<line x1="' + padding.left + '" y1="' + (height - padding.bottom) + '" x2="' + (width - padding.right) + '" y2="' + (height - padding.bottom) + '" stroke="#F4F4F4" stroke-width="1" />';
      svgContent += '<circle id="calcHoverDot" r="5" fill="#FFFFFF" stroke-width="2" visibility="hidden" />';
      svgChart.innerHTML = svgContent;

      chartState = { w: width, h: height, pad: padding, cw: chartWidth, getX: getX, getY: getY };
      if (tooltip) tooltip.hidden = true;
    }

    // Подсказка со значением точки при наведении на график
    function hideTip() {
      if (tooltip) tooltip.hidden = true;
      var dot = document.getElementById('calcHoverDot');
      if (dot) dot.setAttribute('visibility', 'hidden');
    }
    function onMove(e) {
      if (!chartState || !tooltip) return;
      var s = chartState;
      var r = svgChart.getBoundingClientRect();
      var kx = r.width / s.w, ky = r.height / s.h;
      var x = (e.clientX - r.left) / kx, y = (e.clientY - r.top) / ky;
      var year = Math.round((x - s.pad.left) / s.cw * YEARS);
      if (year < 0 || year > YEARS) { hideTip(); return; }

      var vInc = chartCosts.inc * year, vLed = chartCosts.led * year;
      var yInc = s.getY(vInc), yLed = s.getY(vLed);
      var useInc = Math.abs(y - yInc) < Math.abs(y - yLed);
      var value = useInc ? vInc : vLed;
      var py = useInc ? yInc : yLed;
      var px = s.getX(year);

      var dot = document.getElementById('calcHoverDot');
      if (dot) {
        dot.setAttribute('cx', px);
        dot.setAttribute('cy', py);
        dot.setAttribute('stroke', useInc ? '#A1A3A8' : '#78B900');
        dot.setAttribute('visibility', 'visible');
      }
      tooltip.textContent = value.toFixed(2);
      tooltip.style.left = (px * kx) + 'px';
      tooltip.style.top = (py * ky + 14) + 'px';
      tooltip.hidden = false;
    }
    if (svgChart) {
      svgChart.addEventListener('pointermove', onMove);
      svgChart.addEventListener('pointerdown', onMove);
      svgChart.addEventListener('pointerleave', hideTip);
    }
    window.addEventListener('resize', function () { if (chartState) drawChart(); });

    sliderIncPower.addEventListener('input', calculate);
    sliderIncCount.addEventListener('input', calculate);
    sliderTariff.addEventListener('input', calculate);
    sliderLedCount.addEventListener('input', calculate);
    calculate();
  })();

  // ==========================================
  // 9. Страница товара (product.html)
  // ==========================================
  (function () {
    var thumbs = document.querySelectorAll('.product-thumb');
    var mainPlaceholder = document.getElementById('mainImagePlaceholder');
    if (thumbs.length && mainPlaceholder) {
      thumbs.forEach(function(thumb) {
        thumb.addEventListener('click', function() {
          thumbs.forEach(function(t) { t.classList.remove('is-active'); });
          this.classList.add('is-active');
          mainPlaceholder.querySelector('span').textContent = this.getAttribute('data-img');
        });
      });
    }

    var tabBtns = document.querySelectorAll('.product-tab-btn');
    var tabPanes = document.querySelectorAll('.product-tab-pane');
    if (tabBtns.length && tabPanes.length) {
      tabBtns.forEach(function(btn) {
        btn.addEventListener('click', function() {
          var targetId = this.getAttribute('data-target');
          tabBtns.forEach(function(b) { b.classList.remove('is-active'); });
          tabPanes.forEach(function(p) { p.classList.remove('is-active'); });
          this.classList.add('is-active');
          var targetPane = document.getElementById(targetId);
          if (targetPane) targetPane.classList.add('is-active');
        });
      });
    }

    var scrollBtn = document.getElementById('scrollToForm');
    var formSection = document.getElementById('requestForm');
    if (scrollBtn && formSection) {
      scrollBtn.addEventListener('click', function() {
        formSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  })();

  // ==========================================
  // 10. Слайдер в фотогалерее (about.html - если останется)
  // ==========================================
  (function () {
    var track = document.getElementById('galleryTrack');
    var prevBtn = document.getElementById('galleryPrev');
    var nextBtn = document.getElementById('galleryNext');
    
    if (!track || !prevBtn || !nextBtn) return;

    var slides = track.querySelectorAll('.gallery-slide');
    var currentIndex = 0;

    function updateSlider() {
      track.style.transform = 'translateX(-' + (currentIndex * 100) + '%)';
    }

    nextBtn.addEventListener('click', function () {
      currentIndex = (currentIndex + 1) % slides.length;
      updateSlider();
    });

    prevBtn.addEventListener('click', function () {
      currentIndex = (currentIndex - 1 + slides.length) % slides.length;
      updateSlider();
    });
  })();

  // =====================================================================
  // ДОПОЛНЕНИЯ: всё, что ниже, дописано к исходному скрипту
  // =====================================================================

  // ==========================================
  // 11. Уведомления (toast) — используются формами и «пустыми» ссылками
  // ==========================================
  var toastWrap = null;
  function toast(message, type) {
    if (!toastWrap) {
      toastWrap = document.createElement('div');
      toastWrap.className = 'toast-wrap';
      toastWrap.setAttribute('role', 'status');
      toastWrap.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastWrap);
    }
    var el = document.createElement('div');
    el.className = 'toast' + (type ? ' toast--' + type : '');
    el.textContent = message;
    toastWrap.appendChild(el);
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('is-visible'); }); });
    setTimeout(function () {
      el.classList.remove('is-visible');
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 350);
    }, 4200);
  }
  window.luchToast = toast;

  // ==========================================
  // 12. Мобильное меню (бургер) во всех страницах
  // ==========================================
  (function () {
    var toggle = document.querySelector('.nav-toggle');
    var nav = document.getElementById('mainNav');
    if (!toggle || !nav) return;

    function setOpen(open) {
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    }
    toggle.addEventListener('click', function () { setOpen(!nav.classList.contains('is-open')); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
    window.addEventListener('resize', function () { if (window.innerWidth > 768) setOpen(false); });
  })();

  // ==========================================
  // 13. Поиск по сайту: подсказки по индексу страниц, товаров, новостей и документов
  // ==========================================
  (function () {
    var form = document.querySelector('.topbar__search');
    if (!form) return;
    var input = form.querySelector('.topbar__input');
    var box = document.getElementById('searchSuggest');
    var index = window.LUCH_INDEX || [];
    if (!input || !box) return;

    function norm(s) { return String(s || '').toLowerCase().replace(/ё/g, 'е'); }
    function esc(s) {
      return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
    }
    function mark(text, words) {
      var out = esc(text);
      words.forEach(function (w) {
        if (!w) return;
        var re = new RegExp('(' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig');
        out = out.replace(re, '<mark>$1</mark>');
      });
      return out;
    }

    // подставляем запрос из адресной строки (после перехода с формы поиска)
    var urlQ = new URLSearchParams(window.location.search).get('q');
    if (urlQ) input.value = urlQ;

    var focusIdx = -1;
    function close() { box.hidden = true; box.innerHTML = ''; focusIdx = -1; }

    function render() {
      var q = norm(input.value).trim();
      if (q.length < 2) { close(); return; }
      var words = q.split(/\s+/);
      var found = [];
      index.forEach(function (item) {
        var title = norm(item.t);
        var hay = title + ' ' + norm(item.x) + ' ' + norm(item.k);
        for (var i = 0; i < words.length; i++) { if (hay.indexOf(words[i]) === -1) return; }
        var score = title.indexOf(q) === 0 ? 3 : (title.indexOf(q) !== -1 ? 2 : 1);
        found.push({ item: item, score: score });
      });
      found.sort(function (a, b) { return b.score - a.score; });
      found = found.slice(0, 7);

      if (!found.length) {
        box.innerHTML = '<div class="search-suggest__empty">Ничего не найдено. Нажмите Enter — поищем в каталоге.</div>';
      } else {
        box.innerHTML = found.map(function (f) {
          var it = f.item;
          return '<a class="search-suggest__item" href="' + esc(it.u) + '">' +
            '<span class="search-suggest__title">' + mark(it.t, words) + '</span>' +
            '<span class="search-suggest__meta"><span class="search-suggest__kind">' + esc(it.k) + '</span>' + (it.x ? mark(it.x, words) : '') + '</span></a>';
        }).join('');
      }
      box.hidden = false;
      focusIdx = -1;
    }

    input.addEventListener('input', render);
    input.addEventListener('focus', render);
    input.addEventListener('keydown', function (e) {
      var items = box.querySelectorAll('.search-suggest__item');
      if (e.key === 'Escape') { close(); return; }
      if (!items.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        focusIdx = (focusIdx + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
        items.forEach(function (el, i) { el.classList.toggle('is-focus', i === focusIdx); });
      } else if (e.key === 'Enter' && focusIdx >= 0) {
        e.preventDefault();
        window.location.href = items[focusIdx].getAttribute('href');
      }
    });
    document.addEventListener('click', function (e) { if (!form.contains(e.target)) close(); });
  })();

  // ==========================================
  // 14. Каталог: результаты поиска (?q=...) на catalog.html
  // ==========================================
  (function () {
    var grid = document.querySelector('.catalog-grid');
    var q = new URLSearchParams(window.location.search).get('q');
    if (!grid || !q || document.querySelector('.catalog-layout')) return;

    var cards = grid.querySelectorAll('.catalog-card');
    var needle = q.toLowerCase().replace(/ё/g, 'е').trim();
    var shown = 0;
    cards.forEach(function (card) {
      var hit = card.textContent.toLowerCase().replace(/ё/g, 'е').indexOf(needle) !== -1;
      card.classList.toggle('is-hidden', !hit);
      if (hit) shown++;
    });

    var note = document.createElement('div');
    note.className = shown ? 'catalog-count' : 'catalog-empty';
    note.style.gridColumn = '1 / -1';
    note.innerHTML = shown
      ? 'Результаты по запросу «<strong></strong>»: ' + shown + '. <a href="catalog.html" style="color:#78B900;font-weight:700">Показать весь каталог</a>'
      : '<strong>Ничего не найдено</strong>По запросу «<span></span>» в разделах каталога ничего нет. <a href="catalog.html" style="color:#78B900;font-weight:700">Показать весь каталог</a>';
    var target = note.querySelector('strong') && shown ? note.querySelector('strong') : note.querySelector('span');
    if (target) target.textContent = q;
    grid.insertBefore(note, grid.firstChild);
  })();

  // ==========================================
  // 15. Общий обработчик форм (заявки, подписка, кабинет)
  // ==========================================
  var FORM_ENDPOINT = ''; // ← сюда впишите адрес обработчика заявок (PHP / API). Пока пусто — форма работает в демо-режиме.

  (function () {
    // This prototype handler only showed a fake success. A real form either has an address to go to (action: site
    // forms, search) or its own handler that already stopped the submit (cabinet.js, filters): such forms are left alone,
    // with no list of exceptions to keep up to date.
    var real = function (form, e) { return form.hasAttribute('action') || (e && e.defaultPrevented); };
    document.querySelectorAll('form').forEach(function (f) {
      if (!real(f)) f.noValidate = true; // проверку делаем сами, чтобы скрытые чекбоксы не блокировали отправку
    });

    document.addEventListener('input', function (e) {
      if (e.target.classList && e.target.classList.contains('is-invalid')) e.target.classList.remove('is-invalid');
    });

    document.addEventListener('submit', function (e) {
      var form = e.target;
      if (!(form instanceof HTMLFormElement) || real(form, e)) return;
      e.preventDefault();

      var bad = null;
      Array.prototype.forEach.call(form.elements, function (el) {
        if (el.classList) el.classList.remove('is-invalid');
        if (el.willValidate && !el.checkValidity() && !bad) bad = el;
      });
      if (bad) {
        if (bad.type === 'checkbox') {
          toast('Подтвердите согласие с политикой обработки персональных данных', 'error');
        } else {
          bad.classList.add('is-invalid');
          if (bad.focus) bad.focus();
          toast(bad.type === 'email' || bad.type === 'tel' ? 'Проверьте, правильно ли заполнено поле' : 'Заполните обязательные поля', 'error');
        }
        return;
      }

      var message = form.getAttribute('data-success') || 'Спасибо! Заявка принята — мы свяжемся с вами в ближайшее время.';
      function done() {
        toast(message);
        if (!form.closest('#tab-edit-profile')) form.reset();
        form.dispatchEvent(new CustomEvent('luch:sent', { bubbles: true }));
      }

      if (FORM_ENDPOINT) {
        fetch(FORM_ENDPOINT, { method: 'POST', body: new FormData(form) })
          .then(function (r) { if (!r.ok) throw new Error(r.status); done(); })
          .catch(function () { toast('Не удалось отправить. Позвоните нам: +7 (3812) 919-210', 'error'); });
      } else {
        done();
      }
    });
  })();

  // ==========================================
  // 16. Ссылки-заглушки (href="#"): не прыгаем наверх, а объясняем, что это пока не готово
  // ==========================================
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href="#"], [data-soon]');
    if (!a) return;
    e.preventDefault();

    if (a.hasAttribute('data-soon')) { toast(a.getAttribute('data-soon'), 'info'); return; }
    if (a.closest('.pagination')) {
      if (!a.classList.contains('is-active')) toast('Остальные страницы появятся, когда в разделе станет больше материалов', 'info');
      return;
    }
    var txt = (a.textContent || '').toLowerCase();
    if (a.hasAttribute('download') || /скачать/.test(txt) || a.closest('.dealers-links-group, .doc-item, .product-docs-list')) {
      toast('Файл пока не загружен — он появится здесь позже', 'info');
    } else if (/политик/.test(txt)) {
      toast('Текст документа пока не опубликован', 'info');
    } else {
      toast('Этот раздел ещё в разработке', 'info');
    }
  });

  // ==========================================
  // 17. Личный кабинет: вкладки (account.html)
  // ==========================================
  (function () {
    var page = document.querySelector('.account-page');
    if (!page) return;
    var sections = page.querySelectorAll('.account-section');
    var navLinks = page.querySelectorAll('.account-nav__link');
    var main = page.querySelector('.account-main');

    function show(id, push) {
      var exists = false;
      sections.forEach(function (s) { if (s.id === id) exists = true; });
      if (!exists) return;
      sections.forEach(function (s) { s.classList.toggle('is-active', s.id === id); });
      navLinks.forEach(function (b) {
        var t = b.getAttribute('data-target');
        b.classList.toggle('is-active', t === id || (id === 'tab-edit-profile' && t === 'tab-dashboard'));
      });
      if (push !== false) { try { history.replaceState(null, '', '#' + id); } catch (e) {} }
      if (main && main.getBoundingClientRect().top < 0) main.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    page.addEventListener('click', function (e) {
      var t = e.target.closest('[data-target]');
      if (t && page.contains(t)) show(t.getAttribute('data-target'));
    });
    // после сохранения профиля возвращаемся на «Личный кабинет»
    page.addEventListener('luch:sent', function (e) {
      if (e.target.closest('#tab-edit-profile')) show('tab-dashboard');
    });

    var initial = window.location.hash.replace('#', '');
    if (initial) show(initial, false);
  })();

  // ==========================================
  // 18. О заводе: слайдер наград и сертификатов (about.html)
  // ==========================================
  (function () {
    var track = document.getElementById('awardsScroll');
    var prev = document.getElementById('awardsPrev');
    var next = document.getElementById('awardsNext');
    if (!track || !prev || !next) return;

    function step() {
      var slide = track.querySelector('.award-slide');
      return slide ? slide.getBoundingClientRect().width + 24 : track.clientWidth;
    }
    function update() {
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft >= track.scrollWidth - track.clientWidth - 2;
    }
    prev.addEventListener('click', function () { track.scrollBy({ left: -step(), behavior: 'smooth' }); });
    next.addEventListener('click', function () { track.scrollBy({ left: step(), behavior: 'smooth' }); });
    track.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  })();

  // ==========================================
  // 19. Контакты: переключение карты по филиалам (contact.html)
  // ==========================================
  (function () {
    var map = document.getElementById('contactsMap');
    var cards = document.querySelectorAll('.branch-card');
    if (!map || !cards.length) return;

    function showBranch(card) {
      var bbox = (card.getAttribute('data-bbox') || '').split(',').join('%2C');
      var lat = card.getAttribute('data-lat');
      var lon = card.getAttribute('data-lon');
      if (!bbox) return;
      map.src = 'https://www.openstreetmap.org/export/embed.html?bbox=' + bbox + '&layer=mapnik' + (lat && lon ? '&marker=' + lat + '%2C' + lon : '');
      map.title = 'Карта — ' + card.getAttribute('data-city');
      cards.forEach(function (c) { c.classList.toggle('is-active', c === card); });
    }

    cards.forEach(function (card) {
      card.addEventListener('click', function (e) {
        if (e.target.closest('a')) return; // телефон — обычная ссылка
        showBranch(card);
        if (e.target.closest('.branch-card__btn') && window.innerWidth <= 1024) {
          map.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      });
    });
  })();

  // ==========================================
  // 20. Реализованные проекты: слайдер и фильтры (projects.html)
  // ==========================================
  (function () {
    var slides = document.querySelectorAll('.projects-hero__slide');
    var prev = document.querySelector('.projects-hero__arrow--prev');
    var next = document.querySelector('.projects-hero__arrow--next');
    if (slides.length && prev && next) {
      if (slides.length < 2) {
        prev.hidden = true;
        next.hidden = true;
      } else {
        var cur = 0;
        var go = function (i) {
          slides[cur].classList.remove('is-active');
          cur = (i + slides.length) % slides.length;
          slides[cur].classList.add('is-active');
        };
        prev.addEventListener('click', function () { go(cur - 1); });
        next.addEventListener('click', function () { go(cur + 1); });
        setInterval(function () { go(cur + 1); }, 7000);
      }
    }

    var grid = document.querySelector('.projects-grid-page');
    var search = document.querySelector('.projects-filters__input');
    var selects = document.querySelectorAll('.projects-filters__select');
    var count = document.querySelector('.projects-count strong');
    if (!grid || !search) return;

    var cards = grid.querySelectorAll('.project-card-page');
    var total = count ? count.textContent : '';
    var empty = document.createElement('div');
    empty.className = 'catalog-empty';
    empty.style.gridColumn = '1 / -1';
    empty.hidden = true;
    empty.innerHTML = '<strong>Проекты не найдены</strong>Попробуйте изменить запрос или сбросить фильтры.';
    grid.appendChild(empty);

    function norm(s) { return String(s || '').toLowerCase().replace(/ё/g, 'е'); }
    // «Омск» → «омск», «Санкт-Петербург» → «санкт-петербур»: ловим падежные формы
    function stem(s) { s = norm(s); return s.length > 4 ? s.slice(0, -1) : s; }

    function apply() {
      var q = norm(search.value).trim();
      var filters = [];
      selects.forEach(function (sel) {
        if (sel.selectedIndex > 0) filters.push(stem(sel.options[sel.selectedIndex].text));
      });
      var shown = 0;
      cards.forEach(function (card) {
        var text = norm(card.textContent);
        var ok = (!q || text.indexOf(q) !== -1) && filters.every(function (f) { return text.indexOf(f) !== -1; });
        card.classList.toggle('is-hidden', !ok);
        if (ok) shown++;
      });
      empty.hidden = shown > 0;
      if (count) count.textContent = (q || filters.length) ? shown : total;
    }

    search.addEventListener('input', apply);
    selects.forEach(function (s) { s.addEventListener('change', apply); });
  })();

  // ==========================================
  // 21. Карточка проекта: галерея (project-item.html)
  // ==========================================
  (function () {
    var gallery = document.querySelector('.project-gallery');
    if (!gallery) return;
    var thumbs = gallery.querySelectorAll('.project-thumb');
    var label = gallery.querySelector('.project-gallery__main > span');
    var prev = gallery.querySelector('.project-gallery__arrow--prev');
    var next = gallery.querySelector('.project-gallery__arrow--next');
    if (!thumbs.length) return;

    var cur = 0;
    function show(i) {
      cur = (i + thumbs.length) % thumbs.length;
      thumbs.forEach(function (t, n) { t.classList.toggle('is-active', n === cur); });
      if (label) label.textContent = label.textContent.replace(/Фото\s*\d+/, 'Фото ' + (cur + 1));
    }
    thumbs.forEach(function (t, n) { t.addEventListener('click', function () { show(n); }); });
    if (prev) prev.addEventListener('click', function () { show(cur - 1); });
    if (next) next.addEventListener('click', function () { show(cur + 1); });
  })();

  // ==========================================
  // 22. Каталог ЖКХ: фильтры, сортировка, счётчик (zhkh.html)
  // ==========================================
  (function () {
    var form = document.querySelector('.filter-box');
    var grid = document.querySelector('.catalog-layout .catalog-grid');
    if (!form || !grid) return;
    // The site's model lists have their own filter, sorting and paging (components/ModelGrid.astro).
    if (form.closest('[data-model-grid]')) return;

    var cards = Array.prototype.slice.call(grid.querySelectorAll('.catalog-card'));
    var original = cards.slice();
    var counter = document.querySelector('.catalog-count strong');
    var sortSel = document.querySelector('.catalog-sort__select');
    var slider = document.getElementById('lumensSlider');
    var priceInputs = form.querySelectorAll('.filter-range__input');

    // Характеристики берём из описания карточки: «12 Вт, ~220 В, без датчика, 1400 Лм»
    cards.forEach(function (card) {
      var d = (card.querySelector('.catalog-card__desc') || {}).textContent || '';
      d = d.toLowerCase();
      var p = d.match(/(\d+)\s*вт/);
      var l = d.match(/(\d+)\s*лм/);
      if (p && !card.dataset.power) card.dataset.power = p[1];
      if (l && !card.dataset.lumens) card.dataset.lumens = l[1];
      if (!card.dataset.sensor) {
        card.dataset.sensor = /фотоакустич/.test(d) ? 'photoacoustic' : /акустич/.test(d) ? 'sound' : /без датчика/.test(d) ? 'none' : '';
      }
    });

    // Группы фильтров, по которым в карточках нет данных, отключаем — чтобы не обманывать посетителя
    var empty = document.createElement('div');
    empty.className = 'catalog-empty';
    empty.hidden = true;
    empty.innerHTML = '<strong>Ничего не найдено</strong>Измените параметры фильтра или сбросьте его.';
    grid.appendChild(empty);

    ['diffuser', 'bap', 'diameter'].forEach(function (name) {
      var hasData = cards.some(function (c) { return c.hasAttribute('data-' + name); });
      if (hasData) return;
      var inputs = form.querySelectorAll('input[name="' + name + '"]');
      if (!inputs.length) return;
      var group = inputs[0].closest('.filter-group');
      inputs.forEach(function (i) { i.disabled = true; });
      if (group) {
        group.classList.add('is-disabled');
        var hint = document.createElement('div');
        hint.className = 'filter-group__hint';
        hint.textContent = 'Нет данных по этим моделям';
        group.appendChild(hint);
      }
    });

    function checked(name) {
      return Array.prototype.map.call(form.querySelectorAll('input[name="' + name + '"]:checked'), function (i) { return i.value; });
    }

    function apply() {
      var power = checked('power');
      var sensor = checked('sensor');
      var minLm = slider ? parseInt(slider.value, 10) || 0 : 0;
      var pMin = parseFloat(priceInputs[0] && priceInputs[0].value);
      var pMax = parseFloat(priceInputs[1] && priceInputs[1].value);
      var shown = 0;

      cards.forEach(function (card) {
        var price = parseFloat(card.dataset.price);
        var ok = true;
        if (power.length && power.indexOf(card.dataset.power) === -1) ok = false;
        if (sensor.length && sensor.indexOf(card.dataset.sensor) === -1) ok = false;
        if (minLm && (parseInt(card.dataset.lumens, 10) || 0) < minLm) ok = false;
        if (!isNaN(pMin) && price < pMin) ok = false;
        if (!isNaN(pMax) && price > pMax) ok = false;
        card.classList.toggle('is-hidden', !ok);
        if (ok) shown++;
      });

      empty.hidden = shown > 0;
      if (counter) counter.textContent = shown;
    }

    function sort() {
      var mode = sortSel ? sortSel.value : 'popular';
      var list = original.slice();
      if (mode === 'popular') list.sort(function (a, b) { return (b.dataset.popularity || 0) - (a.dataset.popularity || 0); });
      if (mode === 'price-asc') list.sort(function (a, b) { return a.dataset.price - b.dataset.price; });
      if (mode === 'price-desc') list.sort(function (a, b) { return b.dataset.price - a.dataset.price; });
      // «новинки»: в данных карточек нет признака новизны — оставляем порядок из разметки
      list.forEach(function (card) { grid.insertBefore(card, empty); });
    }

    // сброс фильтра
    var applyBtn = form.querySelector('.filter-apply');
    if (applyBtn) {
      var reset = document.createElement('button');
      reset.type = 'button';
      reset.className = 'filter-reset';
      reset.textContent = 'Сбросить фильтр';
      applyBtn.insertAdjacentElement('afterend', reset);
      reset.addEventListener('click', function () {
        form.reset();
        if (slider) { var out = document.getElementById('lumensValue'); if (out) out.textContent = slider.value; }
        apply();
      });
    }

    form.addEventListener('submit', function (e) { e.preventDefault(); apply(); });
    form.addEventListener('change', apply);
    form.addEventListener('input', function (e) { if (e.target === slider || e.target.classList.contains('filter-range__input')) apply(); });
    if (sortSel) sortSel.addEventListener('change', sort);
    sort();
    apply();
  })();

  // ==========================================
  // 23. Документация: фильтр по типам и переход по якорям (document.html)
  // ==========================================
  (function () {
    var tags = document.querySelectorAll('.catalog-tag');
    var items = document.querySelectorAll('.doc-item[data-category]');
    if (!tags.length || !items.length) return;

    var main = document.querySelector('.catalog-main');
    var empty = document.createElement('div');
    empty.className = 'docs-empty';
    empty.hidden = true;
    empty.innerHTML = '<strong>Документов нет</strong>В этом разделе пока ничего не загружено.';
    if (main) main.appendChild(empty);

    function applyDocs(filter) {
      var shown = 0;
      items.forEach(function (it) {
        var ok = filter === 'all' || it.getAttribute('data-category') === filter;
        it.classList.toggle('is-hidden', !ok);
        if (ok) shown++;
      });
      // скрываем заголовки и списки, в которых ничего не осталось
      document.querySelectorAll('.product-docs-list').forEach(function (list) {
        var any = list.querySelector('.doc-item:not(.is-hidden)');
        list.classList.toggle('is-hidden', !any);
        var h = list.previousElementSibling;
        if (h && h.classList.contains('docs-category-title')) h.classList.toggle('is-hidden', !any);
      });
      empty.hidden = shown > 0;
    }

    tags.forEach(function (tag) {
      tag.addEventListener('click', function () { applyDocs(tag.getAttribute('data-filter') || 'all'); });
    });

    // переход по ссылкам вида document.html#ies из подвала и меню
    function fromHash(scroll) {
      var h = window.location.hash.replace('#', '');
      if (!h) return;
      var tag = document.querySelector('.catalog-tag[data-filter="' + h + '"]');
      if (!tag) return;
      tags.forEach(function (t) { t.classList.toggle('is-active', t === tag); });
      applyDocs(h);
      if (scroll) {
        var tagsBox = document.querySelector('.catalog-tags');
        if (tagsBox) tagsBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
    fromHash(false);
    window.addEventListener('hashchange', function () { fromHash(true); });
  })();

  // ==========================================
  // 24. Новости: реальная фильтрация по рубрикам (главная и news.html)
  // ==========================================
  (function () {
    var btns = document.querySelectorAll('.news__filter-btn');
    if (!btns.length) return;
    var section = btns[0].closest('.news');
    var cards = section ? section.querySelectorAll('.news-card') : [];
    var grid = section ? (section.querySelector('.news-grid-page') || section.querySelector('.news__grid')) : null;
    if (!cards.length || !grid) return;

    var empty = document.createElement('div');
    empty.className = 'news-empty';
    empty.hidden = true;
    empty.innerHTML = '<strong>Пока пусто</strong>В этой рубрике ещё нет материалов.';
    grid.insertAdjacentElement('afterend', empty);

    // «Новинка» и «новинки светильников» — одна рубрика: сравниваем по началу слова
    function stem(s) { return String(s || '').toLowerCase().trim().slice(0, 5); }

    btns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var isAll = /^все/i.test(btn.textContent.trim());
        var key = stem(btn.textContent);
        var shown = 0;
        cards.forEach(function (card) {
          var tag = card.querySelector('.news-card__tag');
          var ok = isAll || (tag && stem(tag.textContent) === key);
          card.classList.toggle('is-hidden', !ok);
          if (ok) shown++;
        });
        empty.hidden = shown > 0;
        grid.style.display = shown ? '' : 'none';
      });
    });
  })();

  // ==========================================
  // 25. Калькулятор: подпись в легенде графика меняется вместе с типом светильника
  // ==========================================
  (function () {
    var group = document.getElementById('calcType');
    var legend = document.querySelectorAll('.calc-legend-item');
    if (!group || legend.length < 2) return;
    var item = legend[1];
    group.addEventListener('click', function (e) {
      var btn = e.target.closest('.calc-btn');
      if (!btn) return;
      item.lastChild.textContent = ' ' + (btn.getAttribute('data-val') === 'none' ? 'Без датчика' : 'С датчиком ' + btn.textContent.trim());
    });
  })();

  // ==========================================
  // 26. Кнопка «наверх»
  // ==========================================
  (function () {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'to-top';
    btn.setAttribute('aria-label', 'Наверх');
    btn.innerHTML = '<svg viewBox="0 0 24 24"><polyline points="18 15 12 9 6 15"></polyline></svg>';
    document.body.appendChild(btn);

    function update() { btn.classList.toggle('is-visible', window.pageYOffset > 700); }
    btn.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
    window.addEventListener('scroll', update, { passive: true });
    update();
  })();


  // ==========================================
  // 27. Мобильная шапка: поиск в выезжающей панели, взаимное закрытие с меню
  // ==========================================
  (function () {
    var form = document.querySelector('.topbar__search');
    var panel = document.getElementById('mSearch');
    var btn = document.querySelector('.icon-btn--search');
    var nav = document.getElementById('mainNav');
    var burger = document.querySelector('.nav-toggle');
    if (!form || !panel || !btn) return;
    var home = form.parentNode, anchor = form.nextSibling;
    var mq = window.matchMedia('(max-width: 768px)');

    function place() {
      if (mq.matches) { if (form.parentNode !== panel) panel.appendChild(form); }
      else {
        if (form.parentNode !== home) home.insertBefore(form, anchor && anchor.parentNode === home ? anchor : null);
        panel.hidden = true; btn.setAttribute('aria-expanded', 'false');
      }
    }
    function setSearch(open) {
      panel.hidden = !open;
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) {
        if (nav && nav.classList.contains('is-open') && burger) burger.click();
        var i = form.querySelector('.topbar__input'); if (i) i.focus();
      }
    }
    btn.addEventListener('click', function () { setSearch(panel.hidden); });
    if (burger) burger.addEventListener('click', function () {
      // к моменту клика состояние бургера уже переключено другим обработчиком
      if (nav.classList.contains('is-open') && !panel.hidden) setSearch(false);
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) setSearch(false); });
    document.addEventListener('click', function (e) {
      if (!panel.hidden && !e.target.closest('#mSearch, .icon-btn--search, .nav-toggle')) setSearch(false);
    });
    (mq.addEventListener ? mq.addEventListener('change', place) : mq.addListener(place));
    place();
    // если пришли с запросом ?q= — сразу показать поле
    if (mq.matches && new URLSearchParams(location.search).get('q')) setSearch(true);
  })();


  // ==========================================
  // 28. FAQ: аккордеон, поиск и темы; рекламация: файлы и номер обращения
  // ==========================================
  (function () {
    // аккордеон (страница FAQ и мини-блоки)
    document.addEventListener('click', function (e) {
      var q = e.target.closest('.faq-q');
      if (!q) return;
      var item = q.closest('.faq-item');
      var ans = item && item.querySelector('.faq-a');
      if (!ans) return;
      var open = q.getAttribute('aria-expanded') === 'true';
      q.setAttribute('aria-expanded', open ? 'false' : 'true');
      ans.hidden = open;
    });

    // поиск и темы на странице FAQ
    var list = document.getElementById('faqList');
    if (list) {
      var input = document.getElementById('faqSearch');
      var empty = document.getElementById('faqEmpty');
      var chips = document.querySelectorAll('.faq-chip');
      var group = 'all';
      function norm(s) { return String(s || '').toLowerCase().replace(/ё/g, 'е'); }
      function apply() {
        var words = norm(input.value).trim().split(/\s+/).filter(Boolean);
        var shown = 0;
        list.querySelectorAll('.faq-group').forEach(function (g) {
          var vis = 0;
          g.querySelectorAll('.faq-item').forEach(function (it) {
            var hay = norm(it.getAttribute('data-q'));
            var ok = (group === 'all' || g.getAttribute('data-group') === group) && words.every(function (w) { return hay.indexOf(w) !== -1; });
            it.classList.toggle('is-hidden', !ok);
            if (ok) vis++;
          });
          g.classList.toggle('is-hidden', vis === 0);
          shown += vis;
        });
        empty.hidden = shown !== 0;
      }
      input.addEventListener('input', apply);
      chips.forEach(function (c) {
        c.addEventListener('click', function () {
          group = c.getAttribute('data-group');
          chips.forEach(function (x) { x.classList.toggle('is-active', x === c); });
          apply();
        });
      });
      // открыть вопрос по якорю #faN
      if (location.hash && /^#fa\d+$/.test(location.hash)) {
        var a = document.querySelector(location.hash);
        var b = a && a.previousElementSibling && a.previousElementSibling.querySelector('.faq-q');
        if (b) b.click();
      }
    }

    // рекламация: имена файлов и номер обращения
    var file = document.getElementById('recFile');
    if (file) {
      var names = document.getElementById('recFileNames');
      file.addEventListener('change', function () {
        var n = file.files.length;
        names.textContent = n === 0 ? 'Файл не выбран' : (n === 1 ? file.files[0].name : 'Выбрано файлов: ' + n);
      });
    }
    var rec = document.querySelector('.rec-form');
    if (rec && !document.getElementById('recSuccess')) rec = null;
    if (rec) {
      rec.addEventListener('luch:sent', function () {
        var box = document.getElementById('recSuccess');
        var d = new Date();
        document.getElementById('recNumber').textContent = 'РК-' + d.getFullYear() + '-' + String(Math.floor(1000 + Math.random() * 9000));
        box.hidden = false;
        if (names) names.textContent = 'Файл не выбран';
        box.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    }
  })();

  // ==========================================
  // 29. ВЭД: вкладки стран и подпись налогового номера
  // ==========================================
  (function () {
    var tabs = document.querySelectorAll('.ved-tab');
    if (!tabs.length) return;
    var sel = document.getElementById('vedCountry');
    var tax = document.getElementById('vedTax');
    var LABEL = { kz: 'БИН или ИИН', kg: 'ИНН', by: 'УНП' };
    function show(k, focusTab) {
      tabs.forEach(function (t) {
        var on = t.dataset.country === k;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        document.getElementById('vp-' + t.dataset.country).hidden = !on;
        if (on && focusTab) t.focus();
      });
      if (sel) sel.value = k;
      if (tax) { tax.placeholder = LABEL[k] + ' *'; }
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { show(t.dataset.country); });
      t.addEventListener('keydown', function (e) {
        var j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : -1;
        if (j < 0) return;
        e.preventDefault();
        show(tabs[(j + tabs.length) % tabs.length].dataset.country, true);
      });
    });
    if (sel) sel.addEventListener('change', function () { show(sel.value); });
    var h = (location.hash || '').replace('#', '');
    if (LABEL[h]) show(h);
    else show('kz');
  })();

});
