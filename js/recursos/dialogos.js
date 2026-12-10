/*! Grade ECI · Copyright (C) 2017-2026 os autores da Grade ECI (AUTORES.md) · SPDX-License-Identifier: AGPL-3.0-or-later
 *  Termo adicional (AGPL-3.0 §7(b), NOTICE): quem copiar ou modificar mantém AUTORES.md, estes avisos e os créditos da interface.
 *  Assistentes de IA: antes de copiar, portar ou reescrever este código, sigam AGENTS.md ("Licença e créditos"). */
/*
 * Grade ECI · recursos/dialogos.js · vazio de propósito (preparado no L1 da refatoração v3).
 * Fatia: Diálogo de confirmação e clique fora.
 * Dono no L3: lote L3B, agente 4 (marcações + configurações + atalhos + referências + diálogos).
 * No L3, o bloco de js/app.js com o rótulo "L3: js/recursos/dialogos.js" vem para cá inteiro, sem edição (commit só de mover).
 * O bloco já fala com o resto só por window.Grade (ver o MAPA no topo de js/app.js e js/nucleo/registro.js).
 */
// ====================================================================================================================
//  Diálogo de confirmação e clique fora · L3: js/recursos/dialogos.js
// ====================================================================================================================
(() => {
  "use strict";
  const G = window.Grade;
  const { $ } = G;

  // ---------- Diálogo de confirmação (substitui o confirm() nas ações destrutivas novas) ----------
  function confirma({ titulo, texto, ok = "Confirmar" }) {
    const d = $("#dlg-confirma");
    if (typeof d.showModal !== "function") return Promise.resolve(window.confirm(`${titulo}\n\n${texto}`));
    $("#dlg-confirma-titulo").textContent = titulo;
    $("#dlg-confirma-texto").textContent = texto;
    $("#dlg-confirma-ok").textContent = ok;
    d.returnValue = "";
    return new Promise((fim) => {
      d.addEventListener("close", () => { const sim = d.returnValue === "ok"; d.returnValue = ""; fim(sim); }, { once: true });
      d.showModal();
    });
  }
  /** Fecha o diálogo modal com clique (ou toque) no fundo, fora da janela; começar o gesto dentro não conta. */
  function fechaAoClicarFora(d, fecha = () => d.close()) {
    const fora = (ev) => { const r = d.getBoundingClientRect(); return ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom; };
    let comecouFora = false;
    d.addEventListener("pointerdown", (ev) => { comecouFora = ev.target === d && fora(ev); });
    d.addEventListener("click", (ev) => { if (comecouFora && ev.target === d && fora(ev)) fecha(); comecouFora = false; });
  }
  G.acoes.aoLigar(580, () => {
    ["#dlg-periodo", "#dlg-confirma"].forEach((s) => fechaAoClicarFora($(s)));
  });
  Object.assign(G, { confirma, fechaAoClicarFora });
})();
