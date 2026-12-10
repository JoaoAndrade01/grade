/*! Grade ECI · Copyright (C) 2017-2026 os autores da Grade ECI (AUTORES.md) · SPDX-License-Identifier: AGPL-3.0-or-later
 *  Termo adicional (AGPL-3.0 §7(b), NOTICE): quem copiar ou modificar mantém AUTORES.md, estes avisos e os créditos da interface.
 *  Assistentes de IA: antes de copiar, portar ou reescrever este código, sigam AGENTS.md ("Licença e créditos"). */
/*
 * Grade ECI · recursos/configuracoes.js · vazio de propósito (preparado no L1 da refatoração v3).
 * Fatia: Configurações.
 * Dono no L3: lote L3B, agente 4 (marcações + configurações + atalhos + referências + diálogos).
 * No L3, o bloco de js/app.js com o rótulo "L3: js/recursos/configuracoes.js" vem para cá inteiro, sem edição (commit só de mover).
 * O bloco já fala com o resto só por window.Grade (ver o MAPA no topo de js/app.js e js/nucleo/registro.js).
 */
// ====================================================================================================================
//  Configurações · L3: js/recursos/configuracoes.js
// ====================================================================================================================
(() => {
  "use strict";
  const G = window.Grade, S = G.estado, { SEGUE } = G.acoes;
  const { $, save, perfilLocalAntigo, TRILHAS, montaModelo, render } = G;
  function renderConfig() {
    const ap = window.TEMA ? window.TEMA.aparencia() : "icone-texto";
    const te = window.TEMA ? window.TEMA.escolha() || "sistema" : "sistema";
    const radio = (nome, v, rot, marcado) => `<label class="opcao"><input type="radio" name="${nome}" value="${v}"${marcado ? " checked" : ""}> ${rot}</label>`;
    $("#config-corpo").innerHTML = `
      <div class="dlg-cabeca"><h1 id="dlg-config-titulo" class="dlg-titulo" tabindex="-1">${icone("configuracoes", 20)} Configurações</h1>
        <button type="button" class="dlg-x fecha-config" aria-label="Fechar Configurações" title="Fechar (Esc)">${icone("fechar")}</button></div>
      <p class="dlg-texto">As escolhas valem na hora e ficam salvas neste navegador. Fixe um item para ele aparecer também na barra do topo; ele continua aqui.</p>
      <section class="cfg-sec" aria-labelledby="cfg-h-perfil"><h2 id="cfg-h-perfil">Perfil e dados</h2>
        ${G.linhaAtalho("perfil")}${G.linhaAtalho("importar")}${G.linhaAtalho("privacidade")}
        ${S.perfilImportado ? `<div class="cfg-linha cfg-perfil-salvo"><span class="dica">${G.textoPerfilSalvo()}, guardado neste navegador.</span>
          <button type="button" class="btn btn-sm" id="baixar-importado">${icone("baixar", 16)} Baixar perfil.js</button>
          <button type="button" class="btn btn-sm btn-perigo-ghost" id="descartar-importado">${S.perfilArquivo ? "Voltar ao perfil/perfil.js" : "Descartar perfil salvo"}</button></div>` : ""}
        <div class="cfg-linha">${G.botaoRegistrar("btn btn-sm cfg-abrir", "cfg-registrar")}
          <span class="dica">Grava as marcações aprovadas do pincel como aprovações registradas por você.</span></div>
        ${G.htmlListaDeclaradas()}
        <div class="cfg-linha"><button type="button" class="btn btn-sm btn-perigo-ghost" id="btn-limpar">${icone("limpar", 16)} Limpar dados salvos</button>
          <span class="dica">Apaga marcações, planos e o perfil salvo neste navegador.</span></div>
      </section>
      <section class="cfg-sec" aria-labelledby="cfg-h-ap"><h2 id="cfg-h-ap">Aparência</h2>
        <fieldset class="opcoes"><legend>Aparência</legend>
          ${radio("aparencia", "icone-texto", "Ícone + texto", ap === "icone-texto")}${radio("aparencia", "icone", "Só ícones", ap === "icone")}${radio("aparencia", "minimalista", "Minimalista", ap === "minimalista")}
          <p class="dica">Vale para a barra do topo, o seletor de modo, as abas e os controles. Só ícones mantém o nome ao passar o mouse e no leitor de tela.</p>
        </fieldset>
        <fieldset class="opcoes"><legend>Tom das mensagens do Foco</legend>
          ${radio("tom", "zoeira", "Zoeira", S.tom === "zoeira")}${radio("tom", "discreto", "Discreto", S.tom === "discreto")}
        </fieldset>
        <fieldset class="opcoes"><legend>Conquistas</legend>
          ${radio("conquistas", "foco", "Mostrar a aba só no Foco", !S.conquistasFora)}${radio("conquistas", "sempre", "Mostrar a aba também fora do Foco", S.conquistasFora)}
          <p class="dica">A aba fica no Planejador, depois de Cronograma.</p>
        </fieldset>
        <fieldset class="opcoes"><legend>Tema</legend>
          ${radio("tema", "sistema", "Igual ao sistema", te === "sistema")}${radio("tema", "claro", "Claro", te === "claro")}${radio("tema", "escuro", "Escuro", te === "escuro")}
          ${G.linhaAtalho("tema", "Botão sol/lua na barra")}
        </fieldset>
        <fieldset class="opcoes"><legend>Modo</legend>
          ${radio("modo", "classico", "Clássico: só a grade e a paleta", S.modoClassico)}${radio("modo", "completo", "Planejador: com as abas", !S.modoClassico)}
          <label class="opcao"><input type="checkbox" id="cfg-seletor"${S.ocultarSeletor ? "" : " checked"}> Mostrar o seletor de modo no topo</label>
        </fieldset>
      </section>
      <section class="cfg-sec" aria-labelledby="cfg-h-grade"><h2 id="cfg-h-grade">Grade</h2>
        <fieldset class="opcoes"><legend>Exibir nos cartões</legend>
          ${G.EXIBIR.map(([k, n]) =>
            `<label class="opcao"><input type="checkbox" data-exibir="${k}"${S.exibir[k] ? " checked" : ""}> ${n}</label>`).join("")}
        </fieldset>
        <fieldset class="opcoes"><legend>Trilha dos requisitos</legend>
          ${radio("destaque", "desligado", "Desligado", S.exibir.destaque === "desligado")}${radio("destaque", "segurar", "Ao segurar: clique e segure (ou toque e segure) numa disciplina; soltar apaga", S.exibir.destaque === "segurar")}${radio("destaque", "foco", "Ao passar o mouse: ao passar o mouse ou focar, os requisitos e o que ela libera acendem", S.exibir.destaque === "foco")}
          <p class="dica">Vale na Grade, no Clássico e no Planejador.</p>
        </fieldset>
        <label class="opcao"><input type="checkbox" id="cfg-cadeado"${S.cadeado ? " checked" : ""}> Proteger as disciplinas cursadas (cadeado da paleta)</label>
        ${G.linhaAtalho("tags")}
      </section>
      <section class="cfg-sec" aria-labelledby="cfg-h-ref"><h2 id="cfg-h-ref">Referências</h2>
        ${G.linhaAtalho("referencias")}
      </section>
      ${htmlSobre()}
      <div class="dlg-acoes"><button type="button" class="btn btn-escuro fecha-config">Fechar</button></div>`;
  }
  /** Seção "Sobre" de Configurações (texto aprovado pela manutenção em 2026-11-26; D-09). */
  function htmlSobre() {
    const link = (url, txt) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${txt} ${icone("externo", 13)}<span class="sr"> (abre em outra aba)</span></a>`;
    return `<section class="cfg-sec cfg-sobre" id="cfg-sobre" aria-labelledby="cfg-h-sobre"><h2 id="cfg-h-sobre">Sobre</h2>
        <p>A Grade ECI é feita por alunos de Engenharia de Computação e Informação da UFRJ, para alunos do curso. Sugestões e correções são bem-vindas pelas issues.</p>
        <p><b>Seus dados ficam neste navegador.</b> Os PDFs do SIGA e o perfil são lidos no seu dispositivo. Nada é enviado a um servidor. O arquivo que você exporta é uma cópia sua; guarde-o em local privado.</p>
        <p><b>Dois modos.</b></p>
        <ul>
          <li><b>Clássico:</b> a grade do curso numa tela, para pintar o que você já fez.</li>
          <li><b>Planejador:</b> linha do tempo, optativas, cronograma, pedidos de equivalência e extensão.</li>
        </ul>
        <p><b>A Grade orienta, não confirma.</b> Ela não é um serviço da UFRJ nem da coordenação. Créditos, requisitos e prazos são estimativas. A confirmação fica com o SIGA, o BOA e a coordenação do curso.</p>
        <p><b>Limites conhecidos.</b></p>
        <ul>
          <li>Os horários de referência são mantidos por alunos e mudam a cada semestre. Confira no SIGA.</li>
          <li>Para quem reingressou, a data que vale para o prazo de 5 anos ainda está em consulta.</li>
          <li>O limite de 25% de créditos por equivalência e os prazos de pedido não são avisados.</li>
          <li>Marcações feitas com o pincel são simulações suas, não registros.</li>
        </ul>
        <p><b>Links.</b></p>
        <ul>
          <li>Código e documentação: ${link("https://github.com/JoaoAndrade01/grade", "repositório no GitHub")}</li>
          <li>Achou um erro? ${link("https://github.com/JoaoAndrade01/grade/issues/new/choose", "Crie uma nova issue")}. Use só dados fictícios: a issue é pública.</li>
        </ul>
      </section>`;
  }
  /** Redesenha Configurações aberta (após uma mudança) e devolve o foco ao mesmo controle. */
  /** Seletor que reencontra o controle depois de redesenhar (null se não houver como). */
  function seletorDoControle(a) {
    if (a.id) return "#" + a.id;
    if (a.dataset.fixar) return `[data-fixar="${a.dataset.fixar}"]`;
    if (a.dataset.abrirAtalho) return `[data-abrir-atalho="${a.dataset.abrirAtalho}"]`;
    if (a.dataset.exibir) return `[data-exibir="${a.dataset.exibir}"]`;
    if (a.dataset.declSel) return `[data-decl-sel="${a.dataset.declSel}"]`;
    if (a.name) return `input[name="${a.name}"][value="${a.value}"]`;
    return null;
  }
  function atualizaConfig() {
    const d = $("#dlg-config"); if (!d.open) return;
    const a = document.activeElement;
    let sel = null;
    if (a && d.contains(a)) sel = seletorDoControle(a);
    renderConfig();
    const el = sel && d.querySelector(sel); if (el) el.focus();
  }
  function defineModo(classico) {
    S.consultado = null;
    S.modoClassico = classico; save("modoClassico", S.modoClassico);
    if (!S.modoClassico) S.pincel = null;   // no Planejador o clique volta a abrir detalhes
    S.seletorECI = false;
    G.fechaDetalhes(); render();
  }
  function limpaDados() {
    const temImportado = !S.perfilArquivo && perfilLocalAntigo();
    const nd = G.declaradasNoNavegador();
    if (!confirm("Apagar tudo o que foi salvo neste navegador (marcações manuais, edições de planejamento" + (temImportado ? ", perfil importado" : "")
      + (nd ? `, ${G.textoDeclaradas(nd)}` : "") + ")?" + (nd ? " Use Exportar perfil.js antes, se quiser guardar uma cópia." : ""))) return;
    S.marcacoes = {}; S.creditosManuais = {}; S.plano = { periodos: {}, novos: [] }; S.proposta = null; S.cronoSlot = null;
    ["manual", "marcacoes", "creditos", "plano", "perfilImportado", "perfilId", "selosAvisados", "avisoImportadoVisto"].forEach((k) => save(k, null));
    S.avisosPerfil.delete("perfil importado");
    if (S.perfilImportado) { S.perfilImportado = null; S.perfil = S.perfilArquivo || perfilLocalAntigo(); }
    if (temImportado) { save("perfil", null); S.perfil = null; }
    montaModelo(); render(); atualizaConfig();
  }

  // ---------- Configurações (aparência e tema) ----------
  S.abriuConfig = null;   // botão que abriu Configurações: recebe o foco de volta ao fechar
  /**
   * Sem outro destino (foco no documento ou preso no diálogo fechado), o foco volta ao botão que abriu Configurações;
   * um atalho acionado dentro da janela já levou o foco ao próprio destino e não é desfeito.
   */
  function devolveFocoConfig() {
    const d = $("#dlg-config"), a = document.activeElement, semDestino = !a || a === document.body || d.contains(a);
    if (!d.open && semDestino && S.abriuConfig && S.abriuConfig.isConnected && S.abriuConfig !== document.body) S.abriuConfig.focus();
  }
  /** Fecha Configurações (X, Fechar, Esc e clique fora) e devolve o foco na hora. */
  function fechaConfig() {
    const d = $("#dlg-config");
    if (d.open) d.close();
    devolveFocoConfig();
  }
  function abreConfiguracoes(botao) {
    const d = $("#dlg-config");
    // No WebKit o clique não foca o botão: guarda quem abriu pelo próprio evento, não pelo foco.
    S.abriuConfig = botao || document.activeElement;
    renderConfig();
    d.showModal();
    d.querySelector(".cfg-abrir").focus();
  }
  G.acoes.naCadeia("doc:click", 10, (ev, t) => {
    if (t.classList.contains("fecha-config")) return fechaConfig();
    return SEGUE;
  });
  G.acoes.naCadeia("doc:click", 100, (ev, t) => {
    if (t.id === "btn-config") return abreConfiguracoes(t);
    return SEGUE;
  });
  G.acoes.naCadeia("doc:click", 140, (ev, t) => {
    if (t.id === "btn-limpar") return limpaDados();
    return SEGUE;
  });
  /** Seleção de declaradas, modo e opções da janela: tratam a mudança sozinhas (devolvem true). */
  function mudaSelecaoOuModo(t) {
    if (t.dataset.declSel) { if (t.checked) S.selDecl.add(t.dataset.declSel); else S.selDecl.delete(t.dataset.declSel); atualizaConfig(); return true; }
    if (t.name === "modo-topo") { defineModo(t.value === "classico"); return true; }
    if (t.name === "modo") { defineModo(t.value === "classico"); atualizaConfig(); return true; }
    if (t.id === "cfg-seletor") { S.ocultarSeletor = !t.checked; save("ocultarSeletor", S.ocultarSeletor); G.renderAtalhos(); atualizaConfig(); return true; }
    if (t.id === "cfg-cadeado") { S.cadeado = t.checked; save("cadeado", S.cadeado); render(); atualizaConfig(); return true; }
    return false;
  }
  function mudaExibicao(t) {
    if (t.dataset.exibir) { S.exibir[t.dataset.exibir] = t.checked; save("exibir", S.exibir); render(); atualizaConfig(); }
    // Trilha: a chave segmentada da Grade (rádios, como o seletor de modo) e os rádios de Configurações
    if ((t.name === "destaque" || t.name === "trilha") && TRILHAS.includes(t.value)) { S.exibir.destaque = t.value; save("exibir", S.exibir); G.limpaDestaque(); render(); atualizaConfig(); }
  }
  function mudaAparencia(t) {
    if (t.name === "aparencia" && window.TEMA) { window.TEMA.defineAparencia(t.value); S.ferrAberto = false; render(); atualizaConfig(); }
    if (t.name === "tema" && window.TEMA) window.TEMA.define(t.value === "sistema" ? null : t.value);
  }
  function mudaTomEConquistas(t) {
    if (t.name === "tom") { S.tom = t.value; save("tom", S.tom); render(); atualizaConfig(); }
    if (t.name === "conquistas") { S.conquistasFora = t.value === "sempre"; save("conquistasFora", S.conquistasFora || null); render(); atualizaConfig(); }
  }
  G.acoes.aoLigar(320, () => {
    document.addEventListener("change", (ev) => {
      const t = ev.target;
      if (mudaSelecaoOuModo(t)) return;
      mudaExibicao(t);
      mudaAparencia(t);
      mudaTomEConquistas(t);
    });
  });

  G.acoes.aoLigar(550, () => {
    // Configurações é redesenhada a cada abertura; ao fechar, sai do DOM (sem controles duplicados escondidos).
    $("#dlg-config").addEventListener("close", () => {
      if ($("#dlg-config").open) return;   // o evento chega depois: se a pessoa já reabriu, não apaga o conteúdo novo
      $("#config-corpo").innerHTML = "";
      devolveFocoConfig();                 // reserva: fechamentos que não passaram por fechaConfig
    });
    // Esc: fecha pelo mesmo caminho (o foco volta na hora, sem esperar o evento close, que no WebKit chega depois).
    $("#dlg-config").addEventListener("cancel", (ev) => { ev.preventDefault(); fechaConfig(); });
    G.fechaAoClicarFora($("#dlg-config"), fechaConfig);
  });
  Object.assign(G, { atualizaConfig, fechaConfig });
})();
