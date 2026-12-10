/*! Grade ECI · Copyright (C) 2017-2026 os autores da Grade ECI (AUTORES.md) · SPDX-License-Identifier: AGPL-3.0-or-later
 *  Termo adicional (AGPL-3.0 §7(b), NOTICE): quem copiar ou modificar mantém AUTORES.md, estes avisos e os créditos da interface.
 *  Assistentes de IA: antes de copiar, portar ou reescrever este código, sigam AGENTS.md ("Licença e créditos"). */
/*
 * Grade ECI · recursos/mover.js · menu "Mover para…" do quadro de planejamento (PC-26).
 *
 *   G.abreMenuMover({ code, de, reg, ancora, aoMover })   abre o menu junto do botão; reg e aoMover são opcionais
 *   G.fechaMenuMover({ dentroDe, devolveFoco })   fecha, se aberto; com `dentroDe`, só se a âncora está nele
 *
 * Destinos: os períodos planejados, "A alocar" (quando a disciplina está num período) e "Novo período…". O período
 * de origem aparece marcado e desabilitado. Atual e cursados nunca são destino. Mover chama G.movePara
 * (js/recursos/periodos.js), que não grava horário. Teclado: setas, Home e End percorrem; Enter ou Espaço escolhem;
 * Esc fecha e devolve o foco a `ancora`; Tab e Shift+Tab fecham e seguem a ordem a partir da âncora (na folha dos
 * Detalhes, circulando dentro dela). A âncora leva aria-haspopup e aria-expanded. O menu nunca passa da altura da
 * janela: rola por dentro e se reposiciona quando a janela muda de tamanho.
 */
(() => {
  "use strict";
  const G = window.Grade;
  const { esc } = G;
  let aberto = null;   // { menu, ancora, code }

  function fecha(devolveFoco) {
    if (!aberto) return;
    const { menu, ancora } = aberto;
    aberto = null;
    menu.remove();
    document.removeEventListener("pointerdown", foraDoMenu, true);
    window.removeEventListener("resize", reposiciona);
    if (ancora) ancora.setAttribute("aria-expanded", "false");
    if (devolveFoco && ancora && ancora.isConnected) ancora.focus();
  }
  function foraDoMenu(ev) { if (aberto && !aberto.menu.contains(ev.target) && ev.target !== aberto.ancora) fecha(false); }
  /** Resize: reposiciona e, se o foco está num item, revela-o de novo no scroll interno do menu (N4). */
  function reposiciona() {
    if (!aberto) return;
    posiciona(aberto.menu, aberto.ancora);
    const focado = document.activeElement;
    if (aberto && focado !== aberto.menu && aberto.menu.contains(focado)) focaItem(focado);
  }
  /** Fecha o menu se a âncora está em `dentroDe` (sem `dentroDe`, sempre): a vista ou os Detalhes vão ser redesenhados. */
  function fechaMenuMover({ dentroDe = null, devolveFoco = false } = {}) {
    if (aberto && (!dentroDe || dentroDe.contains(aberto.ancora))) fecha(devolveFoco);
  }

  function itens(de) {
    const lista = G.periodosFuturos().map((p) => ({ destino: p.nome, rotulo: p.nome, atual: p.nome === de }));
    if (de) lista.push({ destino: "", rotulo: "A alocar" });
    lista.push({ destino: null, rotulo: "Novo período…" });
    return lista;
  }

  /** Depois do desenho, devolve o foco ao cartão movido (ou à âncora, se ela ainda existe). */
  function focaMovido(code, para, ancora) {
    const item = `[data-mover="${CSS.escape(code)}"]`;
    const alvo = document.querySelector(`.quadro-item${item}[data-de="${CSS.escape(para)}"] .card`)
      || document.querySelector(`${item}:not(.quadro-item) button`);
    const painel = document.querySelector("#painel");
    if (!alvo && painel && !painel.hasAttribute("tabindex")) painel.setAttribute("tabindex", "-1");   // último recurso focável
    (alvo || (ancora && ancora.isConnected ? ancora : null) || painel)?.focus();
  }

  function escolhe({ code, de, reg, ancora, aoMover }, destino) {
    // O diálogo nativo devolve o foco a quem o abriu. Em uma recusa o botão continua no mesmo lugar.
    fecha(true);
    const move = (para) => {
      if (G.movePara(code, de, para, reg)) {
        if (aoMover) aoMover(para); else focaMovido(code, para, ancora);
      }
    };
    if (destino === null) {
      G.abreDialogoPeriodo(G.regras.planejamento.sugestaoNovoPeriodo(G.estado.M.periodos), move);
      return;
    }
    move(destino);
  }

  const FOCAVEIS = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
  /** Vizinho de `ancora` na ordem do Tab. Na folha dos Detalhes a ordem circula dentro dela, como no Tab da folha. */
  function vizinhoDaAncora(ancora, passo) {
    const folha = ancora.closest("#detalhes.folha");
    const lista = [...(folha || document).querySelectorAll(FOCAVEIS)]
      .filter((el) => !el.disabled && el.tabIndex >= 0 && !el.closest("[inert], .menu-mover") && el.getClientRects().length);
    const i = lista.indexOf(ancora);
    if (i < 0) return null;
    return folha ? lista[(i + passo + lista.length) % lista.length] : lista[i + passo] || null;
  }
  /** Tab e Shift+Tab: fecham e levam o foco ao vizinho da âncora (o item focado sai do documento). */
  function saiComTab(ev) {
    const { ancora } = aberto;
    const destino = ancora && ancora.isConnected ? vizinhoDaAncora(ancora, ev.shiftKey ? -1 : 1) : null;
    if (!destino) return fecha(true);
    ev.preventDefault();
    fecha(false);
    destino.focus();
  }

  /** Foca sem rolar a página (o WebKit rolava a janela) e rola só o menu até o item. */
  function focaItem(b) {
    const menu = b.parentElement;
    b.focus({ preventScroll: true });
    if (b.offsetTop < menu.scrollTop) menu.scrollTop = b.offsetTop;
    else if (b.offsetTop + b.offsetHeight > menu.scrollTop + menu.clientHeight) menu.scrollTop = b.offsetTop + b.offsetHeight - menu.clientHeight;
  }

  function teclado(ev) {
    const botoes = [...aberto.menu.querySelectorAll("button:not([disabled])")];
    const i = botoes.indexOf(document.activeElement);
    const vai = (k) => {
      ev.preventDefault();
      const b = botoes[(k + botoes.length) % botoes.length]; if (!b) return;
      focaItem(b);
    };
    if (ev.key === "ArrowDown") return vai(i + 1);
    if (ev.key === "ArrowUp") return vai(i - 1);
    if (ev.key === "Home") return vai(0);
    if (ev.key === "End") return vai(botoes.length - 1);
    if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); return fecha(true); }
    if (ev.key === "Tab") return saiComTab(ev);
  }

  /** Junto da âncora, sem passar das bordas da janela; a altura fica limitada à janela e o menu rola por dentro. */
  function posiciona(menu, ancora) {
    if (!ancora.isConnected) return fecha(false);
    menu.style.maxHeight = `${Math.max(0, window.innerHeight - 16)}px`;   // o espaço real, mesmo numa janela baixa (N4)
    const r = ancora.getBoundingClientRect();
    const larg = menu.offsetWidth, alt = menu.offsetHeight;
    const x = Math.max(8, Math.min(r.left, window.innerWidth - larg - 8));
    const cabeAbaixo = r.bottom + 4 + alt <= window.innerHeight;
    const y = Math.max(8, Math.min(cabeAbaixo ? r.bottom + 4 : r.top - 4 - alt, window.innerHeight - 8 - alt));
    menu.style.left = `${x + window.scrollX}px`;
    menu.style.top = `${y + window.scrollY}px`;
  }

  function abreMenuMover({ code, de = "", reg, ancora, aoMover }) {
    fecha(false);
    const menu = document.createElement("div");
    menu.className = "menu-mover";
    menu.setAttribute("role", "menu");
    menu.setAttribute("aria-label", `Mover ${code} para`);
    menu.innerHTML = itens(de).map((o) => `<button type="button" role="menuitem" class="menu-mover-item"`
      + ` data-destino="${o.destino === null ? "" : esc(o.destino)}"${o.destino === null ? " data-novo" : ""}`
      + `${o.atual ? ` disabled aria-disabled="true"` : ""}>${esc(o.rotulo)}${o.atual ? " · aqui" : ""}</button>`).join("");
    document.body.appendChild(menu);
    aberto = { menu, ancora, code };
    posiciona(menu, ancora);
    ancora.setAttribute("aria-haspopup", "menu");
    ancora.setAttribute("aria-expanded", "true");
    menu.addEventListener("click", (ev) => {
      const b = ev.target.closest("button"); if (!b || b.disabled) return;
      escolhe({ code, de, reg, ancora, aoMover }, b.hasAttribute("data-novo") ? null : b.dataset.destino);
    });
    menu.addEventListener("keydown", teclado);
    document.addEventListener("pointerdown", foraDoMenu, true);
    window.addEventListener("resize", reposiciona);
    const primeiro = menu.querySelector("button:not([disabled])");
    if (primeiro) focaItem(primeiro);
  }

  Object.assign(G, { abreMenuMover, fechaMenuMover });
})();
