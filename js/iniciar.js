/*! Grade ECI · Copyright (C) 2017-2026 os autores da Grade ECI (AUTORES.md) · SPDX-License-Identifier: AGPL-3.0-or-later
 *  Termo adicional (AGPL-3.0 §7(b), NOTICE): quem copiar ou modificar mantém AUTORES.md, estes avisos e os créditos da interface.
 *  Assistentes de IA: antes de copiar, portar ou reescrever este código, sigam AGENTS.md ("Licença e créditos"). */
// ====================================================================================================================
//  Início: lê o estado, liga os eventos, desenha e expõe window.GradeInterativa · js/iniciar.js
// ====================================================================================================================
(async () => {
  "use strict";
  const G = window.Grade, S = G.estado;
  const { $, iniciaEstado, montaModelo, fonteDe, avisos, avisoOferta, totais, render, painelRef, calculaMotivacao,
    carregaPdfJs, linhasPDF, perfilExportado } = G;
  await iniciaEstado();

  // Ganchos para testes e para quem quiser depurar no console do navegador.
  window.GradeInterativa = { carregaPdfJs, linhasPDF, perfilExportado: () => perfilExportado(), totais: () => totais(), fonte: (c) => fonteDe(c),
    motivacao: () => JSON.parse(JSON.stringify(calculaMotivacao())),
    declaradas: () => JSON.parse(JSON.stringify({ ativas: S.M.declaradas.ativas, confirmadas: S.M.declaradas.confirmadas, conflitos: S.M.declaradas.conflitos, notas: S.M.declaradas.notas })),
    avisoOferta: (c, p) => avisoOferta(c, p), avisos: (c, nome) => { const p = S.M.periodos.find((x) => x.nome === nome); return p ? avisos(c, p.semestre) : null; } };

  // Rodapé: data da conferência do currículo com o SIGA (campo `consultado` de js/database.js).
  const conferido = (window.curriculoSIGA || {})[1];
  if (conferido && conferido.consultado) $("#curriculo-conferido").textContent = `Currículo conferido no SIGA em ${conferido.consultado}`;
  // A paleta também é fixa: a rolagem por foco reserva o espaço dela (scroll-padding) e o painel de detalhes fica acima dela.
  const paletaEl = $("#paleta");
  // Nem todo navegador respeita scroll-padding na rolagem por foco (o Firefox não): confere e corrige o que ficou sob a paleta.
  document.addEventListener("focusin", (ev) => {
    const el = ev.target;
    if (!(el instanceof HTMLElement) || el.closest(".paleta, #detalhes, dialog")) return;
    // Só o foco de teclado: rolar a página no foco por clique (o WebKit foca o contêiner) faz o clique se perder.
    if (el === painelRef || !el.matches(":focus-visible")) return;
    requestAnimationFrame(() => {
      if (!el.isConnected || document.activeElement !== el) return;
      const alvo = el.matches(".seletor-modo input, .seletor-trilha input") ? el.closest("label") : el;
      const r = alvo.getBoundingClientRect();
      const topo = 0;
      const base = paletaEl && !paletaEl.hidden && paletaEl.offsetHeight ? paletaEl.getBoundingClientRect().top - 8 : innerHeight;
      if (r.height > base - topo) return;
      if (r.top < topo) window.scrollBy({ top: r.top - topo, behavior: "instant" });
      else if (r.bottom > base) window.scrollBy({ top: r.bottom - base, behavior: "instant" });
    });
  });
  if (paletaEl && "ResizeObserver" in window) new ResizeObserver(() => document.documentElement.style.setProperty("--paleta-h", (paletaEl.hidden ? 0 : paletaEl.offsetHeight) + "px")).observe(paletaEl);

  montaModelo();
  G.acoes.liga();
  render();
})();
