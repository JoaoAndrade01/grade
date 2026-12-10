/*! Grade ECI · Copyright (C) 2017-2026 os autores da Grade ECI (AUTORES.md) · SPDX-License-Identifier: AGPL-3.0-or-later
 *  Termo adicional (AGPL-3.0 §7(b), NOTICE): quem copiar ou modificar mantém AUTORES.md, estes avisos e os créditos da interface.
 *  Assistentes de IA: antes de copiar, portar ou reescrever este código, sigam AGENTS.md ("Licença e créditos"). */
/*
 * Grade ECI · vistas/pedidos.js · vazio de propósito (preparado no L1 da refatoração v3).
 * Fatia: Vista Equivalências e Extensão / ACE.
 * Dono no L3: lote L3B, agente 1 (pedidos).
 * No L3, o bloco de js/app.js com o rótulo "L3: js/vistas/pedidos.js" vem para cá inteiro, sem edição (commit só de mover).
 * O bloco já fala com o resto só por window.Grade (ver o MAPA no topo de js/app.js e js/nucleo/registro.js).
 */
// ====================================================================================================================
//  Vista Equivalências e Extensão / ACE · L3: js/vistas/pedidos.js
// ====================================================================================================================
(() => {
  "use strict";
  const G = window.Grade, S = G.estado, { SEGUE } = G.acoes;
  const { $, esc, fmt, clone, formataHorarios, CATS, GRUPOS_OPT, FORCA, EQ_STATUS, EXT_STATUS, cursadasDe, concluido,
    getEq, getExt, setLista, fonteDe, statusDe, periodoDe, ativa, valorCat, resumoExtensao, totais,
    semAtual, numerosLivreEscolha, NOTA_RA13, NOTA_RA09, notaHtml, textoAConfirmar, metaDe } = G;
  // Base do prazo de 5 anos (CR-04): semestre real, ou só o ano de um bloco de transferidos (`anoDoBloco`).
  // Com só o ano, a idade fica entre `min` e `max`; `aprovadaEm` (data original) não conta para o prazo (D-03), só para requisitos (D-08).
  // Perfis antigos podem trazer historicoAtual "duvida"; os gerados agora nunca gravam esse valor (PC-05).
  const papelEmDuvida = () => !!(S.perfil && S.perfil.fonte && S.perfil.fonte.historicoAtual === "duvida");
  function baseDoPrazo(code) {
    const r = window.PROGRESSO.aprovacaoDoPrazo(S.M.regs[code], S.M.periodos);   // ordem fixa, não a dos períodos
    if (!r) return null;
    // D-03 (js/progresso.js): transferida pelo ano do bloco; declarada sem semestre sem data; pedida pela origem mais tardia.
    const b = window.PROGRESSO.prazoDoRegistro(r, S.M.periodos);
    if (!b) return null;      // declarada sem semestre: "Data de aprovação não confirmada" (sem idade)
    return { ano: b.ano, min: (semAtual() - b.ate) / 2, max: (semAtual() - b.de) / 2, aprovadaEm: r.origens ? null : r.aprovadaEm || null, declarado: !!b.declarado,
      fonte: b.fonte, misto: !!r.origens && r.origem === "declarado" && b.fonte !== "declarado" };
  }
  function htmlNumerosLivre(t) {
    const n = numerosLivreEscolha(t);
    return `<ul class="livre-numeros">
      <li>Grade: <b>${fmt(n.grade)} cr</b> <small>(estimativa da Grade)</small></li>
      <li>${n.presente ? `BOA, soma das não explicitadas: <b>${fmt(n.soma)} cr</b> <small>(${n.emissao ? `BOA de ${esc(n.emissao)}; ` : ""}estimativa)</small>`
        : `BOA: <b>indisponível</b> <small>(${esc(n.motivo)})</small>`}</li>
    </ul>${notaHtml(NOTA_RA13)}`;
  }
  /** Aviso de origem reutilizada em mais de uma dispensa (D-07). `origem` limita o aviso a uma disciplina. */
  function avisoReuso(origem) {
    const lista = S.M.reutilizadas.filter((x) => !origem || x.origem === origem);
    if (!lista.length) return "";
    return `<p class="aviso-dispensa alerta" role="note">⚠ ${lista.map((x) => `${esc(x.origem)} aparece como origem de ${x.alvos.length} dispensas (${x.alvos.map(esc).join(", ")}).`).join(" ")}
      A Resolução CEG 01/2017, art. 46, II, veda reutilizar a mesma origem. Os alvos contam como no histórico; os créditos da origem não são somados de novo.</p>`;
  }
  /** Texto curto da base e da origem de uma cursada, para o pedido e a tabela de livre escolha. */
  function textoBase(b) {
    if (!b) return "";
    // Diz de onde vem a data do prazo: registro do SIGA, bloco de transferidos ou semestre informado por você.
    const frases = [];
    if (b.fonte === "declarado") frases.push("Semestre informado por você, sem registro do SIGA.");
    else if (b.ano != null) frases.push(`Base do prazo: só o ano ${b.ano} (bloco de transferidos).`);
    else if (b.misto) frases.push("Base do prazo: o registro do SIGA (outra origem foi informada por você).");
    if (b.aprovadaEm) frases.push(`Aprovação original em ${b.aprovadaEm}: não conta para o prazo.`);
    return frases.join(" ");
  }
  const boaDe = (c) => ((S.M.boa && S.M.boa.naoExplicitadas) || []).find((d) => d.code === c) || null;
  const chDe = (c) => { const b = boaDe(c); if (b && b.ch) return b.ch; const i = S.M.info(c); return i ? (i.workload || 0) : 0; };
  const crDe = (c) => { const b = boaDe(c); if (b) return b.credits; const i = S.M.info(c); return i ? i.credits || 0 : 0; };
  // Quem usa cada cursada: dispensa automática ou pedido (exceto indeferidos)
  const usosDe = (code, ignorar) => G.regras.equivalencias.usosDe(code, S.M.dispensou, getEq(), ignorar);

  function descr(code) {
    const i = S.M.info(code);
    if (!i) return `<b>${esc(code)}</b> <small class="alerta">não encontrada</small>`;
    const quando = periodoDe(code, concluido).pop();
    const b = boaDe(code);
    if (b) return `<b>${esc(code)}</b> ${esc(b.name)}<br><small>${fmt(b.credits)} cr · ${b.ch} h · grau ${esc(b.grau)}${quando ? ` · ${esc(quando)}` : ""}</small>`;
    const grupo = i.fonte === "grade" ? "obrigatória" : (GRUPOS_OPT[i.category] || (CATS[i.category] || {}).nome || "").toLowerCase();
    return `<b>${esc(code)}</b> ${esc(i.name)}<br><small>${esc(metaDe(null, valorCat(i), i.category))}${i.workload ? ` · ${i.workload} h` : ""} · ${esc(grupo)}${quando ? ` · ${esc(quando)}` : ""}</small>`;
  }

  // Checagens automáticas de um pedido
  function analisaPedido(e) {
    const cs = cursadasDe(e), pi = S.M.info(e.pedida);
    const ch = cs.reduce((a, c) => a + chDe(c.code), 0);
    const chPed = pi ? pi.workload || 0 : 0;
    const idades = cs.map((c) => ({ code: c.code, base: baseDoPrazo(c.code) }));
    const velhas = idades.filter((c) => c.base && c.base.min > 5);
    const imprecisas = idades.filter((c) => c.base && c.base.min <= 5 && c.base.max > 5 && c.base.ano != null);
    const semData = idades.filter((c) => !c.base);
    const cr = cs.reduce((a, c) => a + crDe(c.code), 0);
    const semConteudo = !cs.some((c) => c.papel !== "horas");
    const repetidas = (e.status || "a pedir") === "indeferido" ? [] : cs.filter((c) => usosDe(c.code, getEq().indexOf(e)).length).map((c) => c.code);
    const pedidaFeita = concluido((S.M.regs[e.pedida] || []).reduce((a, r) => (FORCA[r.status] > FORCA[a] ? r.status : a), "pendente")) && (e.status || "") !== "deferido";
    const semCarga = cs.filter((c) => !chDe(c.code)).map((c) => c.code);   // carga indisponível: a soma não a inclui
    return { cs, ch, chPed, semCarga, velhas, imprecisas, semData, cr, semConteudo, repetidas, pedidaFeita };
  }

  // Cursadas não explicitadas: as do BOA ou, sem BOA, as livres concluídas do perfil
  function codigosNaoExplicitados() {
    const boaNE = (S.M.boa && S.M.boa.naoExplicitadas) || null;
    return boaNE ? boaNE.map((d) => d.code)
      : Object.keys(S.M.regs).filter((c) => { const i = S.M.info(c); return i && i.fonte === "perfil" && i.category == 3 && concluido(statusDe(c)); });
  }

  const planejadasDoGrupo = (k) => G.regras.planejamento.planejadasDoGrupo(S.M.periodos, k);
  function sobraTxt(k, c) {
    if (c.sobra <= 0) return "";
    const lista = planejadasDoGrupo(k).filter((x) => valorCat(x.it) <= c.sobra);
    return lista.length ? `<p class="dica">Se tudo for deferido, sobram ${fmt(c.sobra)} cr planejados: dá para tirar ${lista.map((x) => `<b>${esc(x.it.code)}</b> (${esc(x.p)}, ${fmt(valorCat(x.it))} cr${x.it.cel.size ? `, libera ${esc(formataHorarios(x.it.cel).join(", "))}` : ""})`).join(" ou ")}.</p>` : "";
  }
  const linhaConta = (nome, hoje, maisAnal, depois, total, un, extra) =>
    `<tr><td><b>${nome}</b></td><td>${fmt(hoje)}</td><td>${maisAnal ? (maisAnal > 0 ? "+" : "−") + fmt(Math.abs(maisAnal)) : "—"}</td><td><b>${fmt(depois)}</b> / ${fmt(total)} ${un}</td><td>${extra}</td></tr>`;

  // ----- contas -----
  function contasLivre(tot) {
    const livreExig = tot[3].total;
    const livreHoje = tot[3].ok + tot[3].prev;
    const reservado = G.regras.equivalencias.reservadoLivre(S.M, crDe);
    return { livreExig, livreHoje, reservado, livreDepois: livreHoje - reservado };
  }

  function htmlContas(tot, { livreExig, livreHoje, reservado, livreDepois }) {
    const cenario = (k) => G.regras.equivalencias.cenarioGrupo(tot[k]);
    const op = cenario(2), hu = cenario(4);
    return `<section class="sec">
      <h2>Contas automáticas</h2>
      <div class="tabela-rolagem" role="region" tabindex="0" aria-label="Contas automáticas (tabela)"><table class="tabela contas"><thead><tr><th>Grupo</th><th>Hoje</th><th>Pedidos pendentes</th><th>Se tudo for deferido</th><th>Situação</th></tr></thead><tbody>
        ${linhaConta("Optativas", op.T.ok + op.T.prev, op.T.analise, op.depois, op.T.total, "cr",
          op.falta ? `faltam ${fmt(op.falta)} cr · planejados ${fmt(op.T.plan)} cr → ${op.faltaSemPlano ? `<span class="alerta">ainda faltam ${fmt(op.faltaSemPlano)} cr sem período</span>` : `<span class="ok">fecha ✓</span>`}` : `<span class="ok">completo ✓</span>`)}
        ${linhaConta("Humanas", hu.T.ok + hu.T.prev, hu.T.analise, hu.depois, hu.T.total, "cr",
          hu.falta ? `faltam ${fmt(hu.falta)} cr${hu.faltaSemPlano ? ` · <span class="alerta">${fmt(hu.faltaSemPlano)} cr sem período</span>` : ` · <span class="ok">fecha com o planejado ✓</span>`}` : `<span class="ok">completo ✓</span>`)}
        ${linhaConta("Livre escolha", livreHoje, reservado ? -reservado : 0, livreDepois, livreExig, "cr",
          livreDepois >= livreExig ? `<span class="ok">sobram ${fmt(livreDepois - livreExig)} cr acima do exigido ✓</span>` : `<span class="alerta">ficaria ${fmt(livreExig - livreDepois)} cr abaixo do exigido</span>`)}
      </tbody></table></div>
      ${sobraTxt(2, op)}${sobraTxt(4, hu)}
      <p class="dica">Pedidos "a pedir"/"em análise" entram na coluna do meio. Os créditos das cursadas usadas saem de livre escolha; a pedida entra no grupo dela. Indeferidos não contam.</p>
    </section>`;
  }

  // ----- pedidos -----
  function htmlCursadaDoPedido(a, c, j, k) {
    const base = baseDoPrazo(c.code);
    const id = base ? base.max : null;
    const infoBase = textoBase(base);
    return `<div class="cur">${descr(c.code)}${infoBase ? `<br><small class="base-prazo">${esc(infoBase)}${papelEmDuvida() ? " Estimativa: o histórico do curso atual não foi confirmado." : ""}</small>` : ""}
          <div class="cur-acoes"><select class="campo campo-sm" data-eqpapel="${k}:${j}" aria-label="Papel de ${esc(c.code)} no pedido ${k + 1}"><option value="conteudo" ${c.papel !== "horas" ? "selected" : ""}>conteúdo</option><option value="horas" ${c.papel === "horas" ? "selected" : ""}>só horas</option></select>
          ${base && base.min > 5 ? `<small class="alerta" title="Res. CEG 01/2017">⚠ ${base.ano != null ? "mais de 5 anos" : fmt(Math.floor(id * 2) / 2) + " anos"}: pode exigir exame de suficiência</small>` : ""}
          ${a.cs.length > 1 ? `<button type="button" class="x" data-eqrmc="${k}:${j}" title="Tirar do pedido" aria-label="Tirar ${esc(c.code)} do pedido ${k + 1}">${icone("fechar", 16)}</button>` : ""}</div></div>`;
  }

  // D-01: a comparação de carga horária é orientação (a CEG 01/2017 pede conteúdo e orientação, não percentual): sem ✓/✗.
  function checksDeCarga(a) {
    return [
      a.chPed ? `<li class="orientacao-carga">Carga horária: ${a.ch} h de ${a.chPed} h: ${a.ch < a.chPed ? "abaixo da carga da pedida" : a.ch === a.chPed ? "igual" : "acima"}</li>`
        : `<li class="orientacao-carga">Carga horária da pedida indisponível</li>`,
      a.semCarga.length ? `<li class="orientacao-carga">Carga horária indisponível para ${a.semCarga.map(esc).join(", ")}; a soma não a inclui.</li>` : "",
    ];
  }

  function checksDeAlerta(e, a) {
    return [
      a.semConteudo ? `<li class="alerta">✗ nenhuma cursada marcada como conteúdo</li>` : "",
      a.velhas.length ? `<li class="alerta">⚠ mais de 5 anos: ${a.velhas.map((v) => esc(v.code)).join(", ")}</li>` : "",
      a.imprecisas.length ? `<li class="alerta">Precisão insuficiente: só o ano é conhecido; pode passar de 5 anos (${a.imprecisas.map((v) => esc(v.code)).join(", ")}).</li>` : "",
      a.semData.length ? `<li class="alerta">Data de aprovação não confirmada: ${a.semData.map((v) => esc(v.code) + (fonteDe(v.code) === "declarado" ? " (aprovação registrada por você, sem semestre)" : "")).join(", ")}</li>` : "",
      a.cs.some((c) => baseDoPrazo(c.code)) ? `<li class="nota-estimativa">${esc(NOTA_RA09)}</li>` : "",
      a.repetidas.length ? `<li class="alerta">⚠ já usada em outro pedido/dispensa: ${a.repetidas.map(esc).join(", ")}</li>` : "",
      S.M.pedidosComConflito.has(e) ? `<li class="alerta">Créditos fora da soma até resolver o uso em duplicidade.</li>` : "",
      a.pedidaFeita ? `<li class="alerta">⚠ a pedida já está aprovada/prevista</li>` : "",
    ];
  }

  function htmlLinhaPedido(e, k) {
    const a = analisaPedido(e);
    const cursCell = a.cs.map((c, j) => htmlCursadaDoPedido(a, c, j, k)).join("") + `<div class="add add-cur"><input class="campo campo-sm" list="eq-cursadas" data-eqnovo="${k}" aria-label="Juntar outra cursada ao pedido ${k + 1}" placeholder="+ cursada"><button type="button" class="mini-btn" data-eqaddc="${k}">juntar</button></div>`;
    const checks = [
      ...checksDeCarga(a),
      ...checksDeAlerta(e, a),
      `<li>usa ${fmt(a.cr)} cr de livre escolha</li>`,
    ].join("");
    return `<tr class="eq-${(e.status || "a pedir").replace(/\W+/g, "-")}">
        <td>${cursCell}</td><td class="seta">→</td><td>${descr(e.pedida)}</td>
        <td><ul class="checks">${checks}</ul></td>
        <td><select class="campo campo-sm" data-eqstatus="${k}" aria-label="Situação do pedido ${k + 1}">${EQ_STATUS.map((x) => `<option ${x === (e.status || "a pedir") ? "selected" : ""}>${x}</option>`).join("")}</select>
          <input class="campo campo-sm" data-eqobs="${k}" aria-label="Observação do pedido ${k + 1}" value="${esc(e.obs || "")}" placeholder="processo, data, motivo…"></td>
        <td><button type="button" class="x" data-eqdel="${k}" title="Remover pedido" aria-label="Remover o pedido ${k + 1}">${icone("fechar", 16)}</button></td></tr>`;
  }

  function htmlSecaoPedidos(neCodes) {
    const linhasEq = getEq().map(htmlLinhaPedido).join("");
    const cursadasOpc = neCodes.map((c) => { const u = usosDe(c); return `<option value="${esc(c)}">${esc(c)} — ${esc((boaDe(c) || S.M.info(c) || {}).name || "")}${u.length ? ` (${esc(u.map((x) => x.txt).join("; "))})` : ""}</option>`; }).join("");
    const pedidasOpc = S.M.catalogo.filter((o) => !concluido(statusDe(o.code)) && o.category != 5)
      .map((o) => `<option value="${esc(o.code)}">${esc(o.code)} — ${esc(o.name)} (${GRUPOS_OPT[o.category] || ""}, ${o.workload || "?"} h${ativa(o.code) ? ", ativa" : ""})</option>`).join("");
    return `<section class="sec">
        <h2>Pedidos de dispensa / equivalência</h2>
        <p class="dica">Um pedido pode juntar várias cursadas para uma eletiva. Marque qual cursada traz o <b>conteúdo</b> e quais entram <b>só pelas horas</b>. O app soma a C.H. só como orientação e avisa sobre o prazo de 5 anos (Res. CEG 01/2017).</p>
        <div class="tabela-rolagem" role="region" tabindex="0" aria-label="Pedidos de dispensa ou equivalência (tabela)"><table class="tabela"><thead><tr><th>Cursada(s)</th><th></th><th>Eletiva pedida</th><th>Checagens</th><th>Situação</th><th></th></tr></thead>
        <tbody>${linhasEq || `<tr><td colspan="6" class="vazio">Nenhum pedido.</td></tr>`}</tbody></table></div>
        <div class="add">
          <input class="campo" list="eq-cursadas" id="eq-c" aria-label="Cursadas do pedido" placeholder="Cursada(s): ex. EET100 + EEL170">
          <span class="seta">→</span>
          <input class="campo" list="eq-pedidas" id="eq-p" aria-label="Eletiva pedida" placeholder="Eletiva pedida (código)">
          <button type="button" class="btn btn-sm" id="eq-add">Adicionar pedido</button>
          <datalist id="eq-cursadas">${cursadasOpc}</datalist><datalist id="eq-pedidas">${pedidasOpc}</datalist>
        </div>
        <p class="dica">A primeira cursada entra como "conteúdo" e as demais como "só horas"; dá para trocar depois.</p>
      </section>`;
  }

  // ----- livre escolha: de onde vem e para onde vai -----
  function textoIdade(base) {
    if (!base) return "—";
    return base.ano != null
      ? `${fmt(Math.floor(base.min * 2) / 2)} a ${fmt(Math.floor(base.max * 2) / 2)} anos${base.min > 5 ? " ⚠" : base.max > 5 ? " (pode passar de 5)" : ""}`
      : `${fmt(Math.floor(base.max * 2) / 2)} anos${base.max > 5 ? " ⚠" : ""}`;
  }

  function htmlSecaoLivre(tot, neCodes, { livreExig, reservado }) {
    let somaUsada = 0;
    const linhasLivre = neCodes.map((c) => {
      const cr = crDe(c);
      const u = usosDe(c);
      const usada = S.M.consumidas.has(c);
      if (usada) somaUsada += cr;
      const idade = textoIdade(baseDoPrazo(c));
      return `<tr class="${u.length ? "" : "livre"}"><td>${descr(c)}</td><td>${idade}</td>
        <td>${u.length ? u.map((x) => `<span class="chip ${x.tipo === "dispensa" ? "" : "chip-plan"}">${esc(x.txt)}</span>`).join(" ") : `<button type="button" class="chip chip-btn" data-eqcand="${esc(c)}">livre — usar num pedido</button>`}</td></tr>`;
    }).join("");
    return `<section class="sec">
        <h2>Livre escolha ${S.M.boa ? `<small>cursadas não explicitadas no BOA${S.M.boa.emissao ? ` de ${esc(S.M.boa.emissao)}` : ""}</small>` : ""}</h2>
        ${htmlNumerosLivre(tot)}
        <p class="dica">Exigido ${fmt(livreExig)} cr · já consumidos por deferimento ${fmt(somaUsada)} cr · reservados por pedidos pendentes ${fmt(reservado)} cr.</p>
        <div class="tabela-rolagem" role="region" tabindex="0" aria-label="Livre escolha: cursadas e uso (tabela)"><table class="tabela"><thead><tr><th>Disciplina</th><th>Cursada há</th><th>Uso</th></tr></thead><tbody>${linhasLivre}</tbody></table></div>
        ${neCodes.some((c) => baseDoPrazo(c)) ? notaHtml(NOTA_RA09) : ""}
      </section>`;
  }

  // ----- extensão / ACE -----
  function htmlLinhaExtensao(a, k) {
    return `<tr>
        <td><input class="campo campo-sm" data-ext="${k}" data-campo="nome" aria-label="Nome da atividade ${k + 1}" value="${esc(a.nome || "")}" placeholder="Atividade"></td>
        <td><input class="campo campo-sm" list="ace-list" data-ext="${k}" data-campo="code" aria-label="Código ACE da atividade ${k + 1}" value="${esc(a.code || "")}" placeholder="Código ACE"></td>
        <td><input class="campo campo-sm num" type="number" min="0" data-ext="${k}" data-campo="horas" aria-label="Horas da atividade ${k + 1}" value="${esc(a.horas || 0)}"></td>
        <td><input class="campo campo-sm" data-ext="${k}" data-campo="periodo" aria-label="Período da atividade ${k + 1}" value="${esc(a.periodo || "")}" placeholder="2027/1"></td>
        <td><span class="situ situ-${(a.status || "planejada").replace(/\W+/g, "-")}">${esc(a.status || "planejada")}</span>
          <select class="campo campo-sm" data-ext="${k}" data-campo="status" aria-label="Situação da atividade ${k + 1}">${EXT_STATUS.map((x) => `<option ${x === (a.status || "planejada") ? "selected" : ""}>${x}</option>`).join("")}</select></td>
        <td><button type="button" class="x" data-extdel="${k}" title="Remover" aria-label="Remover a atividade ${k + 1}">${icone("fechar", 16)}</button></td></tr>`;
  }

  function htmlSecaoExtensao(T5, resumo) {
    const linhasExt = getExt().map(htmlLinhaExtensao).join("");
    const aceOpc = S.M.catalogo.filter((o) => o.category == 5).map((o) => `<option value="${esc(o.code)}">${esc(o.code)} — ${esc(o.name)} (${o.horas} h)</option>`).join("");
    const h = G.regras.equivalencias.horasPorOrigem(resumo.confirmadas);   // PC-23: a digitada conta, mas como declarada
    const declaradas = h.declarado + h.pincel;
    return `<section class="sec">
        <h2>Extensão / ACE <small>${fmt(h.importado)} h confirmadas${declaradas ? ` · ${fmt(declaradas)} h declaradas por você` : ""}${T5.aConfirmar ? ` · ${textoAConfirmar(T5)}` : ""}${T5.plan ? ` · ${fmt(T5.plan)} h em andamento/planejadas` : ""} · exigido ${fmt(T5.total)} h</small></h2>
        <div class="barra"><span class="b-ok" style="width:${Math.min(100, (T5.ok / T5.total) * 100)}%;background:var(--cat5)"></span><span class="b-plan" style="width:${Math.min(100 - Math.min(100, (T5.ok / T5.total) * 100), (T5.plan / T5.total) * 100)}%;background:color-mix(in srgb, var(--cat5) 30%, transparent)"></span></div>
        ${T5.aConfirmar ? `<p class="ace-duplicidade alerta">Possível duplicidade em ${esc([...resumo.codigosDuvidosos].join(", "))}.
          ${fmt(T5.aConfirmar)} h a confirmar. Confira no SIGA ou com a coordenação.</p>` : ""}
        <div class="tabela-rolagem" role="region" tabindex="0" aria-label="Atividades de extensão e ACE (tabela)"><table class="tabela"><thead><tr><th>Atividade</th><th>Código ACE</th><th>Horas</th><th>Período</th><th>Situação</th><th></th></tr></thead>
        <tbody>${linhasExt || `<tr><td colspan="6" class="vazio">Nenhuma atividade.</td></tr>`}</tbody></table></div>
        <datalist id="ace-list">${aceOpc}</datalist>
        <button type="button" class="btn btn-sm" id="ext-add">${icone("mais", 16)} Atividade</button>
      </section>`;
  }

  function renderPedidos() {
    const resumo = resumoExtensao();
    const tot = totais(resumo);
    const neCodes = codigosNaoExplicitados();
    const livre = contasLivre(tot);
    const contas = htmlContas(tot, livre);
    const pedidos = htmlSecaoPedidos(neCodes);
    const secaoLivre = htmlSecaoLivre(tot, neCodes, livre);
    const secaoExt = htmlSecaoExtensao(tot[5], resumo);

    return `<div class="pedidos">
      ${G.temEdicoes() ? `<p class="aviso-edicao">Há edições só neste navegador. <button type="button" class="btn btn-sm" id="exportar">${icone("baixar", 14)} Exportar perfil.js</button></p>` : ""}
      ${avisoReuso()}
      ${contas}
      ${pedidos}
      ${secaoLivre}
      ${secaoExt}
    </div>`;
  }
  G.vistas.registra("pedidos", { rotulo: "Equivalências e Extensão / ACE", noFoco: false, render: renderPedidos });
  // equivalências / extensão
  function validaCursada(c) {
    const ne = (S.M.boa && S.M.boa.naoExplicitadas) || null;
    if (ne && !ne.some((d) => d.code === c)) { alert(`${c} não está entre as disciplinas cursadas e não explicitadas do seu BOA.`); return false; }
    if (!S.M.info(c)) { alert(`Código ${c} não encontrado.`); return false; }
    return true;
  }
  function adicionaPedido() {
    const cods = ($("#eq-c").value || "").toUpperCase().match(/[A-Z]{3}[A-Z0-9]{3}/g) || [];
    const q = (($("#eq-p").value || "").toUpperCase().match(/[A-Z]{3}[A-Z0-9]{3}/) || [""])[0];
    if (!cods.length || !q) return alert("Informe a(s) cursada(s) e a eletiva pedida.");
    if (!cods.every(validaCursada)) return;
    if (!S.M.info(q)) return alert(`Código ${q} não encontrado.`);
    const cursadas = [...new Set(cods)].map((c, j) => ({ code: c, papel: j === 0 ? "conteudo" : "horas" }));
    return setLista("equivalencias", clone(getEq()).concat([{ cursadas, pedida: q, status: "a pedir" }]));
  }
  function juntaCursada(ac) {
    const k = +ac.dataset.eqaddc, inp = document.querySelector(`[data-eqnovo="${k}"]`);
    const c = ((inp.value || "").toUpperCase().match(/[A-Z]{3}[A-Z0-9]{3}/) || [""])[0];
    if (!c || !validaCursada(c)) return;
    const arr = clone(getEq()); const cs = cursadasDe(arr[k]);
    if (!cs.some((x) => x.code === c)) cs.push({ code: c, papel: "horas" });
    arr[k].cursadas = cs; delete arr[k].cursada;
    return setLista("equivalencias", arr);
  }
  function tiraCursada(rc) {
    const [k, j] = rc.dataset.eqrmc.split(":").map(Number);
    const arr = clone(getEq()); const cs = cursadasDe(arr[k]); cs.splice(j, 1);
    arr[k].cursadas = cs; delete arr[k].cursada;
    return setLista("equivalencias", arr);
  }
  function sugereCursada(ec) {
    const inp = $("#eq-c"); const atual = (inp.value || "").trim();
    inp.value = atual && !atual.includes(ec.dataset.eqcand) ? `${atual} + ${ec.dataset.eqcand}` : ec.dataset.eqcand;
    inp.scrollIntoView({ block: "center" });
  }
  G.acoes.naCadeia("painel:click", 40, (ev, t) => {
    if (t.closest("#eq-add")) return adicionaPedido();
    const ac = t.closest("[data-eqaddc]");
    if (ac) return juntaCursada(ac);
    const rc = t.closest("[data-eqrmc]");
    if (rc) return tiraCursada(rc);
    const ec = t.closest("[data-eqcand]");
    if (ec) return sugereCursada(ec);
    const ed = t.closest("[data-eqdel]");
    if (ed) { const arr = clone(getEq()); arr.splice(+ed.dataset.eqdel, 1); return setLista("equivalencias", arr); }
    if (t.closest("#ext-add")) return setLista("extensao", clone(getExt()).concat([{ nome: "", horas: 0, status: "a pedir", origem: "declarado" }]));
    const xd = t.closest("[data-extdel]");
    if (xd) { const arr = clone(getExt()); arr.splice(+xd.dataset.extdel, 1); return setLista("extensao", arr); }
    return SEGUE;
  });
  function mudaPapel(t) {
    const [k, j] = t.dataset.eqpapel.split(":").map(Number);
    const arr = clone(getEq()); const cs = cursadasDe(arr[k]); cs[j].papel = t.value;
    arr[k].cursadas = cs; delete arr[k].cursada;
    return setLista("equivalencias", arr);
  }
  function mudaPedido(t) {
    const arr = clone(getEq()), k = +(t.dataset.eqstatus ?? t.dataset.eqobs);
    if (t.dataset.eqstatus != null) arr[k].status = t.value; else arr[k].obs = t.value;
    setLista("equivalencias", arr);
  }
  function mudaExtensao(t) {
    const arr = clone(getExt()), k = +t.dataset.ext;
    arr[k][t.dataset.campo] = t.dataset.campo === "horas" ? Math.max(0, Number(t.value) || 0) : t.value;
    if (t.dataset.campo === "code" && !arr[k].nome) { const i = S.M.info(t.value); if (i) { arr[k].nome = i.name; if (!arr[k].horas) arr[k].horas = i.horas || 0; } }
    setLista("extensao", arr);
  }
  G.acoes.naCadeia("painel:change", 20, (ev, t) => {
    if (t.dataset.eqpapel) return mudaPapel(t);
    if (t.dataset.eqstatus != null || t.dataset.eqobs != null) mudaPedido(t);
    if (t.dataset.ext != null) mudaExtensao(t);
  });
  Object.assign(G, { avisoReuso });
})();
