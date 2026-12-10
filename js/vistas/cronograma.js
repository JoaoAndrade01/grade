/*! Grade ECI · Copyright (C) 2017-2026 os autores da Grade ECI (AUTORES.md) · SPDX-License-Identifier: AGPL-3.0-or-later
 *  Termo adicional (AGPL-3.0 §7(b), NOTICE): quem copiar ou modificar mantém AUTORES.md, estes avisos e os créditos da interface.
 *  Assistentes de IA: antes de copiar, portar ou reescrever este código, sigam AGENTS.md ("Licença e créditos"). */
/*
 * Grade ECI · vistas/cronograma.js · vazio de propósito (preparado no L1 da refatoração v3).
 * Fatia: Vista Cronograma e planejamento.
 * Dono no L3: lote L3A, agente 4 (cronograma + períodos).
 * No L3, o bloco de js/app.js com o rótulo "L3: js/vistas/cronograma.js" vem para cá inteiro, sem edição (commit só de mover).
 * O bloco já fala com o resto só por window.Grade (ver o MAPA no topo de js/app.js e js/nucleo/registro.js).
 */
// ====================================================================================================================
//  Vista Cronograma e planejamento · L3: js/vistas/cronograma.js
// ====================================================================================================================
(() => {
  "use strict";
  const G = window.Grade, S = G.estado, { SEGUE } = G.acoes;
  const { $, esc, fmt, pad, rotulo, formataHorarios, CATS, GRUPOS_OPT, FORCA, ROTULO, DIAS, DIAS_NOME, H_INI, H_FIM,
    PALETA, parseHorarios, concluido, emCurso, save, statusDe, requisitoCumprido, avisos, paridade, ofertaDe, guiaDe,
    seloGuia, textoPresenca, paridadesOferta, avisoOferta, chocaCom, valorCat, totais, notaRA20, notaHtml, metaDe,
    semPerfil, render } = G;

  // ---------- Planejamento: pendências e sugestões ----------
  function ultimoPlanejado() {
    return G.periodosFuturos().reduce((ultimo, p) =>
      (p.semestre ?? -1) >= (ultimo?.semestre ?? -1) ? p : ultimo, null);
  }

  function necessidades() {
    const t = totais(), need = {};
    for (const k in t) need[k] = Math.max(0, t[k].total - t[k].ok - t[k].prev - t[k].plan - t[k].analise);
    return need;
  }

  function candidatos(p) {
    const par = paridade(p.nome);
    const of = (S.M.ref && par && S.M.ref[par]) || {};
    const need = necessidades();
    const lista = [];
    Object.keys(of).forEach((code) => {
      const i = S.M.info(code); if (!i) return;
      const s = statusDe(code);
      if (concluido(s) || emCurso(s) || s === "analise") return;
      const obrig = i.fonte === "grade" && i.category == 1;
      if (!obrig && !(need[i.category] > 0)) return;
      if (!reqsOk(i, p.semestre)) return;
      const choques = chocaCom(of[code], p.nome, code);
      lista.push({ code, i, obrig, horarios: of[code], cel: parseHorarios(of[code]), choques });
    });
    const nv = (c) => { const g = guiaDe(c); return g && g.nivel ? g.nivel : 3; };
    lista.sort((a, b) => (b.obrig - a.obrig) || (a.choques.length - b.choques.length) || (nv(a.code) - nv(b.code)) || (valorCat(b.i) - valorCat(a.i)) || a.code.localeCompare(b.code));
    return lista;
  }

  // Proposta gulosa: obrigatórias primeiro, depois optativas/humanas até cobrir o que falta, sem choques
  function montaProposta(p) {
    const ocup = new Set(); p.itens.forEach((it) => { if (it.status !== "reprovado") it.cel.forEach((c) => ocup.add(c)); });
    const need = necessidades();
    const itens = [];
    candidatos(p).forEach((c) => {
      if ([...c.cel].some((x) => ocup.has(x))) return;
      if (!c.obrig && !(need[c.i.category] > 0)) return;
      itens.push({ code: c.code, horarios: c.horarios.slice(), name: c.i.name, cr: valorCat(c.i), cat: c.i.category });
      c.cel.forEach((x) => ocup.add(x));
      if (!c.obrig) need[c.i.category] -= valorCat(c.i);
    });
    // sem horário fixo (PG, estágio) entram no último período planejado
    if (ultimoPlanejado() === p) {
      S.M.grade.filter((c) => c.code && FORCA[statusDe(c.code)] <= FORCA.reprovado && !paridadesOferta(c.code).length
        && reqsOk(S.M.info(c.code), p.semestre)).forEach((c) => itens.push({ code: c.code, name: c.name, cr: c.credits, cat: 1, semHorario: true }));
    }
    return { periodo: p.nome, itens, falta: need };
  }
  const reqsOk = (info, semestre) => !info || (info.req.every((r) => requisitoCumprido(r, semestre))
    && info.coreq.every((r) => requisitoCumprido(r, semestre, true)));

  // Avisos de requisito e de oferta dos itens planejados
  function avisosDoPlano() {
    const avisosPlan = [];
    G.periodosPlanejaveis().forEach((q) => q.itens.forEach((it) => {
      if (it.status === "reprovado") return;
      const av = avisos(it.alvo, q.semestre);
      if (!av.length) return;
      const outras = paridadesOferta(it.alvo).filter((x) => x !== paridade(q.nome));
      avisosPlan.push(`<li><b>${esc(it.code)}</b> em ${esc(q.nome)}: ${esc(av.join("; "))}. ${outras.length ? `Também tem turma em semestres ${outras[0] === "par" ? "pares (/2)" : "ímpares (/1)"}.` : `Sem turma de referência em semestres ${paridade(q.nome) === "impar" ? "pares (/2)" : "ímpares (/1)"} — se ficar para depois, só volta em ${q.nome.replace(/\d{4}/, (a) => +a + 1)}.`} Alternativa: pedir à coordenação quebra de requisito (cursar junto com o requisito).</li>`);
    }));
    G.periodosFuturos().forEach((q) => q.itens.forEach((it) => {
      if (it.status === "reprovado") return;
      const of = avisoOferta(it.alvo, q.nome);
      if (of) avisosPlan.push(`<li><b>${esc(it.code)}</b> em ${esc(q.nome)}: <span class="aviso-oferta">${esc(of.texto)}</span></li>`);
    }));
    return avisosPlan;
  }

  /**
   * Planejadas sem período (PC-24, caso 10k): a tag "Planejada" fora dos períodos atual e planejados continua nas
   * pendências, com a etiqueta e "Mover para…" (parte da "A alocar"). O `data-mover` é o gancho de foco do menu.
   */
  function htmlPlanejadasSemPeriodo() {
    return G.regras.planejamento.planejadasSemPeriodo(S.M.periodos, statusDe, Object.keys(S.marcacoes))
      .filter((code) => S.M.info(code)).map((code) => `<li data-mover="${esc(code)}"><b>${esc(code)}</b> ${esc(S.M.info(code).name)} <small>planejada sem período&nbsp;✎</small>
        <button type="button" class="mini-btn" data-pendmover="${esc(code)}" aria-haspopup="menu" aria-label="Mover para… (${esc(code)})">Mover para…</button></li>`).join("");
  }

  function pendenciasSemPeriodo() {
    const itens = htmlPlanejadasSemPeriodo();
    return itens ? `<section class="plano"><div class="plano-col">
      <h3>Pendências para formar</h3><ul class="lista-plano">${itens}</ul>
    </div></section>` : "";
  }

  // pendências para formar
  function htmlPendencias(need, tot) {
    const semPeriodo = S.M.grade.filter((c) => c.code && FORCA[statusDe(c.code)] <= FORCA.reprovado);
    return semPeriodo.map((c) => {
      const pars = paridadesOferta(c.code);
      return `<li><b>${esc(c.code)}</b> ${esc(c.name)} <small>${pars.length ? `turma em ${pars.map((x) => (x === "impar" ? "/1" : "/2")).join(" e ")}` : "sem horário fixo"}</small></li>`;
    }).join("") + htmlPlanejadasSemPeriodo() + ["2", "4", "5", "3"].filter((k) => need[k] > 0).map((k) =>
      `<li><b>${CATS[k].nome}</b>: faltam ${fmt(need[k])} ${CATS[k].un} sem período${tot[k].analise ? ` · fora ${fmt(tot[k].analise)} em análise por equivalência` : ""}</li>`).join("");
  }

  // sugestões (com busca por horário)
  function htmlSugestoes(p) {
    let cands = candidatos(p);
    if (S.cronoSlot != null) cands = cands.filter((c) => c.cel.has(S.cronoSlot));
    return cands.map((c) => `<li class="${c.choques.length ? "choca" : "cabe"}">
        <span>${seloGuia(c.code, true)} <b>${esc(c.code)}</b> ${esc(c.i.name)} <small>${esc(metaDe(null, valorCat(c.i), c.i.category))} · ${c.obrig ? "obrigatória" : esc(GRUPOS_OPT[c.i.category] || "")}</small><br>
        <small>${textoPresenca(c.code) ? esc(textoPresenca(c.code)) + " · " : ""}${icone("relogio", 13)} ${esc(c.horarios.join(", "))}${c.choques.length ? ` · choca com ${esc(c.choques.join(", "))}` : " · cabe"}</small></span>
        <button type="button" class="mini-btn" data-sugadd="${esc(c.code)}">${icone("mais", 14)} ${esc(p.nome)}</button></li>`).join("");
  }

  function htmlProposta(p) {
    const prop = S.proposta && S.proposta.periodo === p.nome ? S.proposta : null;
    if (!prop) return "";
    return `<div class="proposta">
        <h4>Proposta para ${esc(p.nome)} (${fmt(prop.itens.reduce((a, x) => a + (x.cat == 5 ? 0 : x.cr), 0))} cr)</h4>
        <ul>${prop.itens.map((x) => `<li>${seloGuia(x.code, true)} <b>${esc(x.code)}</b> ${esc(x.name)} <small>${x.semHorario ? "sem horário fixo" : esc(x.horarios.join(", "))}</small></li>`).join("") || "<li>Nada novo cabe sem choque.</li>"}</ul>
        ${["2", "4"].filter((k) => prop.falta[k] > 0).map((k) => `<p class="alerta">Ainda faltariam ${fmt(prop.falta[k])} cr de ${CATS[k].nome}${k === "4" ? " (Humanas não tem horário na referência — escolha no SIGA)" : " — tente outro semestre ou equivalência"}.</p>`).join("")}
        <div class="add"><button type="button" class="btn btn-sm btn-primario-sm" id="prop-aplicar" ${prop.itens.length ? "" : "disabled"}>Aplicar proposta</button><button type="button" class="btn btn-sm btn-ghost" id="prop-fechar">Descartar</button></div>
      </div>`;
  }

  function renderPlanejamento(p) {
    const ult = ultimoPlanejado();
    const need = necessidades();
    const tot = totais();
    const avisosPlan = avisosDoPlano();
    const pend = htmlPendencias(need, tot);
    const sug = htmlSugestoes(p);
    const slotTxt = S.cronoSlot != null ? `${DIAS_NOME[Math.floor(S.cronoSlot / 100)]} ${pad(S.cronoSlot % 100)}h` : "";
    const propHtml = htmlProposta(p);

    return `<section class="plano">
      <div class="plano-col">
        <h3>Para formar${ult ? ` até ${esc(ult.nome)}` : ""}</h3>
        <ul class="lista-plano">${pend || "<li>Nada pendente sem período 🎉</li>"}</ul>
        ${avisosPlan.length ? `<h4>Atenção</h4><ul class="lista-plano atencao">${avisosPlan.join("")}</ul>` : ""}
      </div>
      <div class="plano-col">
        <h3>Sugestões para ${esc(p.nome)} ${slotTxt ? `<span class="chip chip-plan">${esc(slotTxt)} <button type="button" class="x-chip" id="slot-limpar" aria-label="Limpar o horário escolhido" title="Limpar o horário escolhido">${icone("fechar", 14)}</button></span>` : ""}</h3>
        <p class="dica">Só turmas ativas na referência, com requisitos cumpridos antes de ${esc(p.nome)} e que ainda fazem falta. ${S.cronoSel ? "" : "Clique numa célula vazia da grade para buscar por horário."}</p>
        <button type="button" class="btn btn-sm" id="prop-gerar">${icone("brilho", 16)} Sugerir combinação sem choques</button>
        ${propHtml}
        <ul class="lista-sug">${sug || `<li class="vazio">Nenhuma turma${slotTxt ? " nesse horário" : ""}.</li>`}</ul>
      </div>
    </section>`;
  }

  // ---------- Vista: Cronograma ----------
  function htmlTopoCrono(ps, p) {
    const abas = ps.map((x) => `<button type="button" data-cperiodo="${esc(x.nome)}" aria-pressed="${x.nome === S.cronoPeriodo}">${esc(x.nome)}${x.tipo === "atual" ? " · atual" : ""}</button>`).join("");
    return `<div class="crono-topo">
        <div class="seg seg-sm" role="group" aria-label="Período">${abas}</div>
        <button type="button" class="btn btn-sm ctl" id="novo-periodo" title="Adicionar período" aria-label="Adicionar período">${rotulo(icone("mais", 16), "Período")}</button>
        <span class="espaco"></span>
        ${G.temEdicoes() ? `<span class="chip chip-alerta">edições não exportadas</span>` : ""}
        <button type="button" class="btn btn-sm ctl" id="exportar" title="Exportar perfil.js: baixa o perfil com as edições">${rotulo(icone("baixar", 14), "Exportar perfil.js")}</button>
        ${p && p.editado && G.periodoDoPerfil(p.nome) ? `<button type="button" class="btn btn-sm btn-ghost" id="descartar" title="Volta ao conteúdo original do perfil">Descartar edições de ${esc(p.nome)}</button>` : ""}
        ${p && p.tipo === "planejado" ? `<button type="button" class="btn btn-sm btn-perigo-ghost ctl" id="excluir-periodo" title="Excluir período">${rotulo(icone("lixeira", 14), "Excluir período")}</button>` : ""}
      </div>`;
  }

  function textoMetaItem(it) {
    return `${esc(metaDe(it.code, it.category == 5 ? it.horas : it.credits, it.category))}${it.status !== "planejado" ? " · " + ROTULO[it.status].toLowerCase() : ""}${textoPresenca(it.alvo) ? " · " + esc(textoPresenca(it.alvo)) : ""}`;
  }

  function htmlHorarioItem(it) {
    return `<small class="${it.cel.size ? "" : "alerta"}">${it.cel.size ? `${formataHorarios(it.cel).join(", ")} · ${it.cel.size} h/sem` : "sem horário"}</small>`;
  }

  function htmlRefLinha(it, p) {
    const of = ofertaDe(it.code, p.nome);
    if (!of) return "";
    const igual = formataHorarios(parseHorarios(of)).join(",") === formataHorarios(it.cel).join(",");
    if (igual) return `<div class="ref-linha ok">✓ igual ao horário de referência</div>`;
    return `<div class="ref-linha">Referência: ${esc(of.join(", "))} <button type="button" class="mini-btn" data-usaref="${esc(it.code)}" ${attrsOcorrencia(it, p.nome)}>usar</button></div>`;
  }

  const attrsOcorrencia = (it, periodo) => `data-periodo="${esc(periodo)}" data-alvo="${esc(it.alvo)}" data-reg="${it.ri}"`;
  const identifica = (it, periodo) => ({ periodo, alvo: it.alvo, reg: it.ri });
  const ocorrenciaDoControle = (controle) => {
    const { periodo, alvo, reg } = controle.dataset;
    return { periodo, alvo, reg: Number(reg) };
  };
  const selecionada = (it, periodo) => S.cronoSel?.periodo === periodo && S.cronoSel.alvo === it.alvo && S.cronoSel.reg === it.ri;
  function itemSelecionado(p) {
    if (S.cronoSel?.periodo !== p.nome) return null;
    const { alvo, reg } = S.cronoSel;
    if (reg == null) return p.itens.find((it) => it.alvo === alvo && it.code === alvo);   // disciplina recém-adicionada
    const indice = G.regras.planejamento.indiceDaOcorrencia(p, alvo, reg);
    return p.itens[indice];
  }

  /** Gancho de foco do "Mover para…": a disciplina que chega a um período planejado recebe o foco na lista. */
  const ganchoMover = (it, p) => (p.tipo === "planejado" ? ` data-mover="${esc(it.alvo)}"` : "");

  function htmlItemCrono(it, p, cor) {
    const vale = it.status !== "reprovado";
    const aviso = p.tipo !== "cursado" && vale ? avisos(it.alvo, p.semestre) : [];
    const oferta = p.tipo === "planejado" && vale ? avisoOferta(it.alvo, p.nome) : null;
    const escolhida = selecionada(it, p.nome);
    const ocorrencia = attrsOcorrencia(it, p.nome);
    return `<li class="crono-item${escolhida ? " sel" : ""} s-${esc(it.status)}"${ganchoMover(it, p)} style="--cor:${cor[it.code]}">
        <button type="button" class="crono-pick" data-csel="${esc(it.code)}" ${ocorrencia}>
          <i class="sw"></i><span><b>${seloGuia(it.alvo, true)} ${esc(it.name)}</b><small>${textoMetaItem(it)}</small>
          ${htmlHorarioItem(it)}
          ${aviso.length ? `<small class="alerta">${icone("alerta", 13)} ${esc(aviso.join("; "))}</small>` : ""}
          ${oferta ? `<small class="aviso-oferta">${icone("alerta", 13)} ${esc(oferta.texto)}</small>` : ""}</span>
        </button>
        <button type="button" class="x" data-cremove="${esc(it.code)}" ${ocorrencia} title="Remover do período" aria-label="Remover ${esc(it.code)} do período">${icone("fechar", 16)}</button>
        ${htmlRefLinha(it, p)}
      </li>`;
  }

  // opções para adicionar: obrigatórias pendentes + catálogo ainda não feitas
  function htmlOpcoesAdd(p) {
    const jaNo = new Set(p.itens.map((it) => it.alvo));
    return S.M.grade.filter((c) => c.code && !concluido(statusDe(c.code)) && !jaNo.has(c.code))
      .map((c) => `<option value="${esc(c.code)}">${esc(c.code)} — ${esc(c.name)} (obrigatória)</option>`)
      .concat(S.M.catalogo.filter((o) => !concluido(statusDe(o.code)) && !jaNo.has(o.code))
        .map((o) => `<option value="${esc(o.code)}">${esc(o.code)} — ${esc(o.name)} (${GRUPOS_OPT[o.category] || "optativa"})</option>`)).join("");
  }

  // grade semanal: rótulos de hora e células clicáveis
  function htmlCelulas(ocup, item) {
    const celFoco = S.celTab != null && S.celTab % 100 >= H_INI && S.celTab % 100 < H_FIM && S.celTab < DIAS.length * 100 ? S.celTab : H_INI;
    let celulas = "";
    for (let h = H_INI; h < H_FIM; h++) {
      celulas += `<div class="hora" style="grid-row:${h - H_INI + 2}">${pad(h)}h</div>`;
      DIAS.forEach((d, di) => {
        const c = di * 100 + h;
        const donos = ocup[c] || [];
        const estado = donos.length > 1 ? `choque entre ${donos.join(" e ")}` : donos.length ? donos[0] : "livre";
        const pressionado = item ? ` aria-pressed="${item.cel.has(c)}"` : (!donos.length ? ` aria-pressed="${S.cronoSlot === c}"` : "");
        celulas += `<button type="button" class="cel${donos.length > 1 ? " choque" : ""}${S.cronoSlot === c ? " slot" : ""}" data-cel="${c}" tabindex="${c === celFoco ? 0 : -1}"
          aria-label="${DIAS_NOME[di]} ${pad(h)}h: ${esc(estado)}"${pressionado} style="grid-row:${h - H_INI + 2};grid-column:${di + 2}"></button>`;
      });
    }
    return celulas;
  }

  function htmlBlocos(p, cor) {
    let blocos = "";
    DIAS.forEach((d, di) => {
      // blocos contínuos por disciplina, com faixas (lanes) para choques
      const runs = [];
      p.itens.forEach((it) => {
        const hs2 = [...it.cel].filter((c) => Math.floor(c / 100) === di).map((c) => c % 100).sort((a, b) => a - b);
        let ini = null, ant = null;
        hs2.concat([null]).forEach((h) => {
          if (h != null && ant != null && h === ant + 1) { ant = h; return; }
          if (ini != null) runs.push({ it, ini, fim: ant + 1 });
          ini = ant = h;
        });
      });
      runs.sort((a, b) => a.ini - b.ini);
      const lanes = [];
      runs.forEach((r) => {
        let l = lanes.findIndex((fim) => fim <= r.ini);
        if (l < 0) { l = lanes.length; lanes.push(0); }
        lanes[l] = r.fim; r.lane = l;
      });
      runs.forEach((r) => {
        const sobrep = runs.filter((o) => o.ini < r.fim && r.ini < o.fim);
        const n = Math.max(...sobrep.map((o) => o.lane)) + 1;
        const ini = Math.max(r.ini, H_INI), fim = Math.min(r.fim, H_FIM);
        if (fim <= ini) return;
        blocos += `<div class="bloco-aula${sobrep.length > 1 ? " conflito" : ""}${selecionada(r.it, p.nome) ? " sel" : ""} s-${esc(r.it.status)}"
          style="grid-column:${di + 2};grid-row:${ini - H_INI + 2} / ${fim - H_INI + 2};--cor:${cor[r.it.code]};--lane:${r.lane};--lanes:${n}">
          <b>${seloGuia(r.it.alvo, true)} ${esc(r.it.code)}</b><span>${esc(r.it.name)}</span><small>${pad(ini)}–${pad(fim)}h</small></div>`;
      });
    });
    return blocos;
  }

  function htmlCarga(p) {
    if (!S.M.guia) return "";
    const cont = {};
    p.itens.forEach((it) => { const g = guiaDe(it.alvo); if (g && g.nivel && it.status !== "reprovado") cont[g.nivel] = (cont[g.nivel] || 0) + 1; });
    const ks = Object.keys(cont).sort();
    return ks.length ? `<p class="carga">Carga: ${ks.map((k) => `${S.M.guia.niveis[k].emoji}×${cont[k]}`).join("  ")}</p>` : "";
  }

  function htmlListaCrono(p, cor) {
    let cr = 0, hs = 0;
    p.itens.forEach((it) => {
      if (it.status !== "reprovado" && it.category != 5) cr += it.credits;
      hs += it.cel.size;
    });
    const lista = p.itens.map((it) => htmlItemCrono(it, p, cor)).join("");
    const opcoes = htmlOpcoesAdd(p);
    return `<aside class="crono-lista">
          <h3>${esc(p.nome)} <small>${fmt(cr)} cr · ${hs} h/sem</small></h3>
          ${htmlCarga(p)}
          <p class="dica">${S.cronoSel ? `Clique (ou arraste) nas células para marcar/desmarcar horários de <b>${esc(itemSelecionado(p).code)}</b>. Esc para sair.` : "Escolha uma disciplina e clique na grade para definir os horários."}</p>
          <ul>${lista || `<li class="vazio">Nenhuma disciplina.</li>`}</ul>
          ${S.M.ref && p.tipo !== "cursado" ? notaHtml(notaRA20()) : ""}
          <div class="add">
            <input class="campo" list="opcoes-add" id="add-code" aria-label="Adicionar disciplina ao período (código ou nome)" placeholder="Adicionar disciplina (código ou nome)…">
            <datalist id="opcoes-add">${opcoes}</datalist>
            <button type="button" class="btn btn-sm" id="add-btn">Adicionar</button>
          </div>
        </aside>`;
  }

  function htmlGradeCrono(p, cor, { ocup, choques, textoChoques }, item) {
    const linhas = H_FIM - H_INI;
    const celulas = htmlCelulas(ocup, item);
    const blocos = htmlBlocos(p, cor);
    const foraFaixa = p.itens.filter((it) => [...it.cel].some((c) => c % 100 < H_INI || c % 100 >= H_FIM));
    return `<div class="crono-grade-wrap">
          ${choques.length ? `<div class="choques">⚠ Choque de horário: ${Object.entries(textoChoques).map(([k, cs]) => `<b>${esc(k)}</b> (${formataHorarios(new Set(cs)).join(", ")})`).join(" · ")}</div>` : `<div class="choques ok">Sem choques de horário.</div>`}
          ${foraFaixa.length ? `<p class="dica">Fora da faixa ${H_INI}h–${H_FIM}h: ${foraFaixa.map((it) => esc(it.code)).join(", ")}</p>` : ""}
          <div class="crono-grade${S.cronoSel ? " editando" : " buscando"}" role="group" aria-label="Horários da semana: setas movem entre as células, Espaço ou Enter marca" style="--linhas:${linhas}">
            <div class="canto"></div>
            ${DIAS_NOME.map((d, i) => `<div class="dia" style="grid-column:${i + 2}">${d}</div>`).join("")}
            ${celulas}${blocos}
          </div>
        </div>`;
  }

  // Garante um período escolhido entre os planejáveis e devolve esse período (ou undefined)
  function periodoEscolhido(ps) {
    if (!ps.some((p) => p.nome === S.cronoPeriodo)) S.cronoPeriodo = (G.periodosFuturos()[0] || ps[0] || {}).nome || null;
    return S.M.periodos.find((x) => x.nome === S.cronoPeriodo);
  }

  function renderCronograma() {
    const ps = G.periodosPlanejaveis();
    if (!ps.length && !S.perfil) return semPerfil("O cronograma usa os períodos atual e planejados do perfil.");
    const p = periodoEscolhido(ps);
    const topo = htmlTopoCrono(ps, p);
    if (!p) return `<div class="crono">${topo}<p class="dica">Crie um período para começar.</p>${pendenciasSemPeriodo()}</div>`;

    const cor = {};
    p.itens.forEach((it, i) => { cor[it.code] = PALETA[i % PALETA.length]; });
    const item = itemSelecionado(p);
    S.cronoSel = item ? identifica(item, p.nome) : null;

    // ocupação e choques
    const ocupacao = G.regras.horariosChoques.ocupacaoDoPeriodo(p.itens);
    const lista = htmlListaCrono(p, cor);
    const grade = htmlGradeCrono(p, cor, ocupacao, item);

    return `<div class="crono">
      ${topo}
      <div class="crono-corpo">
        ${lista}
        ${grade}
      </div>
      ${p.tipo === "planejado" ? renderPlanejamento(p) : pendenciasSemPeriodo()}
    </div>`;
  }
  let pintura = null;
  const encerraPintura = () => { pintura = null; };
  G.vistas.registra("cronograma", { rotulo: "Cronograma", noFoco: true, render: renderCronograma, aoSair: encerraPintura });
  function adicionaESeleciona(code) {
    // Duplicata recusada: a seleção fica onde está e o aviso diz por quê (N1).
    if (G.itensBrutos(S.cronoPeriodo).some((x) => x.code === code)) return G.anuncia(`${code} já está em ${S.cronoPeriodo}.`);
    S.cronoSel = { periodo: S.cronoPeriodo, alvo: code, reg: null };
    G.adicionaAoPeriodo(S.cronoPeriodo, code);
  }
  function adicionaPorTexto() {
    const v = ($("#add-code").value || "").trim(); if (!v) return;
    let code = v.split(/\s|—/)[0].toUpperCase();
    if (!S.M.info(code)) {
      const q = v.toLowerCase();
      const achado = S.M.grade.find((c) => c.code && c.name.toLowerCase().includes(q)) || S.M.catalogo.find((o) => o.name.toLowerCase().includes(q));
      if (!achado) return alert("Não encontrei essa disciplina no currículo nem no catálogo de optativas.");
      code = achado.code;
    }
    adicionaESeleciona(code);
  }
  function alternaSelecao(controle) {
    const ocorrencia = ocorrenciaDoControle(controle);
    S.cronoSel = selecionada({ alvo: ocorrencia.alvo, ri: ocorrencia.reg }, ocorrencia.periodo) ? null : ocorrencia;
    return render();
  }
  function removeOcorrencia(controle) {
    const ocorrencia = ocorrenciaDoControle(controle), code = controle.dataset.cremove;
    if (confirm(`Remover ${code} de ${ocorrencia.periodo}?`)) G.removeDoPeriodo(ocorrencia.periodo, code, ocorrencia);
  }
  function cliqueCronograma(t) {
    const cp = t.closest("[data-cperiodo]");
    if (cp) { encerraPintura(); S.cronoPeriodo = cp.dataset.cperiodo; save("cronoPeriodo", S.cronoPeriodo); S.cronoSel = null; S.cronoSlot = null; return render(); }
    const cs = t.closest("[data-csel]");
    if (cs) return alternaSelecao(cs);
    const cr = t.closest("[data-cremove]");
    if (cr) return removeOcorrencia(cr);
    if (t.closest("#add-btn")) return adicionaPorTexto();
    return SEGUE;
  }
  function cliquePlanejamento(t) {
    const sa = t.closest("[data-sugadd]");
    if (sa) return adicionaESeleciona(sa.dataset.sugadd);
    const pm = t.closest("[data-pendmover]");
    if (pm) return G.abreMenuMover({ code: pm.dataset.pendmover, de: "", ancora: pm });
    if (t.closest("#slot-limpar")) { S.cronoSlot = null; return render(); }
    if (t.closest("#prop-gerar")) { S.proposta = montaProposta(S.M.periodos.find((x) => x.nome === S.cronoPeriodo)); return render(); }
    if (t.closest("#prop-fechar")) { S.proposta = null; return render(); }
    if (t.closest("#prop-aplicar") && S.proposta) {
      const arr = G.itensBrutos(S.proposta.periodo);
      S.proposta.itens.forEach((x) => { if (!arr.some((y) => y.code === x.code)) arr.push(x.horarios ? { code: x.code, horarios: x.horarios } : { code: x.code }); });
      S.proposta = null; return G.gravaItens(S.cronoPeriodo, arr);
    }
    return SEGUE;
  }
  G.acoes.naCadeia("painel:click", 20, (ev, t) => {
    // cronograma, depois planejamento
    const r = cliqueCronograma(t);
    return r === SEGUE ? cliquePlanejamento(t) : r;
  });
  G.acoes.naCadeia("painel:click", 50, (ev, t) => {
    const ur = t.closest("[data-usaref]");
    if (ur) {
      const ocorrencia = ocorrenciaDoControle(ur);
      return G.usaReferencia(ocorrencia.periodo, ur.dataset.usaref, ocorrencia, true);
    }
    return SEGUE;
  });
  G.acoes.naCadeia("painel:click", 80, (ev, t) => {
    const celula = t.closest(".cel");
    if (celula) { if (ev.detail === 0) ativaCelula(+celula.dataset.cel, false); return; }   // com o mouse, tratado no mousedown
    return SEGUE;
  });

  // Horários: mouse e toque (mousedown, com arrasto) e teclado (Espaço/Enter, que chegam como clique sem detalhe).
  function ativaCelula(c, comArrasto) {
    S.celTab = c;
    const p = S.M.periodos.find((x) => x.nome === S.cronoPeriodo); if (!p) return;
    const it = itemSelecionado(p);
    if (!it) {
      const dono = p.itens.find((it) => it.cel.has(c));
      if (dono) { S.cronoSel = identifica(dono, p.nome); S.cronoSlot = null; }
      else S.cronoSlot = S.cronoSlot === c ? null : c;
      render();
      return;
    }
    const modo = !it.cel.has(c), ocorrencia = identifica(it, p.nome);
    if (comArrasto) pintura = { modo, visitadas: new Set([c]), ocorrencia };
    G.alteraCelula(ocorrencia, c, modo);
  }
  // Destino do foco para cada tecla de navegação (undefined: tecla sem efeito; null: borda da grade)
  function destinoDaTecla(ev, c) {
    const di = Math.floor(c / 100), h = c % 100;
    return {
      ArrowRight: di < DIAS.length - 1 ? c + 100 : null, ArrowLeft: di > 0 ? c - 100 : null,
      ArrowDown: h < H_FIM - 1 ? c + 1 : null, ArrowUp: h > H_INI ? c - 1 : null,
      Home: ev.ctrlKey ? H_INI : di * 0 + h, End: ev.ctrlKey ? (DIAS.length - 1) * 100 + H_FIM - 1 : (DIAS.length - 1) * 100 + h,
    }[ev.key];
  }
  G.acoes.aoLigar(50, () => {
    const painel = $("#painel");
    painel.addEventListener("mousedown", (ev) => {
      encerraPintura();
      const cel = ev.target.closest(".cel"); if (!cel || ev.button !== 0) return;
      ev.preventDefault();
      ativaCelula(+cel.dataset.cel, true);
    });
    // Setas movem o foco entre as células (só uma entra na ordem de Tab); Home/End vão aos extremos da linha.
    painel.addEventListener("keydown", (ev) => {
      const cel = ev.target.closest && ev.target.closest(".cel"); if (!cel) return;
      const destino = destinoDaTecla(ev, +cel.dataset.cel);
      if (destino === undefined) return;
      ev.preventDefault();
      const alvo = destino != null && painel.querySelector(`.cel[data-cel="${destino}"]`);
      if (!alvo) return;
      painel.querySelectorAll('.cel[tabindex="0"]').forEach((x) => { x.tabIndex = -1; });
      alvo.tabIndex = 0; S.celTab = destino; alvo.focus();
    });
  });
  G.acoes.naCadeia("painel:mouseover", 10, (ev) => {
    if (!pintura) return SEGUE;
    if (!(ev.buttons & 1) || !S.cronoSel) { encerraPintura(); return SEGUE; }
    const cel = ev.target.closest(".cel");
    if (!cel) return SEGUE;
    const c = +cel.dataset.cel;
    if (pintura.visitadas.has(c)) return;
    pintura.visitadas.add(c);
    G.alteraCelula(pintura.ocorrencia, c, pintura.modo);
  });
  G.acoes.aoLigar(260, () => {
    document.addEventListener("mouseup", encerraPintura);
    window.addEventListener("blur", encerraPintura);
  });
  G.acoes.aoLigar(300, () => {
    $("#painel").addEventListener("keydown", (ev) => {
      if (ev.target.id === "add-code" && ev.key === "Enter") adicionaPorTexto();
    });
  });
  G.acoes.naCadeia("doc:esc", 30, () => {
    if (S.cronoSel) { S.cronoSel = null; render(); }
  });
})();
