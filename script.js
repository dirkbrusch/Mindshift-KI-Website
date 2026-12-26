/* Dirk Brusch — Keynote Speaker · Interaktion */
(function () {
  'use strict';

  /* ---- Nav: Hintergrund bei Scroll ---- */
  var nav = document.getElementById('nav');
  function onScroll() {
    if (window.scrollY > 40) nav.classList.add('scrolled');
    else nav.classList.remove('scrolled');
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---- Mobile-Menü ---- */
  var burger = document.getElementById('burger');
  var links = document.querySelector('.nav__links');
  function closeMenu() {
    links.classList.remove('open');
    burger.classList.remove('x');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Menü öffnen');
  }
  burger.addEventListener('click', function () {
    var open = links.classList.toggle('open');
    burger.classList.toggle('x', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
  });
  links.querySelectorAll('a').forEach(function (a) {
    a.addEventListener('click', closeMenu);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && links.classList.contains('open')) { closeMenu(); burger.focus(); }
  });

  /* ---- Reveal on scroll ---- */
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12 });
    reveals.forEach(function (r) { io.observe(r); });
  } else {
    reveals.forEach(function (r) { r.classList.add('in'); });
  }

  /* ---- Counter ---- */
  function easeOutQuart(t) { return 1 - Math.pow(1 - t, 4); }
  function animateCount(el) {
    var target = parseFloat(el.getAttribute('data-count'));
    var suffix = el.getAttribute('data-suffix') || '';
    var dur = 1800, start = null;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      el.innerHTML = Math.round(easeOutQuart(p) * target) + suffix;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var counters = document.querySelectorAll('[data-count]');
  if ('IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { animateCount(e.target); cio.unobserve(e.target); }
      });
    }, { threshold: 0.6 });
    counters.forEach(function (c) { cio.observe(c); });
  } else {
    counters.forEach(function (c) { c.innerHTML = c.getAttribute('data-count') + (c.getAttribute('data-suffix') || ''); });
  }

  /* ---- Anlass aus der Adresse vorbelegen (z. B. /?anlass=ki-einfuehrung#anfrage von der Themenseite) ---- */
  try {
    var anlassParam = new URLSearchParams(window.location.search).get('anlass');
    var anlassSel = document.getElementById('anlass');
    if (anlassParam && anlassSel && anlassSel.querySelector('option[value="' + anlassParam.replace(/[^a-z0-9-]/gi, '') + '"]')) {
      anlassSel.value = anlassParam;
    }
  } catch (e) {}

  /* ---- Keynote-Buttons: gewählte Keynote ins Formular übernehmen ---- */
  var keynoteField = document.getElementById('keynoteField');
  document.querySelectorAll('[data-keynote]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (keynoteField) keynoteField.value = btn.getAttribute('data-keynote');
      var msg = document.getElementById('nachricht');
      if (msg && !msg.value) {
        msg.value = 'Interesse an: ' + btn.getAttribute('data-keynote') + '\n\n';
      }
    });
  });

  /* ---- Klebriger Mobile-CTA ---- */
  var sticky = document.getElementById('stickyCta');
  var anfrageSection = document.getElementById('anfrage');
  var anfrageVisible = false;
  if (sticky && anfrageSection && 'IntersectionObserver' in window) {
    var sio = new IntersectionObserver(function (entries) {
      anfrageVisible = entries[0].isIntersecting;
      updateSticky();
    }, { threshold: 0.15 });
    sio.observe(anfrageSection);
    function updateSticky() {
      var past = window.scrollY > window.innerHeight * 0.7;
      var show = past && !anfrageVisible;
      sticky.classList.toggle('show', show);
      // Nur die sichtbare Leiste ist für Screenreader und Tastatur erreichbar
      sticky.setAttribute('aria-hidden', show ? 'false' : 'true');
      sticky.inert = !show;
    }
    window.addEventListener('scroll', updateSticky, { passive: true });
    updateSticky();
  }

  /* ---- Spam-Schutz: Ladezeitpunkt setzen (Zeit-Falle) ---- */
  var tsField = document.getElementById('tsField');
  if (tsField) tsField.value = String(Date.now());

  /* ---- Formular-Versand ---- */
  var form = document.getElementById('anfrageForm');
  var status = document.getElementById('formStatus');
  var submitBtn = document.getElementById('submitBtn');
  var ENDPOINT = 'https://api.mindshift-ki.de/contact.php';

  // Eigene Hinweise am Feld statt der Browser-Meldung (die duzt und hängt von der Browsersprache ab)
  function checkField(el) {
    var msg = el.validity.valid ? '' : (el.validity.valueMissing ? el.getAttribute('data-leer') : el.getAttribute('data-falsch')) || '';
    document.getElementById(el.id + '-hinweis').textContent = msg;
    if (el.validity.valid) el.removeAttribute('aria-invalid');
    else el.setAttribute('aria-invalid', 'true');
  }

  if (form) {
    var required = form.querySelectorAll('[data-leer]');
    // Ein angezeigter Hinweis verschwindet, sobald die Angabe stimmt
    required.forEach(function (el) {
      el.addEventListener('input', function () { if (el.getAttribute('aria-invalid')) checkField(el); });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      status.className = 'form__status';
      status.textContent = '';

      if (!form.checkValidity()) {
        required.forEach(checkField);
        // Erstes fehlerhaftes Feld mittig ins Bild holen, sonst kann es unter der festen Navigation liegen
        var firstInvalid = form.querySelector(':invalid');
        if (firstInvalid) {
          firstInvalid.scrollIntoView({ block: 'center', behavior: 'instant' });
          firstInvalid.focus({ preventScroll: true });
        }
        return;
      }
      submitBtn.disabled = true;
      var original = submitBtn.textContent;
      submitBtn.textContent = 'Wird gesendet …';

      var data = new FormData(form);
      fetch(ENDPOINT, { method: 'POST', body: data })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (res) {
          if (res.ok && res.j.success !== false) {
            form.reset();
            status.className = 'form__status ok';
            status.textContent = 'Vielen Dank — Ihre Anfrage ist da. Ich melde mich persönlich bei Ihnen.';
          } else {
            throw new Error('fail');
          }
        })
        .catch(function () {
          status.className = 'form__status err';
          status.innerHTML = 'Das hat leider nicht geklappt. Schreiben Sie mir direkt an <a href="mailto:dirk.brusch@mindshift-ki.de">dirk.brusch@mindshift-ki.de</a>.';
        })
        .finally(function () {
          submitBtn.disabled = false;
          submitBtn.textContent = original;
          // Rückmeldung immer in den sichtbaren Bereich holen
          status.scrollIntoView({ block: 'center' });
        });
    });
  }

  /* ---- Jahr im Footer aktuell halten (falls gewünscht) ---- */
})();
