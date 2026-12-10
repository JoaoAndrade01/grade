/*! Grade ECI · Copyright (C) 2017-2026 os autores da Grade ECI (AUTORES.md) · SPDX-License-Identifier: AGPL-3.0-or-later
 *  Termo adicional (AGPL-3.0 §7(b), NOTICE): quem copiar ou modificar mantém AUTORES.md, estes avisos e os créditos da interface.
 *  Assistentes de IA: antes de copiar, portar ou reescrever este código, sigam AGENTS.md ("Licença e créditos"). */
/*
 * Grade ECI · recursos/importar.js · vazio de propósito (preparado no L1 da refatoração v3).
 * Fatia: Importar do SIGA (PDFs) e carregar perfil pronto.
 * Dono no L3: lote L3B, agente 3 (importar + perfil + privacidade).
 * No L3, o bloco de js/app.js com o rótulo "L3: js/recursos/importar.js" vem para cá inteiro, sem edição (commit só de mover).
 * O bloco já fala com o resto só por window.Grade (ver o MAPA no topo de js/app.js e js/nucleo/registro.js).
 */
// ====================================================================================================================
//  Importar do SIGA (PDFs) e carregar perfil pronto · L3: js/recursos/importar.js
// ====================================================================================================================
(() => {
  "use strict";
  const G = window.Grade, S = G.estado, { SEGUE } = G.acoes;
  const { $, esc, clone, focaTitulo, anuncia, versionado, carregaScript, baixa, mensagemCampo, semestreValido, semIdx,
    montaRegistros, load, save, objeto, erroPerfil, normalizaTags, getDecl, montaModelo, NOTA_RA19, notaHtml, render } = G;

  // ---------- Importar do SIGA (PDFs) ----------
  // Usa js/siga.js (mesmas regras de ferramentas/gerar_perfil.py) sobre o texto extraído pelo pdf.js.
  // Tudo roda no navegador: os PDFs não saem do computador.
  S.resultadoImportacao = null;
  S.previaObsoleta = false;
  const PREVIA_OBSOLETA = "Os dados da Grade mudaram. Escolha os PDFs e gere uma nova prévia.";
  const MSG_PDF_ILEGIVEL = "não consegui ler um dos PDFs. Confira se são o Histórico e o BOA em PDF baixados do SIGA, sem senha nem edição, e escolha os arquivos e tente de novo.";

  function invalidaPrevia() {
    if (!S.resultadoImportacao) return;
    S.resultadoImportacao = null;
    S.previaObsoleta = true;
    if ($("#detalhes").dataset.alvo === "importar") {
      $("#detalhes .resumo-import")?.remove();
      $("#siga-status").textContent = PREVIA_OBSOLETA;
    }
  }
  S.carregamentoPdf = null;
  function carregaPdfJs() {
    S.carregamentoPdf ??= iniciaLeitorPdf().catch((e) => { S.carregamentoPdf = null; throw e; });
    return S.carregamentoPdf;
  }

  async function iniciaLeitorPdf() {
    if (!window.SIGA) await carregaScript("js/siga.js");
    if (window.pdfjsLib) return;
    // O worker é carregado como script comum para funcionar também abrindo o index.html direto (file://).
    await carregaScript("js/vendor/pdf.worker.min.js");
    await carregaScript("js/vendor/pdf.min.js");
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = versionado("js/vendor/pdf.worker.min.js");
  }
  async function linhasPDF(arquivo) {
    return window.SIGA.extrairLinhasPDF(window.pdfjsLib, await arquivo.arrayBuffer());
  }

  /** Descrição de um histórico na prévia, sem nome de arquivo: só datas e contagem. */
  function descricaoHistorico(h, i) {
    const r = window.SIGA.resumoHistorico(h);
    return `Histórico ${i + 1}: ${r.semestre ? `último semestre ${r.semestre}` : "sem semestre real"}${r.bloco ? ` · bloco de transferidos ${r.bloco}` : ""} · ${r.registros} registro${r.registros === 1 ? "" : "s"}`;
  }
  function htmlPapelHistorico(r) {
    if (!r.entrada || r.entrada.historicos.length < 2) return "";
    const p = r.papel;
    const msg = p.estado === "duvida"
      ? `<p class="alerta" id="siga-papel-msg">Não consegui decidir qual é o histórico do curso atual: as datas empatam ou não permitem decidir. Escolha uma opção para continuar: Usar este perfil e Baixar perfil.js ficam desativados até lá.</p>`
      : `<p class="dica" id="siga-papel-msg">${p.estado === "escolhido" ? "Escolha sua. Vale para Usar este perfil e para Baixar perfil.js." : "Reconhecido pela data mais recente. Se não for este, escolha o outro."}</p>`;
    return `<fieldset class="papel-historico" aria-describedby="siga-papel-msg">
      <legend>Qual é o histórico do curso atual?</legend>
      ${r.entrada.historicos.map((h, i) => `<label class="check"><input type="radio" name="siga-papel" value="${i}"${p.indice === i ? " checked" : ""}> ${esc(descricaoHistorico(h, i))}</label>`).join("")}
      ${msg}
    </fieldset>`;
  }
  /** Planos guardados à parte, período atual do BOA e último semestre real do Histórico. */
  function periodosDaPrevia(r, e) {
    // O importador descarta os planejados até o semestre inferido. Guardamos esses planos para devolvê-los
    // depois da escolha do período atual (ou pedir uma decisão explícita se ainda colidirem).
    r.planosFora = clone(e.anterior.periodos.filter((p) => p.planejado
      && !r.perfil.periodos.some((q) => q.planejado && q.nome === p.nome)));
    r.atual = e.boa ? r.perfil.periodos.find((p) => p.atual) || null : null;
    r.ultimoReal = r.perfil.periodos.filter((p) => !p.atual && !p.planejado && semestreValido(p.nome)).map((p) => p.nome).pop() || null;
  }
  /** O período atual já salvo tem semestre, posterior ao último do Histórico e sem conflito. */
  const anteriorDatado = (r, ant) => semestreValido(ant?.nome) && (!r.ultimoReal || ant.nome > r.ultimoReal) && !conflitoPeriodo(r.perfil, ant.nome);
  /** O período atual salvo não tem data e veio do mesmo BOA. */
  const mesmoBoaSemData = (e, ant) => ant?.nome === "atual" && e.boa?.emissao && e.boa.emissao === e.anterior.fonte?.boaEmissao;
  // RA-19: só há "deduzido" quando o semestre sugerido é um semestre real. Um período já marcado como deduzido
  // continua deduzido ao reimportar, enquanto a pessoa mantiver o mesmo semestre.
  function deduzidoDa(r, ant, datado, sugerido) {
    if (!r.atual || !semestreValido(sugerido)) return null;
    return datado ? (ant.deduzido ? ant.nome : null) : r.atual.nome;
  }
  function sugereAtual(r, e) {
    const ant = e.atualAnterior;
    const datado = anteriorDatado(r, ant);
    const semData = mesmoBoaSemData(e, ant);
    const sugerido = datado ? ant.nome : r.atual?.nome;
    r.deduzido = deduzidoDa(r, ant, datado, sugerido);
    if (!r.atualEditado) r.atualEscolhido = r.atual && !semData && semestreValido(sugerido) ? sugerido : "";
  }
  /**
   * Tudo o que depende de qual histórico é o do curso atual: perfil, papel, período atual sugerido, planos que
   * ficam de fora e a marca de período deduzido. Roda na geração e a cada troca na prévia, para que "Usar este
   * perfil", "Baixar perfil.js" e o aviso de plano descartado reflitam sempre a escolha final.
   */
  function derivaPrevia(r, escolha) {
    const e = r.entrada;
    r.escolha = escolha;
    r.papel = window.SIGA.papelHistoricos(e.historicos, escolha);
    r.perfil = window.SIGA.montarPerfil({ historicos: e.historicos, boa: e.boa, curriculo: e.curriculo, catalogo: e.catalogo,
      anterior: e.base, atualIdx: escolha });
    periodosDaPrevia(r, e);
    sugereAtual(r, e);
  }
  /** Refaz a prévia com a escolha do histórico atual; aplicar e baixar leem o mesmo resultado. */
  function recalculaPapel(r, escolha) {
    derivaPrevia(r, escolha);
  }

  const linhaBoaPrevia = (r) => r.boa ? `<li>BOA de ${esc(r.boa.emissao || "?")}: ${r.boa.naoExplicitadasPresente ? `${r.boa.naoExplicitadas.length} não explicitadas` : "seção de não explicitadas não encontrada"}, ${r.boa.equivalencias.length} equivalência(s) automática(s)</li>`
    : `<li class="alerta">Sem BOA: nenhuma disciplina em curso foi atualizada.${r.perfil.periodos.some((p) => p.atual) ? " O período atual do perfil anterior foi mantido." : ""}</li>`;
  /** Itens da lista do resumo da prévia. */
  function itensResumoPrevia(r) {
    return `<li>${r.perfil.periodos.filter((p) => !p.planejado).length} períodos cursados/atuais${r.perfil.periodos.some((p) => p.planejado) ? ` + ${r.perfil.periodos.filter((p) => p.planejado).length} planejados (mantidos)` : ""}</li>
          <li>${r.perfil.periodos.reduce((a, p) => a + (p.planejado ? 0 : p.disciplinas.filter((d) => d.status !== "reprovado").length), 0)} disciplinas aprovadas ou em curso</li>
          ${r.ignoradas ? `<li class="alerta">${r.ignoradas} linha(s) do Histórico não puderam ser lidas; confira a lista antes de usar o perfil.</li>` : ""}
          ${r.atual ? `<li>Período atual: ${r.atual.disciplinas.length} disciplina(s) cursando no BOA</li>` : ""}
          ${linhaBoaPrevia(r)}
          ${r.semCategoria.length ? `<li class="alerta">Atividades sem créditos fora do currículo e catálogo. Confira se são ACE: ${r.semCategoria.map(esc).join(", ")}.</li>` : ""}
          <li>Documentos reconhecidos: ${r.historicos} Histórico(s)${r.boa ? " e 1 BOA" : ""}</li>
          ${htmlDeclaradasPrevia(r)}`;
  }
  /** Campo do período atual sugerido (só com BOA). */
  function htmlPeriodoSugerido(r) {
    if (!r.atual) return "";
    return `<div class="periodo-sugerido">
          <label class="rotulo" for="siga-atual">Período atual sugerido</label>
          <input id="siga-atual" class="campo campo-sm" value="${esc(r.atualEscolhido)}" placeholder="sem data" maxlength="6"
            inputmode="numeric" autocomplete="off" aria-describedby="siga-atual-dica siga-atual-msg"${r.conflito ? ' aria-invalid="true"' : ""}>
          <p class="dica" id="siga-atual-dica">${r.ultimoReal
            ? `Último semestre do histórico (${esc(r.ultimoReal)}).`
            : "O histórico não tem um semestre para servir de base."} A sugestão considera o período atual já salvo e o Histórico. Corrija se precisar, no formato AAAA/1 ou AAAA/2, ou deixe em branco para manter o período sem data.</p>
          <p class="msg-campo" id="siga-atual-msg" aria-live="polite">${esc(r.conflito || "")}</p>
          <div id="siga-nota-ra19"${r.deduzido && r.atualEscolhido.trim() === r.deduzido ? "" : " hidden"}>${notaHtml(NOTA_RA19)}</div>
        </div>`;
  }
  /** Resumo da prévia gerada (vazio sem prévia). */
  function htmlResumoImportacao(r) {
    if (!r) return "";
    return `<div class="resumo-import">
        <h4>Resumo</h4>
        <ul class="lista">
          ${itensResumoPrevia(r)}
        </ul>
        ${htmlPapelHistorico(r)}
        ${htmlPeriodoSugerido(r)}
        <div id="siga-planos" class="siga-planos" aria-live="polite">${htmlPlanosImportacao(r)}</div>
        <button type="button" class="btn btn-primario" id="siga-usar"${importacaoBloqueada(r) ? " disabled" : ""}>Usar este perfil</button>
        <button type="button" class="btn btn-ghost" id="siga-baixar"${importacaoBloqueada(r) ? " disabled" : ""}>Baixar perfil.js</button>
        <button type="button" class="btn btn-ghost" id="siga-descartar">Descartar prévia</button>
      </div>`;
  }

  function abreImportador() {
    const r = S.resultadoImportacao;
    const box = $("#detalhes");
    box.innerHTML = `<header><span class="cat-pill">Importar</span><button type="button" class="fechar" aria-label="Fechar">${icone("fechar")}</button></header>
      <h3>Importar do SIGA</h3>
      <ol class="passos">
        <li>No SIGA, baixe em PDF o <b>Histórico</b> (e o do curso anterior, se você mudou de curso) e o <b>BOA</b> (Boletim de Orientação Acadêmica).</li>
        <li>Escolha os PDFs abaixo (pode selecionar todos de uma vez).</li>
        <li>Confira o resumo e clique em <b>Usar este perfil</b>. Planos, pedidos, extensão e tags que você já tinha são mantidos.</li>
      </ol>
      <p class="aviso-pdf" id="siga-aviso-pdf">${icone("cadeado", 16)} <span>O BOA e o Histórico são lidos neste navegador. Os PDFs não são enviados ao GitHub.</span></p>
      <input type="file" id="siga-pdfs" accept="application/pdf,.pdf" multiple class="campo" aria-label="Arquivos PDF do Histórico e do BOA" aria-describedby="siga-aviso-pdf">
      <button type="button" class="btn btn-primario" id="siga-gerar">Gerar perfil</button>
      <p class="dica" id="siga-status" role="status">${S.previaObsoleta ? PREVIA_OBSOLETA : "Os PDFs são processados neste navegador. Os cabeçalhos com dados pessoais são descartados."}</p>
      ${htmlResumoImportacao(r)}
      <h4>Ou carregar um perfil pronto</h4>
      <button type="button" class="btn btn-sm" id="escolher-perfil" aria-describedby="escolher-perfil-dica">Escolher perfil.js / .json</button>
      <input type="file" id="importar" accept=".json,.js" hidden aria-label="Arquivo de perfil (.js ou .json)">
      <p class="dica" id="escolher-perfil-dica">Um arquivo válido substitui o perfil salvo; um inválido é recusado e nada muda.</p>`;
    G.mostraPainel();
    box.dataset.alvo = "importar";
  }

  /**
   * Prévia: as aprovações registradas por você contra o perfil importado, com a mesma montagem do modelo. Não bloqueia
   * "Usar este perfil": as confirmadas ficam guardadas fora da conta e as divergências aparecem nos detalhes.
   */
  function htmlDeclaradasPrevia(r) {
    const decl = window.PROGRESSO.normalizaDeclaradas(r.perfil.aprovacoesDeclaradas || []).itens;
    if (!decl.length) return "";
    const d = montaRegistros({ grade: S.M.grade, catalogo: S.M.catalogo, periodos: r.perfil.periodos.map((x) => ({ ...x })),
      pedidos: r.perfil.equivalencias || [], declaradas: decl }).declaradas;
    const confirmadas = Object.keys(d.confirmadas);
    const divergentes = Object.keys(d.conflitos).concat(confirmadas.filter((c) => d.confirmadas[c].diverge));
    const ultimo = semIdx(r.ultimoReal);
    // Declaradas com semestre que o Histórico importado cobre, mas que ele não traz.
    const naoEncontradas = d.ativas.filter((x) => x.semestre && ultimo != null && semIdx(x.semestre) <= ultimo).map((x) => x.code);
    const n = (v, um, varios) => `${v} ${v === 1 ? um : varios}`;
    return `<li class="previa-declaradas">Aprovações registradas por você: ${n(d.ativas.length, "mantida", "mantidas")}, ${n(confirmadas.length, "confirmada", "confirmadas")} pelo SIGA, ${divergentes.length} com divergência${divergentes.length ? ` (${divergentes.map(esc).join(", ")})` : ""}.</li>
      ${naoEncontradas.length ? `<li class="alerta">Registradas por você e não encontradas no Histórico importado: ${naoEncontradas.map(esc).join(", ")}.</li>` : ""}`;
  }

  /** Lê os PDFs escolhidos: as linhas de cada um e se é BOA ou Histórico. */
  async function lePdfs(arquivos) {
    await carregaPdfJs();
    const lidos = [];
    for (const f of arquivos) {
      let linhas;
      // A mensagem do leitor de PDF vem em inglês e não ajuda: troca por orientação, sem nome nem conteúdo do arquivo.
      try { linhas = await linhasPDF(f); }
      catch (e) { throw new Error(MSG_PDF_ILEGIVEL); }
      const tipo = linhas.some((l) => /BOLETIM DE ORIENTA/i.test(l)) ? "BOA" : "Histórico";
      lidos.push({ tipo, linhas });
    }
    return lidos;
  }
  /** Categorias do currículo e do catálogo, no formato que o importador espera. */
  function categoriasDoModelo() {
    const curriculo = {}, catalogo = {};
    S.M.grade.forEach((c) => { if (c.code) curriculo[c.code] = { category: c.category }; });
    S.M.catalogo.forEach((o) => { catalogo[o.code] = { category: o.category || 2 }; });
    return { curriculo, catalogo };
  }
  /** Históricos (os que têm registros), linhas ignoradas e o BOA, a partir dos PDFs lidos. */
  function documentosSiga(lidos) {
    const lidosHistorico = lidos.filter((x) => x.tipo === "Histórico").map((x) => window.SIGA.lerHistorico(x.linhas));
    const ignoradas = lidosHistorico.reduce((n, h) => n + h.ignoradas, 0);
    const historicos = lidosHistorico.filter((h) => h.registros.length);
    const boaL = lidos.find((x) => x.tipo === "BOA");
    const boa = boaL ? window.SIGA.lerBOA(boaL.linhas) : null;
    return { ignoradas, historicos, boa };
  }
  /** Resultado da importação antes da prévia (ver derivaPrevia), com o perfil atual como base. */
  function novoResultado({ ignoradas, historicos, boa }, { curriculo, catalogo }) {
    const anterior = G.perfilExportado();
    const atualAnterior = anterior.periodos.find((p) => p.atual);
    // Com BOA, a mesclagem do período atual depende da escolha feita na prévia.
    const base = boa ? { ...anterior, periodos: anterior.periodos.filter((p) => !p.atual) } : anterior;
    const semCategoria = [...new Set((boa?.cursando || [])
      .filter((c) => c.ncc && !curriculo[c.code] && !catalogo[c.code]).map((c) => c.code))].sort();
    return { boa, semCategoria, ignoradas, historicos: historicos.length,
      entrada: { historicos, boa, curriculo, catalogo, base, anterior, atualAnterior },
      atualAnterior, conflito: null, atualEditado: false, descartarPlanos: false };
  }
  function mostraPrevia() {
    abreImportador();
    // A prévia substitui o conteúdo do painel: o foco vai para o resultado e a região viva estável avisa.
    const resumo = focaTitulo($(".resumo-import h4")); if (resumo) resumo.focus();
    anuncia("Prévia pronta. Confira o resumo e escolha Usar este perfil ou Baixar perfil.js.");
  }
  function liberaGerar(status) {
    if (status.isConnected) {
      const eraFoco = document.activeElement === document.body || document.activeElement === $("#siga-gerar");
      $("#siga-gerar").disabled = false;
      if (eraFoco && !S.resultadoImportacao) $("#siga-gerar").focus();     // desativado durante a leitura, o botão perdeu o foco
    }
  }

  async function geraPerfilDoSiga() {
    const arquivos = [...($("#siga-pdfs").files || [])];
    const status = $("#siga-status");
    if (!arquivos.length) { status.textContent = "Escolha pelo menos um PDF."; return; }
    if ($("#siga-gerar").disabled) return;
    S.resultadoImportacao = null;
    $("#detalhes .resumo-import")?.remove();
    $("#siga-gerar").disabled = true;
    status.textContent = "Lendo PDFs…";
    try {
      const lidos = await lePdfs(arquivos);
      const categorias = categoriasDoModelo();
      const docs = documentosSiga(lidos);
      if (!docs.historicos.length && !docs.boa) throw new Error("não reconheci nenhum Histórico ou BOA do SIGA nesses arquivos");
      if (!status.isConnected || $("#detalhes").hidden) return;
      const resultado = novoResultado(docs, categorias);
      S.previaObsoleta = false;
      S.resultadoImportacao = resultado;
      derivaPrevia(S.resultadoImportacao, null);
      avaliaImportacao(S.resultadoImportacao);
      mostraPrevia();
    } catch (e) {
      status.innerHTML = `${esc("Não deu certo: " + e.message)} ${G.htmlRelato()}`;
    } finally {
      liberaGerar(status);
    }
  }

  /** Conflito de nome do período atual com outro período do mesmo perfil (regra em js/regras/planejamento.js). */
  const conflitoPeriodo = (p, nome) => G.regras.planejamento.conflitoPeriodo(p, nome);
  /** Renomeia o período atual de `p` (perfil já clonado) e acompanha as atividades de extensão daquele período. */
  const renomeiaPeriodoAtual = (p, para) => G.regras.planejamento.renomeiaPeriodoAtual(p, para);
  /** Valida o semestre digitado na prévia do SIGA. Vazio = período atual sem data ("atual"). */
  function validaAtualImportado(r) {
    if (!r.atual) return null;
    const v = (r.atualEscolhido || "").trim();
    if (v && !semestreValido(v)) return "Use o formato AAAA/1 ou AAAA/2, ou deixe em branco.";
    return conflitoPeriodo(r.perfil, v || "atual");
  }
  /** Perfil da prévia com o período atual escolhido, sem os planos guardados à parte. */
  function perfilBaseImportacao(r) {
    const novo = clone(r.perfil);
    if (r.atual) {
      const nome = r.atualEscolhido.trim() || "atual";
      renomeiaPeriodoAtual(novo, nome);
      if (r.atualAnterior?.nome === nome) {
        const anotacoes = new Map(r.atualAnterior.disciplinas.filter(objeto).map((d) => [d.code, d]));
        novo.periodos.find((p) => p.atual).disciplinas.forEach((d) => {
          const anterior = anotacoes.get(d.code);
          if (anterior?.horarios != null) d.horarios = clone(anterior.horarios);
          if (anterior?.status) d.status = anterior.status;
        });
      }
      if (r.deduzido && nome === r.deduzido) novo.periodos.find((p) => p.atual).deduzido = true;   // RA-19: semestre sugerido pelo importador
    }
    return novo;
  }
  /** Planos anteriores que ainda colidem com algum período do perfil importado (com o atual escolhido). */
  function colisoesDePlanos(r) {
    const base = perfilBaseImportacao(r);
    return (r.planosFora || []).map((p) => {
      const q = base.periodos.find((x) => x.nome === p.nome);
      return q ? { nome: p.nome, n: (p.disciplinas || []).length, com: q.atual ? "atual" : q.planejado ? "planejado" : "historico" } : null;
    }).filter(Boolean);
  }
  function avaliaImportacao(r) {
    r.conflito = validaAtualImportado(r);
    r.colisoes = r.conflito ? [] : colisoesDePlanos(r);
    // A confirmação vale só para o conjunto de planos que a pessoa viu: se ele muda, a marcação sai.
    const chave = r.colisoes.map((c) => `${c.nome}:${c.com}`).join("|");
    if (chave !== r.chaveColisoes) { r.descartarPlanos = false; r.chaveColisoes = chave; }
  }
  const importacaoBloqueada = (r) => !!r.conflito || r.papel.estado === "duvida" || (r.colisoes.length > 0 && !r.descartarPlanos);
  function htmlPlanosImportacao(r) {
    const voltam = (r.planosFora || []).filter((p) => !r.colisoes.some((c) => c.nome === p.nome));
    const disc = (n) => `${n} disciplina${n === 1 ? "" : "s"}`;
    const motivo = { atual: "é o período atual escolhido", planejado: "já existe no perfil importado", historico: "já está no histórico importado" };
    return (voltam.length ? `<p class="dica ok-planos">Planos mantidos: ${voltam.map((p) => `<b>${esc(p.nome)}</b> (${disc((p.disciplinas || []).length)})`).join(", ")}.</p>` : "")
      + (r.colisoes.length ? `<div class="colisao-planos">
          <p>${r.colisoes.map((c) => `O plano de <b>${esc(c.nome)}</b> (${disc(c.n)}) ${motivo[c.com]}.`).join(" ")}
          ${r.colisoes.some((c) => c.com === "atual") ? "Escolha outro semestre para o período atual ou confirme a substituição." : "Confirme para continuar."}</p>
          <label class="check"><input type="checkbox" id="siga-descartar-planos"${r.descartarPlanos ? " checked" : ""}>
            Substituir ${r.colisoes.length === 1 ? "esse plano" : "esses planos"} pelos dados do SIGA</label>
        </div>` : "");
  }
  /** Ordem cronológica para devolver um plano ("2026/2" -> 20262; nomes sem data ficam no fim). */
  const chaveSemestre = (n) => { const m = /^(\d{4})(?:\/(\d))?/.exec(n || ""); return m ? +m[1] * 10 + (m[2] != null ? +m[2] : 0) : 0; };
  function perfilDaImportacao(r) {
    const novo = perfilBaseImportacao(r);
    (r.planosFora || []).forEach((p) => {
      if (novo.periodos.some((q) => q.nome === p.nome)) return;     // colisão: só sai com a confirmação explícita
      const k = chaveSemestre(p.nome);
      const i = k ? novo.periodos.findIndex((q) => chaveSemestre(q.nome) > k) : -1;
      novo.periodos.splice(i < 0 ? novo.periodos.length : i, 0, clone(p));
    });
    return novo;
  }

  function usaPerfilImportado(novo, opcoes = {}) {
    const erro = erroPerfil(novo);
    if (erro) throw new Error(`perfil com campos inválidos (${erro}). Confira a estrutura em docs/PERFIL.md`);
    const anterior = { perfilImportado: S.perfilImportado, perfil: S.perfil, plano: S.plano, tags: S.tags, marcacoes: S.marcacoes, vistaAtual: S.vistaAtual, M: S.M };
    S.perfilImportado = S.perfil = novo;
    S.plano = { periodos: {}, novos: [] };
    S.tags = normalizaTags(novo.tags) ?? S.tags;
    S.marcacoes = novo.marcacoes ? Object.fromEntries(Object.entries(novo.marcacoes).filter(([, v]) => v !== "")) : S.marcacoes;   // 14aa
    if (opcoes.irParaLinhaDoTempo !== false) S.vistaAtual = "timeline";
    try {
      montaModelo();
      render();
    } catch (e) {
      ({ perfilImportado: S.perfilImportado, perfil: S.perfil, plano: S.plano, tags: S.tags, marcacoes: S.marcacoes, vistaAtual: S.vistaAtual, M: S.M } = anterior);
      render();
      throw e;
    }
    save("perfilImportado", S.perfilImportado);
    save("plano", S.plano);
    save("tags", S.tags);
    save("marcacoes", S.marcacoes);
    save("vista", S.vistaAtual);
    S.avisosPerfil.delete("perfil importado");
    G.renderAvisoPerfil();
    G.fechaDetalhes();
  }
  G.acoes.naCadeia("doc:click", 170, (ev, t) => {
    if (t.id === "btn-importar") return G.abrePainel(ev, abreImportador);
    return SEGUE;
  });
  /** "Usar este perfil" na prévia. */
  function usaPrevia() {
    if (!previaLiberada()) return;
    try {
      usaPerfilImportado(perfilDaImportacao(S.resultadoImportacao));
      save("avisoImportadoVisto", null);   // perfil importado agora: o aviso do perfil salvo volta
      S.resultadoImportacao = null;
      S.previaObsoleta = false;
    } catch (e) {
      $("#siga-status").innerHTML = `${esc("Não consegui usar o perfil: " + e.message)} ${G.htmlRelato()}`;
    }
  }
  /** "Baixar perfil.js" na prévia. */
  function baixaPrevia() {
    if (!previaLiberada()) return;
    return baixa("perfil.js", G.textoPerfil(perfilDaImportacao(S.resultadoImportacao)));
  }
  G.acoes.naCadeia("detalhes:click", 40, (ev, t) => {
    // importador
    if (t.id === "escolher-perfil") return $("#importar").click();
    if (t.id === "siga-gerar") return geraPerfilDoSiga();
    if (t.id === "siga-usar" && S.resultadoImportacao) return usaPrevia();
    if (t.id === "siga-descartar") { S.resultadoImportacao = null; S.previaObsoleta = false; abreImportador(); $("#siga-pdfs").focus(); return; }
    if (t.id === "siga-baixar" && S.resultadoImportacao) return baixaPrevia();
    return SEGUE;
  });
  G.acoes.naCadeia("detalhes:change", 20, (ev, t) => {
    if (t.id === "importar") return importaArquivoPerfil(t);
    return SEGUE;
  });
  G.acoes.aoLigar(400, () => {
    // Período atual sugerido na prévia do SIGA: valida enquanto digita, sem redesenhar o painel.
    $("#detalhes").addEventListener("input", (ev) => {
      if (ev.target.id !== "siga-atual" || !S.resultadoImportacao) return;
      S.resultadoImportacao.atualEscolhido = ev.target.value;
      S.resultadoImportacao.atualEditado = true;
      atualizaPreviaImportacao();
    });
    $("#detalhes").addEventListener("change", (ev) => {
      if (ev.target.name !== "siga-papel" || !S.resultadoImportacao) return;
      recalculaPapel(S.resultadoImportacao, Number(ev.target.value));
      avaliaImportacao(S.resultadoImportacao);
      abreImportador();
      $('input[name="siga-papel"]:checked')?.focus();
    });
    $("#detalhes").addEventListener("change", (ev) => {
      if (ev.target.id !== "siga-descartar-planos" || !S.resultadoImportacao) return;
      S.resultadoImportacao.descartarPlanos = ev.target.checked;
      atualizaPreviaImportacao();
      $("#siga-descartar-planos").focus();
    });
  });
  /** Validação única da prévia, usada por "Usar este perfil" e "Baixar perfil.js" (também no próprio clique). */
  function previaLiberada() {
    atualizaPreviaImportacao();
    return !importacaoBloqueada(S.resultadoImportacao);
  }
  function atualizaPreviaImportacao() {
    const r = S.resultadoImportacao;
    avaliaImportacao(r);
    if ($("#siga-atual")) mensagemCampo("#siga-atual", r.conflito);
    $("#siga-planos").innerHTML = htmlPlanosImportacao(r);
    const bloq = importacaoBloqueada(r);
    $("#siga-usar").disabled = bloq; $("#siga-baixar").disabled = bloq;
    const caixa = $("#siga-descartar-planos"); if (caixa) caixa.checked = !!r.descartarPlanos;
    const nota = $("#siga-nota-ra19"); if (nota) nota.hidden = !(r.deduzido && r.atualEscolhido.trim() === r.deduzido);
  }

  /** "Ou carregar um perfil pronto": aceita perfil.js (window.PERFIL = {...}) ou JSON puro. */
  function importaArquivoPerfil(input) {
    const f = input.files[0]; if (!f) return;
    f.text().then(async (txt) => {
      const m = txt.match(/^\s*window\.PERFIL\s*=\s*/m);
      const obj = JSON.parse((m ? txt.slice(m.index + m[0].length) : txt).replace(/;\s*$/, ""));
      const erro = erroPerfil(obj);     // arquivo inválido: recusado antes de perguntar ou de mexer em qualquer coisa
      if (erro) throw new Error(`perfil com campos inválidos (${erro}). Confira a estrutura em docs/PERFIL.md`);
      // Avisa pelas declaradas que efetivamente sairiam: as deste navegador que o arquivo não traz.
      const novas = new Set(window.PROGRESSO.normalizaDeclaradas(obj.aprovacoesDeclaradas || []).itens.map((d) => d.code));
      const saem = G.declaradasNoNavegador() ? getDecl().filter((d) => !novas.has(d.code)).map((d) => d.code) : [];
      const n = saem.length;
      if (n && !(await G.confirma({ titulo: "Trocar de perfil", ok: "Usar o arquivo",
        texto: `${G.textoDeclaradas(n)} (${saem.join(", ")}) não ${n === 1 ? "está" : "estão"} no arquivo e ${n === 1 ? "sai" : "saem"} com o perfil salvo. Use Exportar perfil.js antes, se quiser guardar uma cópia.` }))) return;
      // Outro perfil: os avisos de conquistas recomeçam, mas só depois que a troca deu certo.
      const idAntes = load("perfilId", null), avisosAntes = load("selosAvisados", null);
      save("perfilId", null); save("selosAvisados", null);
      try { usaPerfilImportado(obj); } catch (e) { save("perfilId", idAntes); save("selosAvisados", avisosAntes); throw e; }
      save("avisoImportadoVisto", null); render();   // outro perfil carregado: o aviso do perfil salvo volta
    }).catch((e) => alert("Não consegui ler o perfil: " + e.message + "\n(O conteúdo precisa ser JSON válido, com chaves entre aspas.)"));
    input.value = "";
  }
  Object.assign(G, { invalidaPrevia, carregaPdfJs, linhasPDF, abreImportador, conflitoPeriodo, renomeiaPeriodoAtual,
    usaPerfilImportado });
})();
