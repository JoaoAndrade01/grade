/*
 * Grade ECI · vistas/linha-do-tempo.js · vazio de propósito (preparado no L1 da refatoração v3).
 * Fatia: Vista Linha do tempo.
 * Dono no L3: lote L3A, agente 2 (linha do tempo + foco + progresso).
 * No L3, o bloco de js/app.js com o rótulo "L3: js/vistas/linha-do-tempo.js" vem para cá inteiro, sem edição (commit só de mover).
 * O bloco já fala com o resto só por window.Grade (ver o MAPA no topo de js/app.js e js/nucleo/registro.js).
 */
// ====================================================================================================================
//  Vista Linha do tempo · L3: js/vistas/linha-do-tempo.js
// ====================================================================================================================
(() => {
  "use strict";
  const G = window.Grade, S = G.estado;
  const { esc, fmt, CATS, FORCA, semestreValido, semIdx, anoDoBloco, concluido, focoAtivo, statusDe, avisos,
    avisoOferta, totais, NOTA_RA19, notaRA20, notaHtml, metaDe, ORIGEM_DECL, ICONE_DECLARADA, iconeEstado, card,
    coluna, semPerfil, valorCat, cursadasDe } = G;

  /**
   * Colunas da linha do tempo. A transferida com semestre original conhecido (`aprovadaEm`) aparece nele, com etiqueta;
   * sem ele, fica no bloco. Só exibição: o prazo (D-03), os requisitos (D-08) e as contagens não mudam.
   */
  function colunasTimeline() {
    const cols = S.M.periodos.map((p) => ({ p, nome: p.nome, semestre: p.semestre, tipo: p.tipo, itens: [] }));
    const proprias = cols.slice(), porNome = new Map(cols.map((c) => [c.nome, c]));
    S.M.periodos.forEach((p, k) => {
      const ano = p.semestre == null ? anoDoBloco(p.nome) : null;
      p.itens.forEach((it) => {
        // Aprovação registrada por você com semestre: vai para a coluna dele, com etiqueta; sem semestre, fica na própria.
        if (p.declarado) {
          if (!it.semestreDeclarado) return proprias[k].itens.push({ it, decl: true });
        }
        // A data é a do próprio item: duas ocorrências do mesmo código no bloco podem ter semestres originais diferentes.
        const original = p.declarado ? it.semestreDeclarado
          : ano != null && it.status === "aprovado" && semestreValido(it.aprovadaEm) ? it.aprovadaEm : null;
        if (!original) return proprias[k].itens.push({ it });
        let c = porNome.get(original);
        if (!c) {
          const s = semIdx(original);
          c = { p: null, nome: original, semestre: s, tipo: "cursado", itens: [], so: true };
          const depois = cols.reduce((u, x, i) => (x.semestre != null && x.semestre < s ? i : u), -1);
          cols.splice(depois + 1, 0, c); porNome.set(original, c);
        }
        c.itens.push(p.declarado ? { it, decl: true } : { it, bloco: ano });
      });
    });
    // A coluna "Registradas por você · sem semestre" vem primeiro: a posição não afirma ordem.
    const virtual = cols.findIndex((c) => c.p && c.p.declarado);
    if (virtual > 0) cols.unshift(cols.splice(virtual, 1)[0]);
    return cols;
  }

  // Bloco de transferidas sem nenhum item (todas foram ao semestre original): some da tela, fica no modelo (D-03, D-08).
  // A coluna das registradas por você sem semestre também some quando fica vazia.
  function someDaTela(col) {
    if (!col.p || col.itens.length) return false;
    return (col.p.semestre == null && anoDoBloco(col.p.nome) != null) || !!col.p.declarado;
  }

  // Foco: some o concluído (inclusive transferidas aprovadas, dispensas e declaradas) e a reprovação já superada;
  // nos períodos passados, some também a reprovação ainda não superada (a disciplina continua pendente na Grade).
  // Períodos passados sem nada elegível somem (null), inclusive o bloco; o período atual sempre aparece, com a reprovação
  // esperada; os planejados não mudam.
  function aplicaFoco(col) {
    if (!focoAtivo()) return col;
    const passado = !col.p || col.p.tipo === "cursado";
    const filtrada = { ...col, itens: col.itens.filter(({ it }) => it.status !== "aprovado"
      && !(it.status === "reprovado" && (passado || concluido(statusDe(it.alvo))))) };
    return passado && !filtrada.itens.length ? null : filtrada;
  }

  function subsDoItem(it, bloco, decl) {
    const subs = bloco != null ? [`<span class="etq-transferida">transferida · bloco ${bloco}</span>`]
      : decl ? [`<span class="etq-transferida etq-declarada">${iconeEstado(ICONE_DECLARADA, 12)} registrada por você${it.semestreDeclarado ? "" : " · sem semestre"}</span>`] : [];
    if (it.equivale && S.M.curr[it.equivale]) subs.push(`${icone("equivalencias", 12)} ${esc(it.equivale)} ${esc(S.M.curr[it.equivale].name)}`);
    if (it.dispensas.length) subs.push("dispensa " + it.dispensas.map(esc).join(", "));
    return subs;
  }

  // Alertas pelo tipo do registro de origem: a transferida é histórico aprovado, mesmo na coluna do atual ou de um plano.
  function alertasDoItem(it, bloco, decl, p) {
    const tipo = bloco != null || decl ? "cursado" : p.tipo;
    const aviso = tipo !== "cursado" && it.status !== "reprovado" ? avisos(it.alvo, p.semestre) : [];
    const oferta = tipo === "planejado" && it.status !== "reprovado" ? avisoOferta(it.alvo, p.nome) : null;
    return { aviso, oferta };
  }

  /**
   * Contrato do quadro (PC-26): o cartão que pode mover fica num `.quadro-item[data-mover=<código>][data-de=<período>]`
   * (data-de="" na "A alocar"); a coluna que recebe tem `data-destino=<período>` ("" na "A alocar"). Só os planejados
   * cedem e recebem; atual, cursados, transferidas e registradas por você ficam fora.
   */
  const movel = (html, code, de) => `<div class="quadro-item" data-mover="${esc(code)}" data-de="${esc(de)}">${html}</div>`;
  const podeMover = (col, bloco, decl, it) => col.p && col.p.tipo === "planejado" && bloco == null && !decl && it.status !== "reprovado";

  function cartaoTimeline({ it, bloco, decl }, col, p, marcas) {
    const subs = subsDoItem(it, bloco, decl);
    const { aviso, oferta } = alertasDoItem(it, bloco, decl, p);
    if (oferta) { marcas.temOferta = true; aviso.push(oferta.texto); subs.push(`<span class="aviso-oferta">${esc(oferta.curto)}</span>`); }
    return card({
      code: it.alvo, name: it.name, cat: it.category, status: it.status, nota: it.nota, origem: decl ? ORIGEM_DECL : "perfil", periodo: col.nome, ri: it.ri, transferida: bloco != null,
      declarada: !!decl, ...(decl ? { icone: ICONE_DECLARADA } : {}),
      meta: metaDe(it.code, it.category == 5 ? it.horas : it.credits, it.category), sub: subs.join("<br>"), aviso,
      ...(bloco != null ? { classe: "transferida", titulo: `transferida do curso anterior (bloco ${bloco})` } : {}),
    });
  }

  function chipsDoPeriodo(p, cr) {
    const tipoChip = p.declarado ? `<span class="chip">sem semestre</span>`
      : { atual: `<span class="chip chip-atual">atual</span>`, planejado: `<span class="chip chip-plan">planejado</span>`, cursado: "" }[p.tipo];
    return `${tipoChip}${p.nota ? `<span class="chip">${esc(p.nota)}</span>` : ""}<span class="chip">${fmt(cr)} cr</span>${p.editado ? `<span class="chip chip-alerta" title="Editado no navegador — exporte o perfil para salvar">editado</span>` : ""}`;
  }

  function htmlColunaTimeline(colOriginal) {
    const p = colOriginal.p || colOriginal;
    if (someDaTela(colOriginal)) return "";
    const col = aplicaFoco(colOriginal);
    if (!col) return "";
    const cr = G.regras.planejamento.creditosDoPeriodo(col.itens.map(({ it }) => it));
    const marcas = { temOferta: false };
    const cards = col.itens.map((x) => {
      const html = cartaoTimeline(x, col, p, marcas);
      return podeMover(col, x.bloco, x.decl, x.it) ? movel(html, x.it.alvo, col.nome) : html;
    }).join("");
    const chips = chipsDoPeriodo(p, cr);
    const notas = (p.tipo === "atual" && p.deduzido ? notaHtml(NOTA_RA19) : "") + (marcas.temOferta ? notaHtml(notaRA20()) : "");
    const destino = p.tipo === "planejado" && !col.so ? `data-destino="${esc(col.nome)}"` : "";
    return coluna(p.nome, chips, cards, `col-${p.tipo}${col.so ? " col-original" : ""}`, notas, destino);
  }

  function renderTimeline() {
    if (!S.M.periodos.length) return semPerfil("A linha do tempo mostra as disciplinas no período em que você cursou (ou planeja cursar).");
    let html = "";
    colunasTimeline().forEach((colOriginal) => { html += htmlColunaTimeline(colOriginal); });

    const tot = totais();
    const falta = S.M.grade.filter((c) => c.code && FORCA[statusDe(c.code)] <= FORCA.reprovado);
    let cards = falta.map((c) => movel(card({
      code: c.code, name: c.name, cat: c.category, status: "pendente",
      meta: metaDe(c.code, c.credits, c.category), sub: `recomendada no ${c.semester}º período`,
    }), c.code, "")).join("");
    for (const k of ["2", "4", "3", "5"]) {
      // A pedida de um pedido pendente sai do "sem período": fica na coluna "Pedidos de equivalência" (PC-20).
      const T = tot[k]; const resta = G.regras.equivalencias.restaAAlocar(T);
      if (resta > 0) cards += card({ name: CATS[k].nome, cat: k, status: "pendente", classe: "resumo", meta: `faltam ${fmt(resta)} ${CATS[k].un} sem período` });
    }
    html += colunaPedidos();
    html += coluna("A alocar", `<span class="chip chip-alerta">${falta.length} disciplinas</span>`, cards, "col-alocar", "", 'data-destino=""');
    return html;
  }

  /** Coluna "Pedidos de equivalência": um cartão por pedida "a pedir"/"em análise"; some quando não há nenhuma (PC-20). */
  function colunaPedidos() {
    const E = G.regras.equivalencias;
    const pedidas = E.pedidasPendentes(S.M, statusDe);
    if (!pedidas.length) return "";
    const cr = E.creditosEmAnalise(S.M, pedidas);
    const cards = pedidas.map((code) => {
      const e = S.M.pendEq[code], i = S.M.info(code), v = valorCat(i);
      return card({ code, name: i.name, cat: i.category, status: "analise",
        meta: metaDe(code, v, i.category) + (CATS[i.category] ? ` · ${CATS[i.category].nome}` : ""),
        sub: `${esc(e.status || "a pedir")} · com ${cursadasDe(e).map((c) => esc(c.code)).join(" + ")}` });
    }).join("");
    const n = pedidas.length;
    return coluna("Pedidos de equivalência", `<span class="chip chip-analise">${n} ${n === 1 ? "pedido" : "pedidos"}</span>${cr ? `<span class="chip chip-analise">${fmt(cr)} cr em análise</span>` : ""}`, cards, "col-pedidos");
  }
  G.vistas.registra("timeline", { rotulo: "Linha do tempo", noFoco: true, render: renderTimeline });
})();
