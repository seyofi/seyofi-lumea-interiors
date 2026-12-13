/* Seyofi launch kit: reveal on scroll, phone menu, message dialog, toast. No libraries. */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduced) root.classList.add('js');

  /* reveal: each element appears once, a little after the one before it in its group.
     Kit.scan() picks up elements a page adds later (a product grid, for example). */
  var io = (!reduced && 'IntersectionObserver' in window) ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: .12, rootMargin: '0px 0px -6% 0px' }) : null;
  function scan() {
    document.querySelectorAll('[data-reveal]:not([data-seen])').forEach(function (el) {
      el.setAttribute('data-seen', '');
      if (!io) { el.classList.add('in'); return; }
      var group = el.parentElement.querySelectorAll(':scope > [data-reveal]');
      var i = Array.prototype.indexOf.call(group, el);
      if (i > 0) el.style.setProperty('--d', Math.min(i, 5) * .09 + 's');
      io.observe(el);
    });
  }
  scan();

  /* phone menu */
  var menu = document.querySelector('.menu'), nav = document.querySelector('.nav');
  if (menu && nav) {
    menu.addEventListener('click', function () {
      var on = menu.getAttribute('aria-expanded') !== 'true';
      menu.setAttribute('aria-expanded', String(on)); nav.classList.toggle('open', on);
    });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) { menu.setAttribute('aria-expanded', 'false'); nav.classList.remove('open'); } });
  }

  /* toast */
  var toastEl = document.createElement('div');
  toastEl.className = 'toast'; toastEl.setAttribute('role', 'status'); toastEl.setAttribute('aria-live', 'polite');
  document.body.appendChild(toastEl);
  var timer;
  function toast(text) { toastEl.textContent = text; toastEl.classList.add('on'); clearTimeout(timer); timer = setTimeout(function () { toastEl.classList.remove('on'); }, 2400); }

  /* message dialog: shows what would be sent, sends nothing */
  var dlg = document.createElement('dialog');
  dlg.className = 'note';
  dlg.innerHTML = '<h2></h2><pre></pre><p></p><button class="btn small" type="button">حسنًا</button>';
  document.body.appendChild(dlg);
  dlg.querySelector('button').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  function show(title, text, hint) {
    dlg.querySelector('h2').textContent = title;
    dlg.querySelector('pre').textContent = text;
    dlg.querySelector('p').textContent = hint || 'هذا نموذج تصوري: لا يُرسل شيئًا ولا يحفظ أي بيان. في موقعك الحقيقي تصل هذه الرسالة إلى واتساب نشاطك.';
    if (typeof dlg.showModal === 'function') dlg.showModal(); else alert(title + '\n\n' + text);
  }

  window.Kit = { toast: toast, show: show, reduced: reduced, scan: scan };
})();
