/* v188 · fluidez: entrada escalonada de cartões/listas e transição suave de
   tela, com código próprio pequeno (CSS/WAAPI nativos). Inspirado no
   AutoAnimate (formkit/auto-animate, MIT) sem incluir a biblioteca — ver
   docs/ui-fluidez-v188.md. Respeita prefers-reduced-motion, não roda na tela
   de login nem no bloqueio do PC (v182) e nunca deixa conteúdo invisível:
   a animação é só enfeite e termina sozinha. */
(function () {
  'use strict';
  var D = document, W = window;
  var mq = W.matchMedia ? W.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function reduz() { return !!(mq && mq.matches); }
  function bloqueado() {
    var b = D.body;
    return !b || b.classList.contains('locked') || b.classList.contains('e99-locked') ||
      !!D.querySelector('.e99-lock,.lk-wrap');
  }
  var SEL = '#view > *, #view .panel, #view .card, #view .stat, #view .ini-count, #view li';
  function anima() {
    if (reduz() || bloqueado()) return;
    var els = D.querySelectorAll(SEL);
    var n = 0;
    for (var i = 0; i < els.length && n < 14; i++) {
      var el = els[i];
      if (el.dataset.e188) continue;
      el.dataset.e188 = '1';
      el.style.setProperty('--e188-i', String(n));
      el.classList.add('e188-in');
      n++;
    }
  }
  function limpa() {
    var els = D.querySelectorAll('#view .e188-in');
    for (var i = 0; i < els.length; i++) {
      els[i].classList.remove('e188-in');
      delete els[i].dataset.e188;
    }
  }
  /* transição de tela: ao trocar de página, os blocos entram de novo */
  var ultima = '';
  function vigia() {
    var p = typeof W.page === 'string' ? W.page : '';
    if (p !== ultima) { ultima = p; limpa(); anima(); }
  }
  if (typeof W.render === 'function' && !W.render.__e188) {
    var r0 = W.render;
    var w = function () {
      var r = r0.apply(this, arguments);
      try { vigia(); anima(); } catch (e) {}
      return r;
    };
    w.__e188 = true;
    W.render = w;
  }
  /* segurança: nada fica preso em animação ao voltar do segundo plano */
  D.addEventListener('visibilitychange', function () {
    if (D.hidden) return;
    try {
      (D.getAnimations ? D.getAnimations() : []).forEach(function (a) {
        var t = a.effect && a.effect.target;
        if (t && t.classList && t.classList.contains('e188-in')) {
          try { a.finish(); } catch (e) { try { a.cancel(); } catch (e2) {} }
        }
      });
    } catch (e) {}
  });
  W.e99Efeitos188 = { anima: anima, reduz: reduz };
  try { anima(); } catch (e) {}
})();
