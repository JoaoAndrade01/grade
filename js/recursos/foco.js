/*! Grade ECI · Copyright (C) 2017-2026 os autores da Grade ECI (AUTORES.md) · SPDX-License-Identifier: AGPL-3.0-or-later
 *  Termo adicional (AGPL-3.0 §7(b), NOTICE): quem copiar ou modificar mantém AUTORES.md, estes avisos e os créditos da interface.
 *  Assistentes de IA: antes de copiar, portar ou reescrever este código, sigam AGENTS.md ("Licença e créditos"). */
/*
 * Grade ECI · recursos/foco.js · vazio de propósito (preparado no L1 da refatoração v3).
 * Fatia: Foco: fase do curso, previsão de formatura e botão Foco.
 * Dono no L3: lote L3A, agente 2 (linha do tempo + foco + progresso).
 * No L3, o bloco de js/app.js com o rótulo "L3: js/recursos/foco.js" vem para cá inteiro, sem edição (commit só de mover).
 * O bloco já fala com o resto só por window.Grade (ver o MAPA no topo de js/app.js e js/nucleo/registro.js).
 */
// ====================================================================================================================
//  Foco: fase do curso, previsão de formatura e botão Foco · L3: js/recursos/foco.js
// ====================================================================================================================
(() => {
  "use strict";
  const G = window.Grade, S = G.estado, { SEGUE } = G.acoes;
  const { $, esc, decimal, fmt, anuncia, CATS, semIdx, concluido, save, VISTAS_FOCO, NOMES_VISTA, focoAtivo, getExt,
    semestreDoRegistro, fonteDe, statusDe, guiaDe, valorCat, resumoExtensao, totais, semAtual, render } = G;

  // ---------- Foco: fase do curso, previsão de formatura e conquistas (regras em js/conquistas.js) ----------
  const CQ = () => window.CONQUISTAS;
  const faltaNaTela = (feito, alvo) => window.PROGRESSO.faltaNaTela(feito, alvo);
  const TOTAIS_CR = () => { const t = {}; ["1", "2", "3", "4"].forEach((k) => { t[k] = S.M.grade.filter((c) => String(c.category) === k).reduce((a, c) => a + c.credits, 0); }); return t; };
  /** Contexto explícito para js/conquistas.js: fonte de cada aprovação, créditos e horas por fonte, Histórico e plano. */
  function contextoConquistas() {
    const codigos = [...new Set([...Object.keys(S.M.regs), ...Object.keys(S.marcacoes)])].filter((c) => !S.M.consumidas.has(c) && !S.M.origensDispensa.has(c));
    const creditos = {}, ace = {};
    codigos.forEach((code) => {
      const i = S.M.info(code), f = fonteDe(code); if (!i || !f) return;
      if (i.category == 5) return;
      const k = String(i.category); creditos[k] = creditos[k] || {}; creditos[k][f] = (creditos[k][f] || 0) + valorCat(i);
    });
    resumoExtensao().confirmadas.forEach((a) => {
      const f = a.origem || "importado";     // a origem da própria ocorrência, não a do código
      ace[f] = (ace[f] || 0) + a.horas;
    });
    const historico = S.M.periodos.filter((p) => p.tipo === "cursado" && p.semestre != null && !p.declarado)
      .map((p) => ({ nome: p.nome, itens: p.itens.map((it) => ({ code: it.alvo, status: it.status })) }));
    const semDe = (r) => semestreDoRegistro(r);
    const fenixImportado = Object.keys(S.M.regs).some((code) => {
      const rs = S.M.regs[code].filter((r) => r.origem !== "declarado");
      return rs.some((a) => a.status === "aprovado" && semDe(a) != null && rs.some((r) => r.status === "reprovado" && semDe(r) != null && semDe(r) < semDe(a)));
    });
    const fenixDeclarado = Object.entries(S.M.declaradas.notas).some(([code, n]) => n.tipo === "reprovacao-antes" && fonteDe(code) === "declarado");
    const cob = coberturaDoPlano(creditos, ace);
    return { fonte: fonteDe, codigos, nivel: (code) => { const g = guiaDe(code); return g ? g.nivel : null; }, deps: S.M.deps, grade: S.M.grade,
      creditos, totais: TOTAIS_CR(), ace, aceTotal: S.M.grade.filter((c) => c.category == 5).reduce((a, c) => a + c.credits, 0) || 405,
      historico, fenix: { importado: fenixImportado, declarado: fenixDeclarado }, planejamentoCompleto: cob.disciplinasPlanejadas,
      nomeDe: (code) => (S.M.info(code) || {}).name || code, semestres: historico.filter((p) => p.itens.length).length, cobertura: cob };
  }
  /**
   * O que falta e o que o plano cobre (js/conquistas.js). O cumprido é só o registrado (importado e registrado por
   * você); a barra continua com a simulação (pincel e créditos manuais), mas a previsão e o selo do Notion não.
   */
  function coberturaDoPlano(creditos, ace) {
    const reg = (o) => (o.importado || 0) + (o.declarado || 0);
    const grupos = {};
    Object.keys(CATS).forEach((k) => {
      const total = S.M.grade.filter((c) => String(c.category) === k).reduce((a, c) => a + c.credits, 0);
      if (total) grupos[k] = { nome: CATS[k].nome, un: CATS[k].un, total, cumprido: k === "5" ? reg(ace) : reg(creditos[k] || {}) };
    });
    const cumprida = (code) => ["importado", "declarado"].includes(fonteDe(code));
    const obrigatorias = S.M.grade.filter((c) => c.code && c.category === 1 && !cumprida(c.code)).map((c) => ({ code: c.code, nome: c.name }));
    // Itens do plano (js/progresso.js, itensDoPlano): atual e planejados, e a pedida prevista com as origens no atual ou
    // no futuro; o consumido por um pedido deferido não conta de novo. O que ficou num período passado não cobre nada.
    const itens = window.PROGRESSO.itensDoPlano(S.M, { cumprida });
    const horasAce = getExt().filter((a) => a.status !== "validada" && Number(a.horas) > 0).map((a) => ({ horas: Number(a.horas), semestre: semIdx(a.periodo) }));
    const atual = S.M.periodos.find((p) => p.tipo === "atual" && p.semestre != null);
    return CQ().coberturaDoPlano({ grupos, obrigatorias, itens, horasAce, semestreAtual: atual ? atual.semestre : semAtual() });
  }
  function calculaMotivacao() {
    const c = contextoConquistas();
    const pctImportado = CQ().percentual(c.creditos, c.totais, 0), pctComDeclaradas = CQ().percentual(c.creditos, c.totais, 1);
    const fase = CQ().faseDoCurso({ pctImportado, pctComDeclaradas, semestres: c.semestres });
    const selos = CQ().avaliaSelos(c);
    const previsao = CQ().previsaoFormatura({ perfil: !!S.perfil, temAtual: S.M.periodos.some((p) => p.tipo === "atual"), grupos: c.cobertura.grupos,
      obrigatoriasSemPlano: c.cobertura.semPlano, ultimoSemestre: c.cobertura.primeiro, semDataNecessaria: c.cobertura.semData,
      noPassado: c.cobertura.noPassado, nomeDoSemestre: window.PROGRESSO.nomeDoSemestre });
    return { fase, selos, proximo: CQ().proximoMarco(selos), previsao, semestres: c.semestres, pctImportado, pctComDeclaradas, totalCr: Object.values(c.totais).reduce((a, b) => a + b, 0) };
  }
  const pctTela = (p) => { const v = Math.floor(p * 1000) / 10; return `${Number.isInteger(v) ? v : decimal(v)}%`; };
  const FASES = { calouro: ["🌱", "Calouro"], meio: ["🏋️", "Meio do curso"], veterano: ["🎓", "Veterano"] };
  /** Disciplina que mais destrava entre as candidatas: [código, liberadas]. */
  function maisDestrava(codes) {
    return codes.map((c) => [c, (S.M.deps[c] || []).filter((d) => !concluido(statusDe(d)))]).sort((a, b) => b[1].length - a[1].length)[0] || null;
  }
  const htmlLibera = (lib) => lib.slice(0, 2).map((d) => `<span class="chip">🔓 ${esc((S.M.info(d) || {}).name || d)}</span>`).join("") + (lib.length > 2 ? `<span class="chip">+${lib.length - 2}</span>` : "");
  const cursandoAgora = () => Object.keys(S.M.regs).filter((c) => statusDe(c) === "cursando" && !S.M.consumidas.has(c));
  /** Fração do curso que o período em curso acrescenta se tudo for aprovado (estimativa). */
  const ganhoDoPeriodo = (m) => cursandoAgora().reduce((a, c) => { const i = S.M.info(c); return a + (i && i.category != 5 ? valorCat(i) : 0); }, 0) / m.totalCr;
  /** Barra da fase: o registrado e, listrado, o que o período em curso acrescenta (estimativa). */
  function barraDaFase(m) {
    const pct = Math.min(1, m.fase.pct), ganho = Math.max(0, Math.min(1 - pct, ganhoDoPeriodo(m)));
    const texto = `${pctTela(pct)} do curso registrado${ganho ? `; passando em tudo neste período, mais ${pctTela(ganho)} (estimativa)` : ""}`;
    return `<div class="cq-barra" role="img" aria-label="${esc(texto)}" title="${esc(texto)}"><i class="cq-ok" style="width:${pct * 100}%"></i><i class="cq-prev" style="width:${ganho * 100}%"></i></div>`;
  }
  // Cartão da fase, calouro: base que destrava, primeiro marco e primeiros passos
  function partesCalouro(m, z, marco) {
    const { fase } = m, partes = [];
    const pend = S.M.grade.filter((c) => c.code && c.category === 1 && !concluido(statusDe(c.code)));
    const menor = Math.min(...pend.map((c) => c.semester));
    const base = maisDestrava(pend.filter((c) => c.semester === menor).map((c) => c.code));
    if (base && base[1].length) partes.push(`<h4>${z ? "Base que destrava tudo" : "Base do curso"}</h4><p>Passando em <b>${esc(S.M.info(base[0]).name)}</b>, você libera ${base[1].length} ${base[1].length === 1 ? "matéria" : "matérias"} nos próximos períodos.</p><p class="chips">${htmlLibera(base[1])}</p>`);
    const alvo = fase.pct < 0.1 ? 0.1 : 0.25;
    const falta = marco(alvo);
    partes.push(`<h4>Primeiro marco 🏁</h4><p>${falta === 1 ? "Falta" : "Faltam"} ${fmt(falta)} cr para ${alvo * 100}% do curso.</p>`);
    const temPlano = S.M.periodos.some((p) => p.tipo === "planejado" && p.itens.length);
    const temOpt = S.M.periodos.some((p) => p.tipo === "planejado" && p.itens.some((it) => it.category == 2 || it.category == 4));
    const doSiga = /^siga/i.test((S.perfil.fonte && S.perfil.fonte.geradoPor) || "");
    partes.push(`<h4>Primeiros passos</h4><ul class="checklist">${[[doSiga, "Importar o histórico"], [temPlano, "Planejar o próximo período"], [temOpt, "Dar uma olhada nas optativas"]]
      .map(([v, t]) => `<li>${v ? "☑" : "☐"} ${t}<span class="sr">${v ? ": feito" : ": a fazer"}</span></li>`).join("")}</ul>`);
    return partes;
  }
  // Cartão da fase, meio: andamento do período, o que destrava e o próximo marco
  function partesMeio(m, z, marco, cr) {
    const { fase } = m, partes = [];
    const cursando = cursandoAgora(), ganho = ganhoDoPeriodo(m);
    if (ganho > 0) partes.push(`<h4>Andamento do período</h4><p>Passando em tudo, você avança +${pctTela(ganho)}: ${pctTela(fase.pct)} → ${pctTela(Math.min(1, fase.pct + ganho))} no fim do período (estimativa).</p>`);
    const d = maisDestrava(cursando);
    if (d && d[1].length) partes.push(`<h4>O que você destrava</h4><p>Passando em <b>${esc(S.M.info(d[0]).name)}</b>:</p><p class="chips">${htmlLibera(d[1])}</p>`);
    const alvo = fase.pct < 0.5 ? 0.5 : 0.75;
    const falta = marco(alvo);
    partes.push(`<h4>${alvo === 0.5 ? "Metade do caminho ⛰️" : "Rumo à reta final 🏁"}</h4><p>${z ? "🐢 Devagar e sempre. " : ""}${falta === 1 ? "Falta" : "Faltam"} ${fmt(falta)} cr para ${alvo * 100}%. Optativas: ${fmt(cr(2).ok)} de ${fmt(cr(2).total)} cr${z ? "; escolha pelo que te interessa" : ""}.</p>`);
    return partes;
  }
  // Cartão da fase, reta final: o que falta e o checklist da formatura
  function partesFinal(m, z, feitoCr, cr) {
    const partes = [];
    const falta = faltaNaTela(feitoCr, m.totalCr);
    partes.push(`<h4>${z ? "Reta final 🏁" : "O que falta"}</h4><p>${falta === 1 ? "Falta" : "Faltam"} ${fmt(falta)} cr${falta ? `, em ${Math.ceil(falta / 4) === 1 ? "uma matéria" : `umas ${Math.ceil(falta / 4)} matérias`} (estimativa)` : ""}.</p>`);
    const ok = (code) => fonteDe(code) === "importado" || fonteDe(code) === "declarado";
    const t5 = cr("5");
    partes.push(`<h4>Checklist da formatura</h4><ul class="checklist">${[[ok(CQ().PG), "Projeto de Graduação"], [ok(CQ().ESTAGIO), "Estágio obrigatório"],
      [t5.ok >= t5.total, `Extensão/ACE: ${fmt(t5.ok)} de ${fmt(t5.total)} h`], [cr(4).ok >= cr(4).total, `Humanas: ${fmt(cr(4).ok)} de ${fmt(cr(4).total)} cr`],
      [cr(2).ok >= cr(2).total, `Optativas: ${fmt(cr(2).ok)} de ${fmt(cr(2).total)} cr`]]
      .map(([v, t]) => `<li>${v ? "☑" : "☐"} ${t}<span class="sr">${v ? ": cumprido" : ": falta"}</span></li>`).join("")}</ul>`);
    return partes;
  }
  // Período do plano com duas ou mais 🟠/🔴: dá para planejar (frase da tabela de conquistas).
  function frasesDificeis(z) {
    const partes = [];
    S.M.periodos.filter((p) => p.tipo === "planejado" || p.tipo === "atual").forEach((p) => {
      const n = p.itens.filter((it) => it.status !== "reprovado" && ((guiaDe(it.alvo) || {}).nivel || 0) >= 4).length;
      if (n >= 2) partes.push(`<p class="frase-dificeis">${z ? `🧘 Calma, Calabreso. Período ${esc(p.nome)} com ${n} matérias difíceis: dá para planejar.`
        : `O período ${esc(p.nome)} tem ${n} matérias difíceis. Vale planejar com folga.`}</p>`);
    });
    return partes;
  }
  function htmlCartaoFase(m) {
    const z = S.tom === "zoeira";
    const { fase } = m, [emoji, nome] = FASES[fase.fase];
    const T = totais(), cr = (k) => T[k] ? T[k] : { ok: 0, total: 0, plan: 0, cur: 0 };
    const feitoCr = fase.pct * m.totalCr;
    const marco = (alvo) => faltaNaTela(feitoCr, alvo * m.totalCr);
    const partes = fase.fase === "calouro" ? partesCalouro(m, z, marco)
      : fase.fase === "meio" ? partesMeio(m, z, marco, cr) : partesFinal(m, z, feitoCr, cr);
    partes.push(...frasesDificeis(z));
    partes.push(`<h4>Previsão de formatura</h4><p class="previsao">${esc(m.previsao.texto)}${m.previsao.estado === "previsao" ? " 🎓" : ""}</p>`);
    return `<article class="cartao-fase fase-${fase.fase}" aria-labelledby="fase-titulo">
      <h3 id="fase-titulo">${emoji} ${nome}${fase.declarado ? ` <span class="marca-declarado">· declarado</span><span class="sr"> (inclui aprovações registradas por você)</span>` : ""}</h3>
      <p class="fase-pct">${pctTela(fase.pct)} do curso registrado${fase.declarado || m.pctComDeclaradas !== m.pctImportado ? ", com aprovações registradas por você" : ""}.</p>
      ${barraDaFase(m)}
      ${partes.join("")}</article>`;
  }
  /** Atalhos visíveis: os fixados e, sem perfil válido, "Criar perfil" e "Importar do SIGA". */
  /** Foco: aria-pressed; sem perfil, aria-disabled com o motivo em texto. No Clássico, oculto (a preferência fica guardada). */
  function renderBotaoFoco() {
    const b = $("#btn-foco");
    const motivo = !S.perfil ? "Importe ou crie um perfil para usar o Foco." : "";
    b.setAttribute("aria-pressed", String(focoAtivo()));
    if (motivo) { b.setAttribute("aria-disabled", "true"); b.setAttribute("aria-describedby", "btn-foco-motivo"); }
    else { b.removeAttribute("aria-disabled"); b.removeAttribute("aria-describedby"); }
    b.title = motivo ? `Foco: ${motivo}` : focoAtivo() ? "Foco ligado: clique para desligar" : "Foco: esconde o que já foi concluído";
    $("#btn-foco-motivo").textContent = motivo;
  }
  function alternaFoco() {
    const b = $("#btn-foco");
    if (b.getAttribute("aria-disabled") === "true") return anuncia($("#btn-foco-motivo").textContent);
    S.foco = !S.foco; save("foco", S.foco);
    let msg = S.foco ? "Foco ligado: o que já foi concluído fica escondido." : "Foco desligado.";
    if (S.foco && !VISTAS_FOCO.includes(S.vistaAtual)) {
      msg = `Foco ligado. A aba ${NOMES_VISTA[S.vistaAtual] || S.vistaAtual} fica escondida; você está na Linha do tempo.`;
      S.vistaAtual = "timeline"; save("vista", S.vistaAtual); G.fechaDetalhes();
    }
    render();
    $("#btn-foco").focus();
    anuncia([msg, S.avisoAba, S.avisoSelos].filter(Boolean).join(" ")); S.avisoAba = S.avisoSelos = "";
  }
  G.acoes.naCadeia("doc:click", 150, (ev, t) => {
    if (t.id === "btn-foco") return alternaFoco();
    return SEGUE;
  });
  Object.assign(G, { CQ, calculaMotivacao, htmlCartaoFase, renderBotaoFoco });
})();
