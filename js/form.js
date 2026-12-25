/* ТИМ-ЭКСПО: форма заявки. Один файл на все страницы сайта.
   Проверяет обязательные поля, форматирует телефон и отправляет заявку.
   На макете (GitHub) заявка никуда не уходит: вместо отправки показываем сообщение. */
(function () {
  var ENDPOINT = ''; // адрес обработчика заявок на рабочем сайте, например '/send.php'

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

  function done(form, text) {
    var msg = document.createElement('div');
    msg.setAttribute('role', 'status');
    msg.style.cssText = 'font-size:16px;line-height:1.55;color:#1D1D1B';
    msg.innerHTML = text;
    form.innerHTML = '';
    form.appendChild(msg);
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
      if (!ENDPOINT) {
        done(form, '<b>Всё заполнено верно.</b><br>Это макет сайта, поэтому заявка никуда не отправилась. На рабочем сайте здесь она уйдёт менеджеру.');
        return;
      }
      var btn = form.querySelector('[type="submit"]');
      if (btn) { btn.disabled = true; btn.textContent = 'Отправляем…'; }
      fetch(ENDPOINT, { method: 'POST', body: new FormData(form) })
        .then(function (r) { if (!r.ok) throw new Error(r.status); location.href = form.getAttribute('data-thanks') || '/thank-you/'; })
        .catch(function () {
          if (btn) { btn.disabled = false; btn.textContent = 'Попробовать ещё раз'; }
          setError(form.elements.phone, 'Не получилось отправить. Позвоните нам или попробуйте ещё раз');
        });
    });
  });
})();
