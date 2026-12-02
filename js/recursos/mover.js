/*
 * Grade ECI · recursos/mover.js · menu "Mover para…" do quadro de planejamento (PC-26).
 *
 *   G.abreMenuMover({ code, de, reg, ancora, aoMover })   abre o menu junto do botão; reg e aoMover são opcionais
 *   G.fechaMenuMover()                      fecha, se aberto
 *
 * Destinos: os períodos planejados, "A alocar" (quando a disciplina está num período) e "Novo período…". O período
 * de origem aparece marcado e desabilitado. Atual e cursados nunca são destino. Mover chama G.movePara
 * (js/recursos/periodos.js), que não grava horário. Teclado: setas, Home e End percorrem; Enter ou Espaço escolhem;
 * Esc fecha e devolve o foco a `ancora`; Tab fecha.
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
    if (devolveFoco && ancora && ancora.isConnected) ancora.focus();
  }
  function foraDoMenu(ev) { if (aberto && !aberto.menu.contains(ev.target) && ev.target !== aberto.ancora) fecha(false); }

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

  function teclado(ev) {
    const botoes = [...aberto.menu.querySelectorAll("button:not([disabled])")];
    const i = botoes.indexOf(document.activeElement);
    const vai = (k) => { ev.preventDefault(); botoes[(k + botoes.length) % botoes.length]?.focus(); };
    if (ev.key === "ArrowDown") return vai(i + 1);
    if (ev.key === "ArrowUp") return vai(i - 1);
    if (ev.key === "Home") return vai(0);
    if (ev.key === "End") return vai(botoes.length - 1);
    if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); return fecha(true); }
    if (ev.key === "Tab") return fecha(false);
  }

  function posiciona(menu, ancora) {
    const r = ancora.getBoundingClientRect();
    const larg = menu.offsetWidth, alt = menu.offsetHeight;
    const x = Math.max(8, Math.min(r.left, window.innerWidth - larg - 8));
    const cabeAbaixo = r.bottom + 4 + alt <= window.innerHeight;
    const y = cabeAbaixo ? r.bottom + 4 : Math.max(8, r.top - 4 - alt);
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
    posiciona(menu, ancora);
    aberto = { menu, ancora, code };
    menu.addEventListener("click", (ev) => {
      const b = ev.target.closest("button"); if (!b || b.disabled) return;
      escolhe({ code, de, reg, ancora, aoMover }, b.hasAttribute("data-novo") ? null : b.dataset.destino);
    });
    menu.addEventListener("keydown", teclado);
    document.addEventListener("pointerdown", foraDoMenu, true);
    menu.querySelector("button:not([disabled])")?.focus();
  }

  Object.assign(G, { abreMenuMover, fechaMenuMover: () => fecha(false) });
})();
