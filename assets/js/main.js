/* Leena Ambwani & Associates: site behaviour (vanilla JS, no dependencies) */
(function () {
  'use strict';

  var doc = document.documentElement;
  doc.classList.add('js');

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  var yr = $('#year');
  if (yr) yr.textContent = new Date().getFullYear();

  /* ---------- Menu: letter-roll hover effect ---------- */
  $$('.main-menu .navigation > li > a').forEach(function (a) {
    var label = a.textContent.trim();
    a.textContent = '';
    var vis = document.createElement('span');
    vis.className = 'menu-text';
    vis.setAttribute('aria-hidden', 'true');
    label.split('').forEach(function (ch, i) {
      var s = document.createElement('span');
      s.textContent = ch === ' ' ? ' ' : ch;
      s.style.transitionDelay = (i * 0.05).toFixed(2) + 's';
      vis.appendChild(s);
    });
    var sr = document.createElement('span');
    sr.className = 'sr-only';
    sr.textContent = label;
    a.appendChild(vis);
    a.appendChild(sr);
  });

  // Escape closes the services dropdown while it is open by focus
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      var dd = $('.dropdown:focus-within');
      if (dd) { var a = $('a', dd); if (a) a.blur(); }
    }
  });

  /* ---------- Sticky header ---------- */
  var upper = $('.header-upper');
  var toTop = $('.scroll-to-top');
  function onScroll() {
    var y = window.pageYOffset;
    if (upper) upper.classList.toggle('is-fixed', y > 220);
    if (toTop) toTop.hidden = y < 500;
    spy();
  }

  /* ---------- Scroll-spy ---------- */
  var links = $$('.navigation a[data-spy]');
  var spyMap = links.map(function (l) { return { link: l, el: document.getElementById(l.dataset.spy) }; }).filter(function (m) { return m.el; });
  function spy() {
    var line = window.innerHeight * 0.35, current = spyMap[0];
    spyMap.forEach(function (m) { if (m.el.getBoundingClientRect().top <= line) current = m; });
    spyMap.forEach(function (m) {
      if (m === current) m.link.setAttribute('aria-current', 'true'); else m.link.removeAttribute('aria-current');
    });
  }
  var ticking = false;
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(function () { onScroll(); ticking = false; }); }
  }, { passive: true });

  /* ---------- Offcanvas menu ---------- */
  var off = $('#offcanvas');
  var backdrop = $('.offcanvas-backdrop');
  var offTriggers = $$('[aria-controls="offcanvas"]');
  var lastTrigger = null;
  function setOff(open, trigger) {
    if (open) lastTrigger = trigger || document.activeElement;
    off.classList.toggle('is-open', open);
    off.setAttribute('aria-hidden', String(!open));
    if (open) { off.removeAttribute('inert'); } else { off.setAttribute('inert', ''); }
    backdrop.hidden = false;
    requestAnimationFrame(function () { backdrop.classList.toggle('is-open', open); });
    if (!open) setTimeout(function () { if (!off.classList.contains('is-open')) backdrop.hidden = true; }, 400);
    offTriggers.forEach(function (t) { t.setAttribute('aria-expanded', String(open)); });
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) { var c = $('.offcanvas__close', off); setTimeout(function () { c.focus(); }, 80); }
    else if (lastTrigger) lastTrigger.focus();
  }
  if (off) {
    off.setAttribute('inert', '');
    backdrop.hidden = true;
    offTriggers.forEach(function (t) { t.addEventListener('click', function () { setOff(true, t); }); });
    $('.offcanvas__close', off).addEventListener('click', function () { setOff(false); });
    backdrop.addEventListener('click', function () { setOff(false); });
    $$('a', off).forEach(function (a) { a.addEventListener('click', function () { if (a.getAttribute('href').charAt(0) === '#') { lastTrigger = null; setOff(false); } }); });
    document.addEventListener('keydown', function (e) {
      if (!off.classList.contains('is-open')) return;
      if (e.key === 'Escape') setOff(false);
      if (e.key === 'Tab') {
        var f = $$('a, button', off).filter(function (el) { return el.offsetParent !== null; });
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* ---------- Search popup ---------- */
  var sp = $('#search-popup');
  var spBtn = $('.search-box-btn');
  var spInput = $('#site-search');
  var spMsg = $('.search-popup__msg');
  function openSearch(open) {
    sp.hidden = !open;
    spBtn.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) { spInput.value = ''; spMsg.textContent = ''; spInput.focus(); } else spBtn.focus();
  }
  if (sp) {
    spBtn.addEventListener('click', function () { openSearch(true); });
    $('.close-search', sp).addEventListener('click', function () { openSearch(false); });
    document.addEventListener('keydown', function (e) {
      if (sp.hidden) return;
      if (e.key === 'Escape') openSearch(false);
      if (e.key === 'Tab') {
        var f = $$('input, button', sp);
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    $('.search-popup__form', sp).addEventListener('submit', function (e) {
      e.preventDefault();
      var n = findServices(spInput.value, 'all');
      if (n) { openSearch(false); $('#services').scrollIntoView(); } else spMsg.textContent = 'No services match "' + spInput.value + '".';
    });
  }

  /* ---------- Services: expand + finder ---------- */
  var cards = $$('#service-grid .service-block_two');
  var extras = cards.filter(function (c) { return c.classList.contains('is-extra'); });
  var toggle = $('#services-toggle');
  var sStatus = $('#services-status');
  var expanded = false;
  function setExpanded(v) {
    expanded = v;
    extras.forEach(function (c) { c.hidden = !v; if (v) c.classList.add('is-in'); });
    if (toggle) {
      toggle.setAttribute('aria-expanded', String(v));
      $$('.lbl', toggle).forEach(function (l) { l.textContent = v ? 'Show Fewer' : 'View All Services'; });
    }
  }
  if (toggle) toggle.addEventListener('click', function () {
    setExpanded(!expanded);
    sStatus.textContent = expanded ? 'Showing all 15 services.' : 'Showing the first 6 services.';
  });

  function findServices(q, cat) {
    q = (q || '').trim().toLowerCase();
    var n = 0, filtering = q || cat !== 'all';
    cards.forEach(function (c) {
      var text = c.textContent.toLowerCase();
      var ok = (!q || text.indexOf(q) > -1) && (cat === 'all' || c.dataset.cat === cat);
      if (filtering) { c.hidden = !ok; if (ok) { c.classList.add('is-in', 'is-extra'); n++; } }
    });
    if (!filtering) { setExpanded(false); cards.forEach(function (c, i) { c.hidden = i > 5; }); n = 6; }
    sStatus.textContent = 'Showing ' + n + ' matching services.';
    if (toggle) toggle.parentNode.hidden = !!filtering;
    return n;
  }
  var finder = $('#service-finder');
  if (finder) finder.addEventListener('submit', function (e) {
    e.preventDefault();
    var n = findServices($('#sf-key').value, $('#sf-cat').value);
    var msg = $('#sf-msg');
    if (n === 0) { msg.textContent = 'No services match your search. Try a different keyword or category.'; return; }
    msg.textContent = n + ' matching service' + (n === 1 ? '' : 's') + ' found.';
    $('#services').scrollIntoView();
  });

  /* ---------- Hero slider ---------- */
  var heroSlides = $$('.slider-one .slide');
  var hIdx = 0, hTimer = null, hPaused = reduceMotion;
  var pauseBtn = $('.slider-one_pause');
  function showHero(i) {
    hIdx = (i + heroSlides.length) % heroSlides.length;
    heroSlides.forEach(function (s, n) {
      var on = n === hIdx;
      s.classList.toggle('is-active', on);
      s.setAttribute('aria-hidden', String(!on));
      if (on) s.removeAttribute('inert'); else s.setAttribute('inert', '');
      $$('a', s).forEach(function (a) { if (on) a.removeAttribute('tabindex'); else a.setAttribute('tabindex', '-1'); });
    });
  }
  function startHero() { stopHero(); if (!hPaused) hTimer = setInterval(function () { showHero(hIdx + 1); }, 7000); }
  function stopHero() { clearInterval(hTimer); }
  if (heroSlides.length) {
    $('.main-slider-prev').addEventListener('click', function () { showHero(hIdx - 1); startHero(); });
    $('.main-slider-next').addEventListener('click', function () { showHero(hIdx + 1); startHero(); });
    var hero = $('.slider-one');
    hero.addEventListener('mouseenter', stopHero);
    hero.addEventListener('mouseleave', startHero);
    hero.addEventListener('focusin', stopHero);
    hero.addEventListener('focusout', startHero);
    if (pauseBtn) {
      if (reduceMotion) pauseBtn.hidden = true;
      pauseBtn.addEventListener('click', function () {
        hPaused = !hPaused;
        pauseBtn.setAttribute('aria-pressed', String(hPaused));
        pauseBtn.querySelector('use').setAttribute('href', hPaused ? '#i-play' : '#i-pause');
        pauseBtn.querySelector('.sr-only').textContent = hPaused ? 'Play slideshow' : 'Pause slideshow';
        hPaused ? stopHero() : startHero();
      });
    }
    startHero();
  }
  var cross = $('.slider-one_info-cross');
  if (cross) cross.addEventListener('click', function () { $('#chat-card').classList.add('is-closed'); });

  /* ---------- Testimonial carousel ---------- */
  var tSlides = $$('.testimonial-block_one');
  var dots = $$('.testimonial-one_carousel-pagination .dot');
  var tIdx = 0;
  function showT(i) {
    tIdx = (i + tSlides.length) % tSlides.length;
    tSlides.forEach(function (s, n) {
      var on = n === tIdx;
      s.classList.toggle('is-active', on);
      s.setAttribute('aria-hidden', String(!on));
      if (on) s.removeAttribute('inert'); else s.setAttribute('inert', '');
    });
    dots.forEach(function (d, n) { d.classList.toggle('is-active', n === tIdx); d.setAttribute('aria-selected', String(n === tIdx)); });
  }
  if (tSlides.length) {
    $('.testimonial-one_carousel-prev').addEventListener('click', function () { showT(tIdx - 1); });
    $('.testimonial-one_carousel-next').addEventListener('click', function () { showT(tIdx + 1); });
    dots.forEach(function (d, n) { d.addEventListener('click', function () { showT(n); }); });
  }

  /* ---------- Team share button ---------- */
  var share = $('.team-block_one-share');
  if (share) share.addEventListener('click', function () {
    share.setAttribute('aria-expanded', String(share.getAttribute('aria-expanded') !== 'true'));
  });

  /* ---------- Accordion ---------- */
  $$('.acc-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') === 'true';
      $$('.acc-btn').forEach(function (b) {
        b.setAttribute('aria-expanded', 'false');
        $('#' + b.getAttribute('aria-controls')).hidden = true;
      });
      if (!open) { btn.setAttribute('aria-expanded', 'true'); $('#' + btn.getAttribute('aria-controls')).hidden = false; }
    });
  });

  /* ---------- Reveal on scroll (WOW / title-anim / skew) ---------- */
  var revealEls = $$('[data-anim], .title-anim, .skewElem');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -5% 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- Counters (odometer-style) ---------- */
  var counters = $$('[data-count]');
  if (counters.length && 'IntersectionObserver' in window && !reduceMotion) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target, end = parseInt(el.dataset.count, 10), t0 = performance.now(), dur = 1800;
        (function tick(now) {
          var t = Math.min((now - t0) / dur, 1);
          el.textContent = Math.round(end * (1 - Math.pow(1 - t, 3)));
          if (t < 1) requestAnimationFrame(tick);
        })(t0);
        cio.unobserve(el);
      });
    }, { threshold: 0.6 });
    counters.forEach(function (c) { c.textContent = '0'; cio.observe(c); });
  }

  /* ---------- Contact form: accessible validation ---------- */
  var form = $('#contact-form');
  if (form) {
    var summary = $('#error-summary');
    var success = $('#form-success');
    var rules = {
      name: function (v) { return v.trim().length < 2 ? 'Enter your full name.' : ''; },
      email: function (v) {
        if (!v.trim()) return 'Enter your email address.';
        return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Enter a valid email address, for example name@company.com.';
      },
      phone: function (v) { return v && !/^[+\d][\d\s()-]{6,}$/.test(v.trim()) ? 'Enter a valid phone number, for example +91 99984 00089.' : ''; },
      message: function (v) { return v.trim().length < 10 ? 'Tell us a little more (at least 10 characters).' : ''; }
    };
    var labels = { name: 'Full name', email: 'Email address', phone: 'Phone number', message: 'Your message' };
    var check = function (field) {
      var input = form.elements[field], err = $('#e-' + field), msg = rules[field](input.value);
      input.setAttribute('aria-invalid', msg ? 'true' : 'false');
      err.textContent = msg; err.hidden = !msg;
      return msg;
    };
    Object.keys(rules).forEach(function (f) {
      form.elements[f].addEventListener('blur', function () { if (form.elements[f].value || form.elements[f].getAttribute('aria-invalid')) check(f); });
      form.elements[f].addEventListener('input', function () { if (form.elements[f].getAttribute('aria-invalid') === 'true') check(f); });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      success.hidden = true;
      var errors = [];
      Object.keys(rules).forEach(function (f) { var m = check(f); if (m) errors.push({ f: f, m: m }); });
      if (errors.length) {
        summary.hidden = false;
        summary.innerHTML = '<p>Please fix ' + errors.length + (errors.length > 1 ? ' errors' : ' error') + ' before sending:</p><ul>' +
          errors.map(function (x) { return '<li><a href="#f-' + x.f + '">' + labels[x.f] + ': ' + x.m + '</a></li>'; }).join('') + '</ul>';
        summary.focus();
        $$('a', summary).forEach(function (a) { a.addEventListener('click', function (ev) { ev.preventDefault(); $(a.getAttribute('href')).focus(); }); });
        return;
      }
      summary.hidden = true;
      var d = new FormData(form);
      var body = 'Name: ' + d.get('name') + '\nEmail: ' + d.get('email') + '\nPhone: ' + (d.get('phone') || '-') + '\nService: ' + (d.get('service') || '-') + '\n\n' + d.get('message');
      success.hidden = false;
      window.location.href = 'mailto:info@leenaambwani.com?subject=' + encodeURIComponent('Website enquiry from ' + d.get('name')) + '&body=' + encodeURIComponent(body);
    });
  }

  onScroll();
})();
