/*! Grade ECI · Copyright (C) 2017-2026 os autores da Grade ECI (AUTORES.md) · SPDX-License-Identifier: AGPL-3.0-or-later
 *  Termo adicional (AGPL-3.0 §7(b), NOTICE): quem copiar ou modificar mantém AUTORES.md, estes avisos e os créditos da interface.
 *  Assistentes de IA: antes de copiar, portar ou reescrever este código, sigam AGENTS.md ("Licença e créditos"). */
/*
 * Página de funcionalidades: controle dos clipes. Carregado no <head>, sem defer (a CSP não permite script inline).
 *
 *   Movimento normal   os clipes tocam sozinhos, em loop e sem som, só enquanto estão na tela
 *                      (IntersectionObserver). O botão "Pausar" para o clipe; "Reproduzir" volta.
 *   Movimento reduzido nada toca sozinho: cada clipe mostra o quadro parado (poster) e o botão "Reproduzir".
 *
 * Sem JavaScript, os clipes tocam pelo atributo autoplay e os botões ficam escondidos.
 */
(function () {
  "use strict";
  var midia = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  var reduzido = function () { return !!(midia && midia.matches); };
  var clipes = [];   // { video, botao, quer, visivel }

  function deVideo(v) {
    for (var i = 0; i < clipes.length; i++) if (clipes[i].video === v) return clipes[i];
    return null;
  }
  /** Para o clipe e volta ao quadro parado (poster), sem tocar sozinho de novo. */
  function paraNoPoster(v) {
    v.autoplay = false; v.removeAttribute("autoplay"); v.pause();
    if (v.currentTime > 0 || v.played.length) v.load();   // load() volta ao poster
  }
  function tenta(v) {
    var p = v.play();
    if (p && p.catch) p.catch(function () { /* o navegador recusou; o botão continua disponível */ });
  }

  // Rede de segurança: com movimento reduzido, um clipe só toca se a pessoa pediu.
  document.addEventListener("play", function (e) {
    var v = e.target;
    if (!v || v.tagName !== "VIDEO" || !reduzido()) return;
    var c = deVideo(v);
    if (!c || !c.quer) paraNoPoster(v);
  }, true);

  function atualiza(c) {
    var tocando = !c.video.paused || (c.quer && !c.visivel);
    c.botao.querySelector(".rotulo").textContent = tocando ? "Pausar" : "Reproduzir";
  }
  function aplica(c) {
    if (c.quer && c.visivel) tenta(c.video); else c.video.pause();
    atualiza(c);
  }

  function inicia() {
    var figuras = document.querySelectorAll(".clipe");
    for (var i = 0; i < figuras.length; i++) {
      var v = figuras[i].querySelector("video"), b = figuras[i].querySelector(".clipe-botao");
      if (!v || !b) continue;
      var c = { video: v, botao: b, quer: !reduzido(), visivel: true };
      clipes.push(c);
      if (!c.quer) paraNoPoster(v);
      b.hidden = false;
      b.addEventListener("click", (function (c) {
        return function () {
          c.quer = c.video.paused;
          if (c.quer) tenta(c.video); else c.video.pause();
          atualiza(c);
        };
      })(c));
      v.addEventListener("play", (function (c) { return function () { atualiza(c); }; })(c));
      v.addEventListener("pause", (function (c) { return function () { atualiza(c); }; })(c));
      atualiza(c);
    }

    // Fora da tela, o clipe pausa; de volta, toca se a pessoa não pausou.
    if ("IntersectionObserver" in window) {
      var obs = new IntersectionObserver(function (entradas) {
        entradas.forEach(function (e) {
          var c = deVideo(e.target); if (!c) return;
          c.visivel = e.isIntersecting;
          aplica(c);
        });
      }, { threshold: 0.25 });
      clipes.forEach(function (c) { c.visivel = false; obs.observe(c.video); });
    }

    // A preferência de movimento mudou com a página aberta.
    if (midia) {
      var muda = function () {
        clipes.forEach(function (c) {
          c.quer = !reduzido();
          if (!c.quer) paraNoPoster(c.video);
          aplica(c);
        });
      };
      if (midia.addEventListener) midia.addEventListener("change", muda);
      else if (midia.addListener) midia.addListener(muda);
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", inicia);
  else inicia();
})();
