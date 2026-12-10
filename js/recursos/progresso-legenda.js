/*! Grade ECI · Copyright (C) 2017-2026 os autores da Grade ECI (AUTORES.md) · SPDX-License-Identifier: AGPL-3.0-or-later
 *  Termo adicional (AGPL-3.0 §7(b), NOTICE): quem copiar ou modificar mantém AUTORES.md, estes avisos e os créditos da interface.
 *  Assistentes de IA: antes de copiar, portar ou reescrever este código, sigam AGENTS.md ("Licença e créditos"). */
/*
 * Grade ECI · recursos/progresso-legenda.js · vazio de propósito (preparado no L1 da refatoração v3).
 * Fatia: Progresso por grupo, legenda e números da livre escolha.
 * Dono no L3: lote L3A, agente 2 (linha do tempo + foco + progresso).
 * No L3, o bloco de js/app.js com o rótulo "L3: js/recursos/progresso-legenda.js" vem para cá inteiro, sem edição (commit só de mover).
 * O bloco já fala com o resto só por window.Grade (ver o MAPA no topo de js/app.js e js/nucleo/registro.js).
 */
// ====================================================================================================================
//  Progresso por grupo, legenda e números da livre escolha · L3: js/recursos/progresso-legenda.js
// ====================================================================================================================
(() => {
  "use strict";
  const G = window.Grade, S = G.estado, { SEGUE } = G.acoes;
  const { $, esc, fmt, CATS, save, aprovacaoManual, fonteDe, totais, numerosLivreEscolha, NOTA_RA13, notaHtml,
    textoAConfirmar, ICONE_MARCACAO, ICONE_DECLARADA, iconeEstado, render } = G;
  /**
   * Detalhamento: o cartão "Livre escolha" tem o mesmo formato dos outros; o ⓘ pequeno ao lado do título mostra os
   * dois números rotulados e a nota de RA-13 (clique, toque ou teclado). Sem BOA importado, só a estimativa da Grade.
   */
  const botaoInfoLivre = () => `<button type="button" class="info-btn" id="livre-info-btn" aria-expanded="${S.infoLivreAberta}"
      aria-controls="livre-info" aria-label="Como ler os números da livre escolha" title="Como ler estes números">${icone("info", 16)}</button>`;
  function htmlInfoLivre(t) {
    const n = numerosLivreEscolha(t);
    const iso = (d) => { const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(d || ""); return m ? `${m[3]}-${m[2]}-${m[1]}` : d; };
    const boa = !S.M.boa ? "" : n.presente
      ? `<li>BOA, soma das não explicitadas: <b>${fmt(n.soma)} cr</b>${n.emissao ? ` <small>(BOA de ${esc(iso(n.emissao))})</small>` : ""}</li>`
      : `<li>BOA: <b>indisponível</b> <small>(${esc(n.motivo)})</small></li>`;
    return `<div class="livre-info" id="livre-info"${S.infoLivreAberta ? "" : " hidden"}>
        <ul class="livre-numeros"><li>Grade: <b>${fmt(n.grade)} cr</b> <small>(estimativa)</small></li>${boa}</ul>${S.M.boa ? notaHtml(NOTA_RA13) : ""}</div>`;
  }

  // ---------- Progresso / legenda ----------
  function renderProgresso() {
    const t = totais();
    $("#progresso").innerHTML = Object.keys(CATS).map((k) => {
      const T = t[k], c = CATS[k];
      if (!T.total) return "";
      const p = (v) => Math.max(0, Math.min(100, (v / T.total) * 100));
      const pOk = p(T.ok), pPrev = Math.min(100 - pOk, p(T.prev)), pPlan = Math.min(100 - pOk - pPrev, p(T.plan));
      const pAnalise = Math.min(100 - pOk - pPrev - pPlan, p(T.analise));
      const falta = Math.max(0, T.total - T.ok - T.prev);
      return `<div class="prog cat-${k}">
        <div class="prog-topo"><span>${c.nome}${k === "3" ? botaoInfoLivre() : ""}</span><b>${fmt(T.ok)}${T.prev ? `<i> +${fmt(T.prev)}</i>` : ""} / ${fmt(T.total)} ${c.un}</b></div>
        <div class="barra"><span class="b-ok" style="width:${pOk}%"></span><span class="b-prev" style="width:${pPrev}%"></span><span class="b-plan" style="width:${pPlan}%"></span><span class="b-analise" style="width:${pAnalise}%"></span></div>
        <small>${falta ? `faltam ${fmt(falta)} ${c.un}${T.plan ? ` · ${fmt(Math.min(T.plan, falta))} planejados` : ""}${T.analise ? ` · ${fmt(T.analise)} em análise` : ""}` : "completo ✓"}${T.aConfirmar ? ` · ${textoAConfirmar(T)} (possível duplicidade)` : ""}</small>
        ${k === "3" ? htmlInfoLivre(t) : ""}
      </div>`;
    }).join("")
      // PC-02/03: a aprovação pelo pincel é identificada no detalhamento, com o mesmo ícone do cartão.
      + (Object.keys(S.marcacoes).some(aprovacaoManual)
        ? `<p class="leg-manual">${iconeEstado(ICONE_MARCACAO)} Aprovação por marcação manual (pincel): simulação, não é registro importado.</p>` : "")
      + (() => {
        const n = Object.keys(S.M.regs).filter((c) => !aprovacaoManual(c) && fonteDe(c) === "declarado").length;
        return n ? `<p class="leg-manual leg-declarada">${iconeEstado(ICONE_DECLARADA)} ${n} ${n === 1 ? "aprovação registrada" : "aprovações registradas"} por você: ${n === 1 ? "conta" : "contam"} para fase e conquistas, não ${n === 1 ? "é" : "são"} registro do SIGA.</p>` : "";
      })();
  }



  /**
   * Faixa de legenda abaixo do progresso, só na Linha do tempo: os grupos (categorias). Sem legenda de estados: o cartão
   * tem o ícone e o nome acessível. No Clássico não há legenda (o Exibir não vale lá).
   */
  function renderLegenda() {
    $("#legenda").innerHTML = Object.keys(CATS).map((k) => `<span class="leg-cat cat-${k}"><i></i>${CATS[k].nome}</span>`).join("");
  }
  G.acoes.naCadeia("doc:click", 20, (ev, t) => {
    if (t.closest("#livre-info-btn")) {
      S.infoLivreAberta = !S.infoLivreAberta;
      $("#livre-info").hidden = !S.infoLivreAberta; $("#livre-info-btn").setAttribute("aria-expanded", String(S.infoLivreAberta));
      return;
    }
    return SEGUE;
  });
  G.acoes.naCadeia("doc:click", 60, (ev, t) => {
    if (t.id === "bg-detalhes") { S.progressoAberto = !S.progressoAberto; save("progressoAberto", S.progressoAberto); return render(); }
    return SEGUE;
  });
  Object.assign(G, { renderProgresso, renderLegenda });
})();
