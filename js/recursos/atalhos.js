/*! Grade ECI · Copyright (C) 2017-2026 os autores da Grade ECI (AUTORES.md) · SPDX-License-Identifier: AGPL-3.0-or-later
 *  Termo adicional (AGPL-3.0 §7(b), NOTICE): quem copiar ou modificar mantém AUTORES.md, estes avisos e os créditos da interface.
 *  Assistentes de IA: antes de copiar, portar ou reescrever este código, sigam AGENTS.md ("Licença e créditos"). */
/*
 * Grade ECI · recursos/atalhos.js · vazio de propósito (preparado no L1 da refatoração v3).
 * Fatia: Barra de atalhos e tema.
 * Dono no L3: lote L3B, agente 4 (marcações + configurações + atalhos + referências + diálogos).
 * No L3, o bloco de js/app.js com o rótulo "L3: js/recursos/atalhos.js" vem para cá inteiro, sem edição (commit só de mover).
 * O bloco já fala com o resto só por window.Grade (ver o MAPA no topo de js/app.js e js/nucleo/registro.js).
 */

// ====================================================================================================================
//  Barra de atalhos e tema · L3: js/recursos/atalhos.js
// ====================================================================================================================
(() => {
  "use strict";
  const G = window.Grade, S = G.estado, { SEGUE } = G.acoes;
  const { $, esc, anuncia, save, ATALHOS } = G;

  // ---------- Barra de atalhos e Configurações ----------
  const temaAtual = () => (window.TEMA ? window.TEMA.atual() : "claro");
  function infoAtalho(id) {
    const escuro = temaAtual() === "escuro";
    return {
      perfil: { btn: "btn-perfil", ic: S.perfil ? "perfil" : "perfil-novo", rot: S.perfil ? "Editar perfil" : "Criar perfil", nome: "Perfil" },
      importar: { btn: "btn-importar", ic: "importar", rot: "Importar do SIGA", nome: "Importar do SIGA" },
      tema: { btn: "btn-tema", ic: escuro ? "sol" : "lua", rot: escuro ? "Modo claro" : "Modo escuro", aria: escuro ? "Ativar modo claro" : "Ativar modo escuro", nome: "Tema" },
      privacidade: { btn: "btn-privacidade", ic: "privacidade", rot: "Privacidade", nome: "Privacidade" },
      referencias: { btn: "btn-referencias", ic: "referencias", rot: "Referências", nome: "Referências" },
      tags: { btn: "btn-tags", ic: "tags", rot: "Tags", nome: "Tags" },
    }[id];
  }
  const ACAO_ATALHO = {
    perfil: () => G.abreDialogoPerfil(), importar: () => G.abreImportador(), tema: () => window.TEMA && window.TEMA.alterna(),
    privacidade: () => G.abrePrivacidade(), referencias: () => G.abreReferencias(), tags: () => G.abreEditorTags(),
  };
  function renderAtalhos() {
    G.renderBotaoFoco();
    // Clássico (só pintar): no topo, só o seletor de modo e o tema. Os dois aparecem mesmo com o seletor oculto ou o
    // atalho do tema desfixado em Configurações, e essas preferências continuam salvas para o Planejador.
    $("#seletor-modo").hidden = S.ocultarSeletor && !S.modoClassico;
    $("#btn-config").hidden = S.modoClassico;
    $("#btn-foco").hidden = S.modoClassico;
    const vis = S.modoClassico ? ["tema"] : ATALHOS.filter((id) => S.atalhos.includes(id) || (!S.perfil && (id === "perfil" || id === "importar")));
    const box = $("#atalhos");
    const chave = `${S.modoClassico ? "classico" : "planejador"}|${vis.join(",")}|${!!S.perfil}|${temaAtual()}`;
    if (box.dataset.chave === chave) return;
    const foco = document.activeElement && box.contains(document.activeElement) ? document.activeElement.id : null;
    box.dataset.chave = chave;
    box.innerHTML = vis.map((id) => {
      const a = infoAtalho(id), primario = !S.modoClassico && !S.perfil && !S.atalhos.includes(id);
      return `<button type="button" id="${a.btn}" class="btn btn-icone btn-atalho${primario ? " btn-primario-topo" : ""}" title="${esc(a.aria || a.rot)}"${a.aria ? ` aria-label="${esc(a.aria)}"` : ""}>${icone(a.ic)}<span class="rot">${esc(a.rot)}</span></button>`;
    }).join("");
    if (foco && document.getElementById(foco)) document.getElementById(foco).focus();
  }
  function linhaAtalho(id, rotulo) {
    const a = infoAtalho(id), fix = S.atalhos.includes(id);
    return `<div class="cfg-linha">
      ${rotulo ? `<span class="cfg-rot">${rotulo}</span>` : `<button type="button" class="btn btn-sm cfg-abrir" data-abrir-atalho="${id}">${icone(a.ic, 16)} ${esc(a.rot)}</button>`}
      <button type="button" class="btn btn-sm cfg-fixar" data-fixar="${id}" aria-pressed="${fix}" title="${fix ? "Fixado na barra: clique para desafixar" : "Mostrar também na barra do topo"}">${icone("fixar", 15)}<span>${fix ? "Fixado" : "Fixar"}</span><span class="sr"> ${esc(a.nome)} na barra</span></button>
    </div>`;
  }
  G.acoes.naCadeia("doc:click", 110, (ev, t) => {
    if (t.id === "btn-tema") return window.TEMA && window.TEMA.alterna();
    return SEGUE;
  });
  G.acoes.naCadeia("doc:click", 160, (ev, t) => {
    if (t.dataset.fixar) {
      const id = t.dataset.fixar;
      S.atalhos = S.atalhos.includes(id) ? S.atalhos.filter((x) => x !== id) : ATALHOS.filter((x) => x === id || S.atalhos.includes(x));
      save("atalhos", S.atalhos); renderAtalhos(); G.atualizaConfig();
      return anuncia(S.atalhos.includes(id) ? `${infoAtalho(id).nome} fixado na barra.` : `${infoAtalho(id).nome} saiu da barra; continua em Configurações.`);
    }
    if (t.dataset.abrirAtalho) {
      $("#dlg-config").close();
      if (t.dataset.abrirAtalho !== "importar") return ACAO_ATALHO[t.dataset.abrirAtalho]();
      return G.abrePainel({ target: $("#btn-config"), detail: ev.detail }, G.abreImportador);   // mesma entrada de foco do atalho; retorno em Configurações
    }
    return SEGUE;
  });
  G.acoes.aoLigar(620, () => {
    // Tema: o atalho sol/lua mostra a ação disponível; Configurações acompanha a escolha.
    if (window.TEMA) window.TEMA.aoMudar(() => { renderAtalhos(); G.atualizaConfig(); });
  });
  Object.assign(G, { renderAtalhos, linhaAtalho });
})();
