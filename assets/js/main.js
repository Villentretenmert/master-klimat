/* Мастер-Климат — интерактив сайта (без библиотек) */
(function () {
  'use strict';

  var COUNTER_ID = 103654833;           // номер счётчика Яндекс.Метрики
  var WHATSAPP_PHONE = '79183892597';   // WhatsApp для заявок

  /* Цели Метрики (метод reachGoal): click_phone, click_whatsapp, lead_form */
  function reachGoal(name, params) {
    try {
      if (typeof window.ym === 'function') {
        window.ym(COUNTER_ID, 'reachGoal', name, params || {});
      }
    } catch (err) { /* счётчик может быть заблокирован — не мешаем работе сайта */ }
  }

  /* ---------- UTM-метки: сохраняем на сессию, чтобы передать в заявку ---------- */
  var UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'yclid'];
  var utm = (function () {
    var data = {};
    try {
      var params = new URLSearchParams(window.location.search);
      UTM_KEYS.forEach(function (key) {
        var value = params.get(key);
        if (value) data[key] = value;
      });
      if (Object.keys(data).length) {
        sessionStorage.setItem('mk_utm', JSON.stringify(data));
      } else {
        var saved = sessionStorage.getItem('mk_utm');
        if (saved) data = JSON.parse(saved) || {};
      }
    } catch (err) { data = {}; }
    return data;
  })();

  /* ---------- Цели по кликам на телефон и WhatsApp ---------- */
  document.addEventListener('click', function (event) {
    var link = event.target && event.target.closest ? event.target.closest('a[href]') : null;
    if (!link) return;
    var href = link.getAttribute('href') || '';
    if (href.indexOf('tel:') === 0) {
      reachGoal('click_phone');
    } else if (href.indexOf('wa.me') !== -1) {
      reachGoal('click_whatsapp');
    }
  });

  /* ---------- Шапка: тень при прокрутке ---------- */
  var header = document.querySelector('.site-header');
  if (header) {
    var onScroll = function () {
      header.classList.toggle('is-scrolled', (window.scrollY || window.pageYOffset || 0) > 8);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- Мобильное меню ---------- */
  var navToggle = document.getElementById('nav-toggle');
  var nav = document.getElementById('site-nav');
  if (navToggle && nav) {
    var closeNav = function () {
      nav.classList.remove('is-open');
      navToggle.classList.remove('is-active');
      navToggle.setAttribute('aria-expanded', 'false');
      navToggle.setAttribute('aria-label', 'Открыть меню');
    };
    navToggle.addEventListener('click', function () {
      var open = !nav.classList.contains('is-open');
      nav.classList.toggle('is-open', open);
      navToggle.classList.toggle('is-active', open);
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      navToggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    });
    nav.addEventListener('click', function (event) {
      if (event.target.closest && event.target.closest('a')) closeNav();
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && nav.classList.contains('is-open')) {
        closeNav();
        navToggle.focus();
      }
    });
    document.addEventListener('click', function (event) {
      if (!nav.classList.contains('is-open')) return;
      if (nav.contains(event.target) || navToggle.contains(event.target)) return;
      closeNav();
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 1100) closeNav();
    });
  }

  /* ---------- Кнопки «Заказать»: подставляем услугу в форму ---------- */
  var serviceSelect = document.getElementById('lead-service');
  if (serviceSelect) {
    var serviceButtons = document.querySelectorAll('[data-service]');
    Array.prototype.forEach.call(serviceButtons, function (el) {
      el.addEventListener('click', function () {
        var value = el.getAttribute('data-service');
        for (var i = 0; i < serviceSelect.options.length; i++) {
          if (serviceSelect.options[i].value === value) {
            serviceSelect.selectedIndex = i;
            break;
          }
        }
      });
    });
  }

  /* ---------- Маска телефона ---------- */
  var phoneInput = document.getElementById('lead-phone');
  if (phoneInput) {
    phoneInput.addEventListener('input', function () {
      var digits = this.value.replace(/\D/g, '');
      if (digits && digits.charAt(0) === '8') digits = '7' + digits.slice(1);
      if (digits && digits.charAt(0) !== '7') digits = '7' + digits;
      digits = digits.slice(0, 11);
      if (!digits) { this.value = ''; return; }
      var out = '+7';
      if (digits.length > 1) out += ' (' + digits.slice(1, 4);
      if (digits.length >= 5) out += ') ' + digits.slice(4, 7);
      if (digits.length >= 8) out += '-' + digits.slice(7, 9);
      if (digits.length >= 10) out += '-' + digits.slice(9, 11);
      this.value = out;
    });
  }

  /* ---------- Форма заявки: собираем текст и открываем WhatsApp ---------- */
  var form = document.getElementById('lead-form');
  if (form) {
    var statusBox = document.getElementById('form-status');
    var leadName = document.getElementById('lead-name');
    var leadComment = document.getElementById('lead-comment');
    var leadConsent = document.getElementById('lead-consent');
    var leadCompany = document.getElementById('lead-company');

    var showStatus = function (text, linkUrl, isError) {
      if (!statusBox) return;
      statusBox.hidden = false;
      statusBox.classList.toggle('is-error', !!isError);
      statusBox.textContent = '';
      if (!linkUrl) {
        statusBox.textContent = text;
        return;
      }
      var msg = document.createElement('span');
      msg.appendChild(document.createTextNode(text));
      var a = document.createElement('a');
      a.href = linkUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = 'нажмите сюда';
      msg.appendChild(a);
      msg.appendChild(document.createTextNode(' или позвоните по телефону +7 918 389-25-97.'));
      statusBox.appendChild(msg);
    };

    form.addEventListener('submit', function (event) {
      event.preventDefault();

      // ловушка для ботов: скрытое поле должно оставаться пустым
      if (leadCompany && leadCompany.value) return;

      var phone = phoneInput ? phoneInput.value.trim() : '';
      var digits = phone.replace(/\D/g, '');
      if (digits.length !== 11 || digits.charAt(0) !== '7') {
        if (phoneInput) {
          phoneInput.setCustomValidity('Укажите телефон в формате +7 (___) ___-__-__');
          phoneInput.reportValidity();
          phoneInput.addEventListener('input', function () { phoneInput.setCustomValidity(''); }, { once: true });
        }
        return;
      }
      if (leadConsent && !leadConsent.checked) {
        leadConsent.reportValidity();
        return;
      }
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      var name = leadName ? leadName.value.trim() : '';
      var service = serviceSelect ? serviceSelect.value : '';
      var comment = leadComment ? leadComment.value.trim() : '';

      var lines = ['Здравствуйте! Заявка с сайта master-klimat.site'];
      if (name) lines.push('Имя: ' + name);
      lines.push('Телефон: ' + phone);
      if (service) lines.push('Услуга: ' + service);
      if (comment) lines.push('Комментарий: ' + comment);
      var utmKeys = Object.keys(utm);
      if (utmKeys.length) {
        lines.push('Источник: ' + utmKeys.map(function (key) { return key + '=' + utm[key]; }).join(', '));
      }

      var url = 'https://wa.me/' + WHATSAPP_PHONE + '?text=' + encodeURIComponent(lines.join('\n'));

      var opened = false;
      try { opened = !!window.open(url, '_blank', 'noopener'); } catch (err) { opened = false; }

      reachGoal('lead_form', { service: service || 'не указана' });

      showStatus(
        opened ? 'Открываем WhatsApp… Если чат не открылся, ' : 'Не удалось автоматически открыть WhatsApp. ',
        url,
        false
      );
    });
  }

  /* ---------- Галерея: лайтбокс ---------- */
  var dialog = document.getElementById('lightbox');
  var works = Array.prototype.slice.call(document.querySelectorAll('.work'));
  if (dialog && works.length) {
    if (typeof dialog.showModal !== 'function') {
      // запасной вариант для старых браузеров
      works.forEach(function (item) {
        item.addEventListener('click', function () {
          window.open(item.getAttribute('data-full'), '_blank', 'noopener');
        });
      });
    } else {
      var lbImg = document.getElementById('lightbox-img');
      var lbCap = document.getElementById('lightbox-cap');
      var lbCount = document.getElementById('lightbox-count');
      var current = 0;

      var show = function (index) {
        current = (index + works.length) % works.length;
        var item = works[current];
        var img = item.querySelector('img');
        lbImg.src = item.getAttribute('data-full');
        lbImg.alt = img ? img.alt : '';
        lbCap.textContent = item.getAttribute('data-caption') || '';
        lbCount.textContent = (current + 1) + ' / ' + works.length;
      };
      var closeLb = function () { dialog.close(); };

      works.forEach(function (item, index) {
        item.addEventListener('click', function () {
          show(index);
          dialog.showModal();
          document.documentElement.classList.add('lb-open');
        });
      });

      dialog.querySelector('.lightbox__close').addEventListener('click', closeLb);
      dialog.querySelector('.lightbox__nav--prev').addEventListener('click', function () { show(current - 1); });
      dialog.querySelector('.lightbox__nav--next').addEventListener('click', function () { show(current + 1); });

      dialog.addEventListener('click', function (event) {
        if (event.target === dialog) closeLb();
      });
      dialog.addEventListener('keydown', function (event) {
        if (event.key === 'ArrowLeft') { show(current - 1); event.preventDefault(); }
        if (event.key === 'ArrowRight') { show(current + 1); event.preventDefault(); }
      });
      dialog.addEventListener('close', function () {
        document.documentElement.classList.remove('lb-open');
        lbImg.src = '';
      });

      var touchX = null;
      dialog.addEventListener('touchstart', function (event) {
        touchX = event.changedTouches[0].clientX;
      }, { passive: true });
      dialog.addEventListener('touchend', function (event) {
        if (touchX === null) return;
        var dx = event.changedTouches[0].clientX - touchX;
        touchX = null;
        if (Math.abs(dx) > 45) show(dx < 0 ? current + 1 : current - 1);
      }, { passive: true });
    }
  }

  /* ---------- Появление блоков при прокрутке ---------- */
  var reduceMotion = false;
  try { reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (err) {}
  if (!reduceMotion && 'IntersectionObserver' in window) {
    var revealEls = document.querySelectorAll('.reveal');
    if (revealEls.length) {
      document.documentElement.classList.add('js');
      var revealObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var el = entry.target;
          el.classList.add('is-in');
          revealObserver.unobserve(el);
          // после анимации снимаем классы, чтобы не мешали hover-эффектам
          window.setTimeout(function () { el.classList.remove('reveal', 'is-in'); }, 1100);
        });
      }, { rootMargin: '0px 0px -7% 0px', threshold: 0.06 });
      Array.prototype.forEach.call(revealEls, function (el) { revealObserver.observe(el); });
    }
  }

  /* ---------- Подсветка активного пункта меню ---------- */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav > a[href^="#"]'));
  if (navLinks.length && 'IntersectionObserver' in window) {
    var spySections = [];
    navLinks.forEach(function (link) {
      var sec = document.querySelector(link.getAttribute('href'));
      if (sec) spySections.push(sec);
    });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navLinks.forEach(function (link) {
          link.classList.toggle('is-active', link.getAttribute('href') === '#' + entry.target.id);
        });
      });
    }, { rootMargin: '-42% 0px -52% 0px', threshold: 0 });
    spySections.forEach(function (sec) { spy.observe(sec); });
  }

  /* ---------- Кнопка «Наверх» ---------- */
  var toTop = document.getElementById('to-top');
  if (toTop) {
    var toggleToTop = function () {
      toTop.classList.toggle('is-visible', (window.scrollY || window.pageYOffset || 0) > 700);
    };
    window.addEventListener('scroll', toggleToTop, { passive: true });
    toggleToTop();
    toTop.addEventListener('click', function () {
      try { window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }); }
      catch (err) { window.scrollTo(0, 0); }
    });
  }
})();
