/* ТИМ-ЭКСПО: форма заявки. Один файл на все страницы сайта.
   Проверяет обязательные поля, форматирует телефон и отправляет заявку.
   После отправки показывает всплывающее окно «Спасибо, заявка отправлена».
   На макете (GitHub) заявка никуда не уходит, но окно показываем, чтобы его было видно. */
(function () {
  var ENDPOINT = ''; // адрес обработчика заявок на рабочем сайте, например '/send.php'
  var YM_ID = null;  // номер счётчика Яндекс Метрики; при отправке заявки срабатывает цель 'lead'

  function digits(v) { return (v || '').replace(/\D/g, ''); }

  // +7 (XXX) XXX-XX-XX; 8 в начале превращаем в 7
  function formatPhone(v) {
    var d = digits(v);
    if (!d) return '';
    if (d[0] === '8') d = '7' + d.slice(1);
    if (d[0] !== '7') d = '7' + d;
    d = d.slice(0, 11);
    var out = '+7';
    if (d.length > 1) out += ' (' + d.slice(1, 4);
    if (d.length >= 4) out += ')';
    if (d.length > 4) out += ' ' + d.slice(4, 7);
    if (d.length > 7) out += '-' + d.slice(7, 9);
    if (d.length > 9) out += '-' + d.slice(9, 11);
    return out;
  }

  function setError(field, text) {
    var holder = field.type === 'checkbox' ? field.closest('label') : field;
    var box = holder.parentNode.querySelector('[data-error-for="' + field.name + '"]');
    if (!box) {
      box = document.createElement('div');
      box.setAttribute('data-error-for', field.name);
      box.setAttribute('role', 'alert');
      box.style.cssText = 'font-size:13px;line-height:1.4;font-weight:400;color:#9E1622';
      holder.insertAdjacentElement('afterend', box);
    }
    box.textContent = text || '';
    box.hidden = !text;
    if (field.type !== 'checkbox') field.style.borderColor = text ? '#9E1622' : '#8A949B';
    field.setAttribute('aria-invalid', text ? 'true' : 'false');
  }

  function check(form) {
    var ok = true, first = null;
    var name = form.elements.name, phone = form.elements.phone, consent = form.elements.consent;
    function fail(f, t) { setError(f, t); ok = false; first = first || f; }
    if (name) { if (!name.value.trim()) fail(name, 'Напишите, как к вам обращаться'); else setError(name, ''); }
    if (phone) { if (digits(phone.value).length < 11) fail(phone, 'Укажите телефон полностью, 10 цифр после +7'); else setError(phone, ''); }
    if (consent) { if (!consent.checked) fail(consent, 'Без согласия на обработку данных мы не можем принять заявку'); else setError(consent, ''); }
    if (first) first.focus();
    return ok;
  }

  var CHECK = '<svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8 12.2 2.8 2.8 5.4-5.5"/></svg>';
  var CROSS = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

  function goal() {
    try { if (YM_ID && window.ym) window.ym(YM_ID, 'reachGoal', 'lead'); } catch (e) {}
  }

  function thanks(form) {
    var back = document.activeElement;
    var wrap = document.createElement('div');
    wrap.style.cssText = 'position:fixed;inset:0;z-index:1000;background:rgba(29,29,27,.55);display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box';
    wrap.innerHTML =
      '<div role="dialog" aria-modal="true" aria-labelledby="thx-title" style="position:relative;background:#FCFAF6;color:#1D1D1B;border-radius:12px;max-width:520px;width:100%;padding:40px 36px 36px;box-sizing:border-box;font-family:Inter,sans-serif">' +
        '<button type="button" data-close aria-label="Закрыть" style="position:absolute;top:14px;right:14px;width:40px;height:40px;border:0;background:transparent;color:#1D1D1B;cursor:pointer;display:flex;align-items:center;justify-content:center">' + CROSS + '</button>' +
        '<div style="width:80px;height:80px;border-radius:50%;background:#EFECE6;color:#9E1622;display:flex;align-items:center;justify-content:center">' + CHECK + '</div>' +
        '<h2 id="thx-title" class="rf" style="margin:24px 0 0;font-family:\'Roboto Flex\',sans-serif;font-weight:500;font-size:32px;line-height:1.1;letter-spacing:-.02em">Спасибо, заявка отправлена</h2>' +
        '<p style="margin:16px 0 0;font-size:16px;line-height:1.6">Менеджер свяжется с&nbsp;вами по&nbsp;указанному телефону: уточнит детали и&nbsp;расскажет, как посчитаем сделку.</p>' +
        '<p style="margin:12px 0 0;font-size:15px;line-height:1.6;color:#4A5A66">Если вопрос срочный, позвоните <a href="tel:+74951626600" style="color:#1D1D1B;font-weight:600;white-space:nowrap">+7 495 162-66-00</a>.</p>' +
        '<button type="button" data-close style="margin-top:28px;background:#9E1622;color:#FCFAF6;border:0;padding:16px 36px;font:inherit;font-size:16px;font-weight:600;cursor:pointer">Хорошо</button>' +
      '</div>';
    function close() {
      document.removeEventListener('keydown', onKey);
      wrap.remove();
      document.documentElement.style.overflow = '';
      if (back && back.focus) back.focus();
    }
    function onKey(e) {
      if (e.key === 'Escape') close();
      if (e.key === 'Tab') { // держим фокус внутри окна
        var f = wrap.querySelectorAll('button, a[href]');
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }
    wrap.addEventListener('click', function (e) { if (e.target === wrap || e.target.closest('[data-close]')) close(); });
    document.addEventListener('keydown', onKey);
    document.documentElement.style.overflow = 'hidden';
    document.body.appendChild(wrap);
    wrap.querySelector('button[data-close]:last-child').focus();
    form.reset();
    ['name', 'phone', 'consent'].forEach(function (n) { var f = form.elements[n]; if (f) setError(f, ''); });
    goal();
  }

  document.querySelectorAll('form[data-lead-form]').forEach(function (form) {
    var phone = form.elements.phone;
    if (phone) {
      phone.addEventListener('input', function () { phone.value = formatPhone(phone.value); });
    }
    ['name', 'phone', 'consent'].forEach(function (n) {
      var f = form.elements[n];
      if (f) f.addEventListener(n === 'consent' ? 'change' : 'input', function () {
        if (f.getAttribute('aria-invalid') === 'true') check(form);
      });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!check(form)) return;
      if (!ENDPOINT) { thanks(form); return; } // макет: заявка никуда не уходит, показываем окно
      var btn = form.querySelector('[type="submit"]');
      var btnText = btn ? btn.textContent : '';
      if (btn) { btn.disabled = true; btn.textContent = 'Отправляем…'; }
      fetch(ENDPOINT, { method: 'POST', body: new FormData(form) })
        .then(function (r) {
          if (!r.ok) throw new Error(r.status);
          if (btn) { btn.disabled = false; btn.textContent = btnText; }
          thanks(form);
        })
        .catch(function () {
          if (btn) { btn.disabled = false; btn.textContent = 'Попробовать ещё раз'; }
          setError(form.elements.phone, 'Не получилось отправить. Позвоните нам или попробуйте ещё раз');
        });
    });
  });
})();
