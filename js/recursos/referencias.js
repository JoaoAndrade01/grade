/*! Grade ECI · Copyright (C) 2017-2026 os autores da Grade ECI (AUTORES.md) · SPDX-License-Identifier: AGPL-3.0-or-later
 *  Termo adicional (AGPL-3.0 §7(b), NOTICE): quem copiar ou modificar mantém AUTORES.md, estes avisos e os créditos da interface.
 *  Assistentes de IA: antes de copiar, portar ou reescrever este código, sigam AGENTS.md ("Licença e créditos"). */
/*
 * Grade ECI · recursos/referencias.js · vazio de propósito (preparado no L1 da refatoração v3).
 * Fatia: Referências.
 * Dono no L3: lote L3B, agente 4 (marcações + configurações + atalhos + referências + diálogos).
 * No L3, o bloco de js/app.js com o rótulo "L3: js/recursos/referencias.js" vem para cá inteiro, sem edição (commit só de mover).
 * O bloco já fala com o resto só por window.Grade (ver o MAPA no topo de js/app.js e js/nucleo/registro.js).
 */

// ====================================================================================================================
//  Referências · L3: js/recursos/referencias.js
// ====================================================================================================================
(() => {
  "use strict";
  const G = window.Grade, S = G.estado, { SEGUE } = G.acoes;
  const { $, esc } = G;

  // ---------- Referências (os links só abrem por clique; nada externo é carregado aqui) ----------
  const LINKS = [
    { url: "https://intranet.ufrj.br/", nome: "Intranet UFRJ (acesso ao SIGA)", txt: "Histórico, BOA e inscrição em disciplinas." },
    { url: "https://www.siga.ufrj.br/sira/repositorio-curriculo/distribuicoes/A46B41C8-92A4-F79C-7383-BE627D84214E.html",
      nome: "Currículo oficial da ECI", txt: "Repositório público de currículos do SIGA (2012/1 em diante)." },
    { url: "https://app.notion.com/p/Grades-de-ECI-66aa2e8ffa928304a7f68120847127af", nome: "Notion · Grades de ECI",
      txt: "Horários e guia dos alunos, de Karine e Yuri." },
    { url: "https://app.notion.com/p/Grades-de-ECI-1-3a7a2e8ffa92804b84ecf2075be0c307", nome: "Notion · Grades de ECI (2)",
      txt: "Continuação da página de Karine e Yuri." },
    { url: "https://github.com/JoaoAndrade01/grade", nome: "Repositório deste site", txt: "Código, documentação e registro de mudanças." },
    { url: "https://github.com/gremio-eci/grade", nome: "Projeto original do Grêmio de ECI", txt: "A grade interativa que deu origem a este fork." },
    { url: "https://github.com/JoaoAndrade01/grade/blob/master/AUTORES.md", nome: "Créditos e autores",
      txt: "Quem fez a Grade desde 2017 e de onde vêm os dados. Licença AGPL-3.0." },
  ];
  function abreReferencias() {
    const box = $("#detalhes");
    const ref = (S.M.ref && S.M.ref.fonte) || "Notion — Grades de ECI (Editável)";
    box.innerHTML = `<header><span class="cat-pill">${icone("referencias", 14)} Referências</span><button type="button" class="fechar" aria-label="Fechar">${icone("fechar")}</button></header>
      <h3>De onde vêm os dados</h3>
      <ul class="lista refs">
        <li><span><b>Horários de referência e guia dos alunos</b><br><small>${esc(ref)}${S.M.ref && S.M.ref.consultado ? `, consultado em ${esc(S.M.ref.consultado)}` : ""}.
          Página de Karine e Yuri, com comentários de alunos de ECI; os horários mudam a cada semestre. Confira sempre no SIGA.</small></span></li>
        <li><span><b>Currículo e catálogo de optativas</b><br><small>Copiados do currículo oficial no SIGA para js/database.js e js/optativas.js.</small></span></li>
      </ul>
      <h4>Links</h4>
      <ul class="lista refs">${LINKS.map((l) => `<li><a href="${l.url}" target="_blank" rel="noopener noreferrer">${esc(l.nome)} ${icone("externo", 13)}<span class="sr"> (abre em outra aba)</span></a><small>${esc(l.txt)}</small></li>`).join("")}</ul>
      <p><button type="button" id="btn-pessoas-ref" class="link-botao">As pessoas por trás da Grade</button></p>
      <p class="dica">Os links abrem em outra aba só quando você clica. Abrir esta lista não carrega nada de fora deste site.</p>`;
    G.mostraPainel();
    box.dataset.alvo = "referencias";
  }
  G.acoes.naCadeia("doc:click", 120, (ev, t) => {
    if (t.id === "btn-referencias") return G.abrePainel(ev, abreReferencias);
    return SEGUE;
  });
  Object.assign(G, { abreReferencias });
})();
