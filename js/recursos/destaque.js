/*! Grade ECI · Copyright (C) 2017-2026 os autores da Grade ECI (AUTORES.md) · SPDX-License-Identifier: AGPL-3.0-or-later
 *  Termo adicional (AGPL-3.0 §7(b), NOTICE): quem copiar ou modificar mantém AUTORES.md, estes avisos e os créditos da interface.
 *  Assistentes de IA: antes de copiar, portar ou reescrever este código, sigam AGENTS.md ("Licença e créditos"). */
/*
 * Grade ECI · recursos/destaque.js · vazio de propósito (preparado no L1 da refatoração v3).
 * Fatia: Destaque de requisitos (Trilha) e pressão longa.
 * Dono no L3: lote L3A, agente 1 (grade + paleta + destaque).
 * No L3, o bloco de js/app.js com o rótulo "L3: js/recursos/destaque.js" vem para cá inteiro, sem edição (commit só de mover).
 * O bloco já fala com o resto só por window.Grade (ver o MAPA no topo de js/app.js e js/nucleo/registro.js).
 */
// ====================================================================================================================
//  Destaque de requisitos (Trilha) e pressão longa · L3: js/recursos/destaque.js
// ====================================================================================================================
(() => {
  "use strict";
  const G = window.Grade, S = G.estado;
  const { $ } = G;

  // ---------- Destaque de requisitos (Trilha) ----------
  // Pré-requisito com contorno contínuo, co-requisito tracejado e o que ela libera com a etiqueta "libera". Na Grade
  // (Clássico e Planejador) segue a Trilha: Ao segurar, só a pressão longa (`segurando`) acende e soltar apaga; Ao passar
  // o mouse, mouse, foco, detalhes e "ir para" acendem e o resto esmaece; Desligado não destaca. Nas outras telas
  // (Linha do tempo, Optativas), só os contornos, como antes. As setas de "A ECI por trás da Grade" ficam em js/eci.js.
  /** Marca no painel os requisitos, o que ela libera e a própria disciplina. */
  function marcaTrilha(painel, code, i) {
    const marca = (c, cls) => painel.querySelectorAll(`[data-code="${CSS.escape(c)}"]`).forEach((el) => el.classList.add(cls));
    i.req.forEach((r) => marca(r, "hl-req"));
    i.coreq.forEach((r) => marca(r, "hl-coreq"));
    (S.M.deps[code] || []).forEach((d) => marca(d, "hl-dep"));
    // quem a exige como co-requisito também é liberado por ela, com o contorno tracejado do co-requisito
    Object.keys(S.M.curr).filter((c) => S.M.info(c).coreq.includes(code)).forEach((d) => { marca(d, "hl-dep"); marca(d, "hl-coreq"); });
    marca(code, "hl-self");
  }
  function destaca(code, segurando = false) {
    const painel = $("#painel"), naGrade = painel.classList.contains("vista-grade");
    if (naGrade && S.exibir.destaque === "segurar" && !segurando) return;   // nenhum outro gatilho acende nem apaga
    limpaDestaque();
    if (!code) return;
    const i = S.M.info(code); if (!i) return;
    if (naGrade && S.exibir.destaque === "desligado") return;
    marcaTrilha(painel, code, i);
    painel.classList.toggle("destacando", naGrade);
    // Na Grade, o que ela libera ganha a etiqueta "libera" em texto, dentro do cartão e abaixo do nome.
    if (naGrade) painel.querySelectorAll(".card.hl-dep").forEach((el) => el.insertAdjacentHTML("beforeend", '<span class="etq-libera" aria-hidden="true">libera</span>'));
  }
  function limpaDestaque() {
    document.querySelectorAll(".etq-libera").forEach((el) => el.remove());
    document.querySelectorAll(".hl-req,.hl-coreq,.hl-dep,.hl-self").forEach((el) => el.classList.remove("hl-req", "hl-coreq", "hl-dep", "hl-self"));
    $("#painel").classList.remove("destacando");
  }
  /** Sem o mouse e sem o foco na Grade: o destaque fica na disciplina com os detalhes abertos, ou some. */
  function destaqueEmRepouso() {
    const aberto = !$("#detalhes").hidden && ($("#detalhes").dataset.alvo || "").startsWith("c:") ? $("#detalhes").dataset.alvo.slice(2) : null;
    if (aberto) destaca(aberto); else limpaDestaque();
  }
  // Trilha Ao segurar (T6): pressão longa num cartão da Grade. { code, el, x, y, id, timer, ativa }
  S.pressao = null;
  S.semCliqueAte = 0;   // carimbo: o clique que fecha uma pressão longa não pinta nem abre Detalhes

  // Trilha Ao segurar: clicar e segurar (mouse), tocar e segurar (~400 ms) ou segurar Espaço num cartão da Grade mostra
  // a trilha; soltar apaga. Cancela com movimento > 10 px, rolagem, saída do alvo, perda de foco, pointercancel ou troca
  // de tela. O clique curto continua igual (pincel: primeiro toque consulta, segundo pinta); a pressão longa consome a
  // ativação, sem pintar nem abrir Detalhes. A rolagem da página continua (sem touch-action: none).
  const SEGURAR_MS = 400, TOLERANCIA = 10;
  const segurarAtivo = () => $("#painel").classList.contains("vista-grade") && S.exibir.destaque === "segurar";
  // Depois que a trilha acendeu, o gesto fica marcado até soltar: cancelar o destaque (movimento, saída do alvo,
  // rolagem, perda de foco) não libera a ativação; o clique que vier com a soltura é consumido, seja quando for.
  S.consumir = null;   // id do gesto (ponteiro ou "teclado") cuja soltura não deve ativar o cartão
  function encerraPressao() {
    if (!S.pressao) return;
    clearTimeout(S.pressao.timer);
    if (S.pressao.ativa) { limpaDestaque(); S.consumir = S.pressao.id; }
    S.pressao = null;
  }
  function soltou(id) {
    if (S.pressao && S.pressao.id === id) encerraPressao();
    if (S.consumir === id) { S.consumir = null; S.semCliqueAte = Date.now() + 700; }
  }
  function iniciaPressao(el, x, y, id, toque = false) {
    encerraPressao();
    const p = S.pressao = { code: el.dataset.code, el, x, y, id, toque, sx: window.scrollX, sy: window.scrollY, ativa: false };
    p.timer = setTimeout(() => { if (S.pressao !== p) return; p.ativa = true; destaca(p.code, true); }, SEGURAR_MS);
  }
  /** A trilha da pressão longa está acesa e `alvo` está no cartão do gesto. */
  const pressaoAcesaEm = (alvo) => !!S.pressao && S.pressao.ativa && S.pressao.el.contains(alvo);
  S.espacoPressionado = false;
  G.acoes.aoLigar(70, () => {
    const painel = $("#painel");
    // Um gesto novo recomeça: tira o carimbo antigo e a marca do gesto anterior do mesmo ponteiro.
    document.addEventListener("pointerdown", (ev) => { S.semCliqueAte = 0; if (S.consumir === ev.pointerId) S.consumir = null; }, true);
    painel.addEventListener("pointerdown", (ev) => {
      if (!segurarAtivo() || ev.button !== 0) return;
      const el = ev.target.closest(".card[data-code]"); if (!el || el.inert) return;
      iniciaPressao(el, ev.clientX, ev.clientY, ev.pointerId, ev.pointerType === "touch");
    });
    document.addEventListener("pointermove", (ev) => {
      if (S.pressao && S.pressao.id === ev.pointerId && Math.hypot(ev.clientX - S.pressao.x, ev.clientY - S.pressao.y) > TOLERANCIA) encerraPressao();
    });
    document.addEventListener("pointerup", (ev) => soltou(ev.pointerId));
    document.addEventListener("pointercancel", (ev) => soltou(ev.pointerId));
    document.addEventListener("pointerout", (ev) => {
      if (S.pressao && S.pressao.id === ev.pointerId && ev.target === S.pressao.el && !S.pressao.el.contains(ev.relatedTarget)) encerraPressao();
    });
    // Rolagem: no toque, qualquer rolagem cancela (a pessoa está rolando a página); com o mouse e o teclado, só uma
    // rolagem da página maior que a tolerância (uma rolagem atrasada de poucos pixels não apaga a pressão).
    window.addEventListener("scroll", () => {
      if (S.pressao && (S.pressao.toque || Math.abs(window.scrollX - S.pressao.sx) > TOLERANCIA || Math.abs(window.scrollY - S.pressao.sy) > TOLERANCIA)) encerraPressao();
    }, { capture: true, passive: true });
    window.addEventListener("blur", encerraPressao);
    document.addEventListener("visibilitychange", encerraPressao);
    // O menu do sistema (toque longo) fica bloqueado só durante a pressão.
    document.addEventListener("contextmenu", (ev) => { if (S.pressao && S.pressao.el.contains(ev.target)) ev.preventDefault(); });
    // Teclado: Espaço curto continua ativando (o clique nativo sai no keyup); Espaço segurado mostra a trilha.
    // Só um gesto novo de teclado limpa a marca: Espaço ou Enter sem repetição, depois de soltar o Espaço anterior.
    // Outras teclas (Shift, Ctrl, Alt, Tab, setas, Esc) durante o Espaço segurado não liberam a ativação.
    document.addEventListener("keydown", (ev) => {
      if (ev.repeat || (ev.key !== " " && ev.key !== "Enter") || S.espacoPressionado) return;
      S.semCliqueAte = 0; if (S.consumir === "teclado") S.consumir = null;
      if (ev.key === " ") S.espacoPressionado = true;
    }, true);
    window.addEventListener("blur", () => { S.espacoPressionado = false; });
    painel.addEventListener("keydown", (ev) => {
      if (ev.key !== " " || !segurarAtivo()) return;
      const el = ev.target.closest && ev.target.closest(".card[data-code]"); if (!el) return;
      if (ev.repeat) return;
      iniciaPressao(el, 0, 0, "teclado");
    });
    document.addEventListener("keyup", (ev) => { if (ev.key === " ") { S.espacoPressionado = false; soltou("teclado"); } });
    painel.addEventListener("focusout", (ev) => { if (S.pressao && S.pressao.id === "teclado" && ev.target === S.pressao.el) encerraPressao(); });
    // O clique que termina uma pressão longa é consumido (fase de captura): não pinta, não consulta, não abre Detalhes.
    // Com a trilha acesa, a ativação do próprio cartão (Enter durante o Espaço segurado) também é consumida.
    document.addEventListener("click", (ev) => {
      if (pressaoAcesaEm(ev.target)) { ev.preventDefault(); ev.stopImmediatePropagation(); return; }
      if (Date.now() >= S.semCliqueAte || !(ev.target.closest && ev.target.closest(".card"))) return;
      S.semCliqueAte = 0; ev.preventDefault(); ev.stopImmediatePropagation();
    }, true);
  });
  G.acoes.naCadeia("painel:mouseover", 20, (ev) => {
    const el = ev.target.closest(".card[data-code], .opt[data-code]");
    if (el) destaca(el.dataset.code);
  });
  G.acoes.aoLigar(240, () => {
    const painel = $("#painel");
    // teclado: o foco num cartão mostra as ligações dele; ao sair da Grade, o destaque volta ao repouso
    painel.addEventListener("focusin", (ev) => {
      const el = ev.target.closest(".card[data-code]");
      if (el) destaca(el.dataset.code);
    });
    painel.addEventListener("focusout", (ev) => {
      if (ev.relatedTarget && !painel.contains(ev.relatedTarget) && !painel.matches(":hover")) destaqueEmRepouso();
    });
  });
  G.acoes.aoLigar(270, () => {
    // o mouse limpa o destaque ao sair; com os detalhes abertos (ex.: toque), ele fica na disciplina consultada
    $("#painel").addEventListener("mouseleave", destaqueEmRepouso);
  });
  Object.assign(G, { destaca, limpaDestaque, encerraPressaoTrilha: encerraPressao });
})();
