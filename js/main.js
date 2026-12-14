/* PhysioNest — page interactions: accordions, carousel, scroll reveal, forms */
(function () {
  'use strict';

  var WHATSAPP_NUMBER = '918660811031';

  document.documentElement.classList.remove('no-js');
  document.documentElement.classList.add('js');

  /* ---------- Accordion (FAQ) ---------- */
  document.querySelectorAll('[data-accordion]').forEach(function (acc) {
    acc.addEventListener('click', function (e) {
      var trigger = e.target.closest('.acc-trigger');
      if (!trigger || !acc.contains(trigger)) return;
      var item = trigger.closest('.acc-item');
      var open = trigger.getAttribute('aria-expanded') !== 'true';
      trigger.setAttribute('aria-expanded', String(open));
      item.classList.toggle('is-open', open);
      var panel = document.getElementById(trigger.getAttribute('aria-controls'));
      if (panel) panel.setAttribute('aria-hidden', String(!open));
    });
  });

  /* ---------- Carousel (testimonials) ---------- */
  document.querySelectorAll('[data-carousel]').forEach(function (root) {
    var track = root.querySelector('.carousel-track');
    var slides = Array.prototype.slice.call(track.children);
    var prev = root.querySelector('[data-carousel-prev]');
    var next = root.querySelector('[data-carousel-next]');
    var dotsWrap = root.querySelector('.carousel-dots');
    var dots = [];

    function perView() {
      var w = slides[0].getBoundingClientRect().width || 1;
      return Math.max(1, Math.round(track.clientWidth / w));
    }
    function pageCount() { return Math.max(1, slides.length - perView() + 1); }
    function current() {
      var w = slides[0].getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || 0);
      return Math.round(track.scrollLeft / w);
    }
    function goTo(i) {
      i = Math.max(0, Math.min(i, pageCount() - 1));
      track.scrollTo({ left: slides[i].offsetLeft - slides[0].offsetLeft, behavior: 'smooth' });
    }
    function buildDots() {
      if (!dotsWrap) return;
      dotsWrap.innerHTML = '';
      dots = [];
      for (var i = 0; i < pageCount(); i++) {
        var b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-label', 'Go to testimonial ' + (i + 1));
        b.addEventListener('click', goTo.bind(null, i));
        dotsWrap.appendChild(b);
        dots.push(b);
      }
      update();
    }
    function update() {
      var c = current();
      if (prev) prev.disabled = c <= 0;
      if (next) next.disabled = c >= pageCount() - 1;
      dots.forEach(function (d, i) { d.setAttribute('aria-current', String(i === c)); });
    }

    if (prev) prev.addEventListener('click', function () { goTo(current() - 1); });
    if (next) next.addEventListener('click', function () { goTo(current() + 1); });
    track.addEventListener('scroll', function () { window.requestAnimationFrame(update); }, { passive: true });
    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); goTo(current() + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(current() - 1); }
    });
    var resizeTimer;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(buildDots, 150);
    });
    buildDots();
  });

  /* ---------- Scroll reveal ---------- */
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* ---------- Get Appointment popup ----------
     Every link to get-appointment.html opens this dialog instead. The page
     itself stays as the fallback when JavaScript or <dialog> is unavailable. */
  var apptDialog = null;
  if (typeof HTMLDialogElement === 'function') {
    var ARROW = '<svg class="icon icon-arrow" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 448 512"><path d="M438.6 278.6c12.5-12.5 12.5-32.8 0-45.3l-160-160c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3L338.8 224 32 224c-17.7 0-32 14.3-32 32s14.3 32 32 32l306.7 0L233.4 393.4c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0l160-160z"/></svg>';
    var XMARK = '<svg class="icon" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 384 512"><path d="M342.6 150.6c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0L192 210.7 86.6 105.4c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3L146.7 256 41.4 361.4c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0L192 301.3 297.4 406.6c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8 0-45.3L237.3 256 342.6 150.6z"/></svg>';
    function field(id, name, type, label, auto, extra) {
      return '<div class="field' + (type === 'textarea' ? ' field--full' : '') + '">' +
        '<label for="' + id + '">' + label + '<span class="req" aria-hidden="true">*</span></label>' +
        (type === 'textarea'
          ? '<textarea id="' + id + '" name="' + name + '" placeholder="' + label + '" data-label="' + label + '" required></textarea>'
          : '<input id="' + id + '" name="' + name + '" type="' + type + '" placeholder="' + label + '" autocomplete="' + auto + '" data-label="' + label + '"' + (extra || '') + ' required>') +
        '<span class="field-error" role="alert"></span></div>';
    }
    apptDialog = document.createElement('dialog');
    apptDialog.className = 'appt-modal';
    apptDialog.setAttribute('aria-labelledby', 'appt-modal-title');
    apptDialog.innerHTML =
      '<div class="appt-card appt-modal__card">' +
        '<button class="appt-modal__close" type="button" aria-label="Close" data-close>' + XMARK + '</button>' +
        '<h2 id="appt-modal-title">Get Appointment</h2>' +
        '<p class="appt-modal__lead">Share your details and our team will call you to confirm a time.</p>' +
        '<form novalidate data-validate data-title="Get Appointment"' +
          ' data-endpoint="https://k5iewetbri.execute-api.ap-south-1.amazonaws.com/prod/contact"' +
          ' data-msg-sent="Thank you! Your details have been sent. Our team will contact you soon."' +
          ' data-msg-required="This field is required."' +
          ' data-msg-email="Please enter a valid email address."' +
          ' data-msg-phone="Please enter a valid phone number."' +
          ' data-msg-error="Sorry, your details could not be sent. Please try again, or email us at physionestblr9@gmail.com.">' +
          '<div class="form-grid">' +
            field('m-appt-first', 'firstName', 'text', 'First Name', 'given-name') +
            field('m-appt-last', 'lastName', 'text', 'Last Name', 'family-name') +
            '<div class="hp-field" aria-hidden="true"><label for="m-appt-hp">Leave this field empty</label><input id="m-appt-hp" name="m-appt-hp" type="text" tabindex="-1" autocomplete="off"></div>' +
            field('m-appt-phone', 'phoneNumber', 'tel', 'Phone', 'tel', ' data-phone') +
            field('m-appt-email', 'email', 'email', 'Email', 'email') +
            field('m-appt-message', 'message', 'textarea', 'Message') +
          '</div>' +
          '<div class="form-actions"><button class="btn btn--accent" type="submit">Book Now ' + ARROW + '</button></div>' +
          '<p class="form-status" role="status" aria-live="polite"></p>' +
        '</form>' +
      '</div>';
    document.body.appendChild(apptDialog);

    var lastTrigger = null;
    document.addEventListener('click', function (e) {
      var link = e.target.closest('a[href="get-appointment.html"]');
      if (!link || e.ctrlKey || e.metaKey || e.shiftKey || e.button > 0) return;
      e.preventDefault();
      lastTrigger = link;
      var st = apptDialog.querySelector('.form-status');
      if (st) st.className = 'form-status';
      apptDialog.showModal();
      apptDialog.querySelector('#m-appt-first').focus();
    });
    apptDialog.addEventListener('click', function (e) {
      // [data-close] button, or a click on the backdrop (outside the card)
      if (e.target === apptDialog || e.target.closest('[data-close]')) apptDialog.close();
    });
    apptDialog.addEventListener('close', function () {
      if (lastTrigger) lastTrigger.focus();
    });
  }

  /* ---------- Success popup (shown after any form is sent) ---------- */
  var successDialog = null;
  if (typeof HTMLDialogElement === 'function') {
    successDialog = document.createElement('dialog');
    successDialog.className = 'appt-modal success-modal';
    successDialog.setAttribute('aria-labelledby', 'success-title');
    successDialog.setAttribute('aria-describedby', 'success-text');
    successDialog.innerHTML =
      '<div class="appt-card success-card">' +
        '<div class="success-check" aria-hidden="true"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="M15 27l7.5 7.5L38 19"/></svg></div>' +
        '<p class="success-hello"></p>' +
        '<h2 id="success-title"></h2>' +
        '<p id="success-text" class="success-text"></p>' +
        '<ol class="success-steps"></ol>' +
        '<div class="success-actions">' +
          '<button class="btn btn--accent" type="button" data-close>Done</button>' +
          '<a class="btn btn--whatsapp" href="https://wa.me/918660811031" target="_blank" rel="noopener noreferrer">WhatsApp Us</a>' +
        '</div>' +
        '<p class="success-call">Need help sooner? Call <a href="tel:+918660811031">+91 86608 11031</a></p>' +
      '</div>';
    document.body.appendChild(successDialog);
    successDialog.addEventListener('click', function (e) {
      if (e.target === successDialog || e.target.closest('[data-close]')) successDialog.close();
    });
  }

  function showSuccess(form, data) {
    if (!successDialog) return false;
    var isContact = form.dataset.success === 'contact';
    var name = data.firstName || (data.name || '').split(' ')[0];
    var steps = isContact
      ? ['Our team reads your message', 'We reply to ' + (data.email || 'you') + ' or call you back']
      : ['Our team reviews your request', 'We call you on ' + (data.phoneNumber || 'your number') + ' to confirm a time', 'Your physiotherapist visits or meets you as planned'];
    successDialog.querySelector('.success-hello').textContent = name ? 'Thank you, ' + name + '!' : 'Thank you!';
    successDialog.querySelector('#success-title').textContent = isContact ? 'Message Sent Successfully' : 'Appointment Request Received';
    successDialog.querySelector('#success-text').textContent = isContact
      ? 'We have received your message and will get back to you soon.'
      : 'Your appointment request has been sent to PhysioNest. Here is what happens next:';
    var list = successDialog.querySelector('.success-steps');
    list.innerHTML = '';
    steps.forEach(function (s) { var li = document.createElement('li'); li.textContent = s; list.appendChild(li); });

    var parentDialog = form.closest('dialog');
    if (parentDialog && parentDialog.open) parentDialog.close();
    successDialog.showModal();
    successDialog.querySelector('[data-close]').focus();
    return true;
  }

  /* ---------- Forms ----------
     Each form validates on the client using the original site's messages.
     If the form has a data-endpoint attribute it is POSTed there (configure a
     backend to enable this). Without one, the details are handed off to
     WhatsApp, the booking channel the original site already uses. */
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var PHONE_RE = /^\+?[0-9\s\-()]{7,20}$/;

  function setError(field, message) {
    var wrap = field.closest('.field');
    if (!wrap) return;
    var err = wrap.querySelector('.field-error');
    wrap.classList.toggle('has-error', !!message);
    field.setAttribute('aria-invalid', message ? 'true' : 'false');
    if (err) err.textContent = message || '';
  }

  function validateField(form, field) {
    var value = field.value.trim();
    var msgs = form.dataset;
    if (field.required && !value) return msgs.msgRequired;
    if (value && field.type === 'email' && !EMAIL_RE.test(value)) return msgs.msgEmail;
    if (value && field.dataset.phone !== undefined && msgs.msgPhone && !PHONE_RE.test(value)) return msgs.msgPhone;
    return '';
  }

  function buildMessage(form) {
    var lines = [form.dataset.title || 'Appointment request'];
    form.querySelectorAll('[data-label]').forEach(function (f) {
      var v = f.value.trim();
      if (v) lines.push(f.dataset.label + ': ' + v);
    });
    return lines.join('\n');
  }

  document.querySelectorAll('form[data-validate]').forEach(function (form) {
    var fields = Array.prototype.slice.call(form.querySelectorAll('input:not([type=hidden]):not([tabindex="-1"]), textarea'));
    var status = form.querySelector('.form-status');

    fields.forEach(function (f) {
      f.addEventListener('blur', function () { if (f.value) setError(f, validateField(form, f)); });
      f.addEventListener('input', function () {
        if (f.closest('.field').classList.contains('has-error')) setError(f, validateField(form, f));
      });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var firstInvalid = null;
      fields.forEach(function (f) {
        var msg = validateField(form, f);
        setError(f, msg);
        if (msg && !firstInvalid) firstInvalid = f;
      });
      if (firstInvalid) { firstInvalid.focus(); return; }

      var honeypot = form.querySelector('.hp-field input');
      if (honeypot && honeypot.value) return;

      function showStatus(kind, text) {
        if (!status) return;
        status.className = 'form-status is-' + kind;
        status.textContent = text;
      }

      var endpoint = form.dataset.endpoint;
      if (endpoint) {
        /* Sent as JSON: each field's name becomes a line in the email, and a
           field named "email" becomes the reply-to address. */
        var payload = { form: form.dataset.title || 'Website form' };
        form.querySelectorAll('[data-label]').forEach(function (f) {
          var v = f.value.trim();
          if (v && f.name) payload[f.name] = v;
        });
        var btn = form.querySelector('[type=submit]');
        btn.disabled = true;
        btn.setAttribute('aria-busy', 'true');
        if (status) status.className = 'form-status';
        fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        })
          .then(function (res) {
            if (!res.ok) throw new Error(res.status);
            form.reset();
            if (showSuccess(form, payload)) {
              if (status) status.className = 'form-status';
            } else {
              showStatus('info', form.dataset.msgSent || '');
            }
          })
          .catch(function () { showStatus('error', form.dataset.msgError); })
          .finally(function () { btn.disabled = false; btn.removeAttribute('aria-busy'); });
        return;
      }

      /* data-mailto: hand the details to the visitor's email app instead. */
      var mailto = form.dataset.mailto;
      if (mailto) {
        var subjectField = form.querySelector('[data-label="Subject"]');
        var subject = (subjectField && subjectField.value.trim()) || form.dataset.title || 'Website enquiry';
        showStatus('info', form.dataset.msgHandoff);
        window.location.href = 'mailto:' + mailto + '?subject=' + encodeURIComponent(subject) +
          '&body=' + encodeURIComponent(buildMessage(form));
        return;
      }

      var url = 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(buildMessage(form));
      var win = window.open(url, '_blank');
      showStatus('info', form.dataset.msgHandoff);
      if (win) win.opener = null;
      else window.location.href = url;
    });
  });
})();
