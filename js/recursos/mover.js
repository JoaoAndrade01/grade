/*
 * Grade ECI · recursos/mover.js · menu "Mover para…" do quadro de planejamento (PC-26).
 *
 *   G.abreMenuMover({ code, de, ancora })   abre o menu junto de `ancora` (o botão que o chamou)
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
  function focaMovido(code, ancora) {
    const alvo = document.querySelector(`.quadro-item[data-mover="${CSS.escape(code)}"] .card`)
      || [...document.querySelectorAll(`[data-mover="${CSS.escape(code)}"]`)].map((el) => el.querySelector("button")).find(Boolean);
    const painel = document.querySelector("#painel");
    if (!alvo && painel && !painel.hasAttribute("tabindex")) painel.setAttribute("tabindex", "-1");   // último recurso focável
    (alvo || (ancora && ancora.isConnected ? ancora : null) || painel)?.focus();
  }

  function escolhe(code, de, destino, ancora) {
    fecha(false);
    if (destino === null) {
      G.abreDialogoPeriodo(G.regras.planejamento.sugestaoNovoPeriodo(G.estado.M.periodos), (nome) => {
        G.movePara(code, de, nome); focaMovido(code, ancora);
      });
      return;
    }
    if (G.movePara(code, de, destino)) focaMovido(code, ancora);
  }

  function teclado(ev, code, de) {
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

  function abreMenuMover({ code, de = "", ancora }) {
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
      escolhe(code, de, b.hasAttribute("data-novo") ? null : b.dataset.destino, ancora);
    });
    menu.addEventListener("keydown", (ev) => teclado(ev, code, de));
    document.addEventListener("pointerdown", foraDoMenu, true);
    menu.querySelector("button:not([disabled])")?.focus();
  }

  Object.assign(G, { abreMenuMover, fechaMenuMover: () => fecha(false) });
})();
