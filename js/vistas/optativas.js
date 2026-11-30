/*
 * Grade ECI · vistas/optativas.js · vazio de propósito (preparado no L1 da refatoração v3).
 * Fatia: Vista Optativas.
 * Dono no L3: lote L3A, agente 3 (optativas).
 * No L3, o bloco de js/app.js com o rótulo "L3: js/vistas/optativas.js" vem para cá inteiro, sem edição (commit só de mover).
 * O bloco já fala com o resto só por window.Grade (ver o MAPA no topo de js/app.js e js/nucleo/registro.js).
 */

// ====================================================================================================================
//  Vista Optativas · L3: js/vistas/optativas.js
// ====================================================================================================================
(() => {
  "use strict";
  const G = window.Grade, S = G.estado, { SEGUE } = G.acoes;
  const { $, esc, fmt, rotulo, anuncia, CATS, GRUPOS_OPT, ICONE_GRUPO, ROTULO, cursadasDe, concluido, emCurso, save,
    statusDe, periodoDe, faltamHoje, paridade, ofertaDe, seloGuia, textoPresenca, paridadesOferta, ativa, chocaCom,
    valorCat, totais, notaRA20, metaDe, botaoAceso, render } = G;

  // ---------- Vista: Optativas ----------
  function situacaoOpt(i) {
    const s = statusDe(i.code);
    if (concluido(s)) return { cls: "feita", txt: `${ROTULO[s]}${periodoDe(i.code, concluido).length ? " em " + periodoDe(i.code, concluido).pop() : ""}` };
    if (emCurso(s)) return { cls: "plan", txt: `${ROTULO[s]} em ${periodoDe(i.code, emCurso).pop()}` };
    if (s === "analise") { const e = S.M.pendEq[i.code]; return { cls: "plan", txt: `Equivalência ${e.status || "a pedir"} (com ${cursadasDe(e).map((c) => c.code).join(" + ")})` }; }
    const f = faltamHoje(i);
    if (!f.length) return { cls: "livre", txt: "Liberada" };
    const futuros = f.filter((r) => emCurso(statusDe(r)));
    if (futuros.length === f.length) return { cls: "breve", txt: `Libera após ${f.map((r) => `${r} (${periodoDe(r, emCurso).pop()})`).join(", ")}` };
    return { cls: "bloq", txt: `Falta ${f.join(", ")}` };
  }

  function renderOptativas() {
    if (!S.M.catalogo.length) return `<div class="sem-perfil"><h2>Sem catálogo de optativas</h2><p>Inclua <code>js/optativas.js</code> com <code>window.optativas[${S.M.cursoId}]</code>.</p></div>`;
    const tot = totais();
    const lista = S.M.catalogo.filter((o) => (o.category || 2) == S.filtros.grupo);
    const prefixos = [...new Set(lista.map((o) => o.code.slice(0, 3)))].sort();
    const q = S.filtros.busca.trim().toLowerCase();
    const futuros = G.periodosFuturos();
    if (!futuros.some((p) => p.nome === S.filtros.alvo)) S.filtros.alvo = futuros.length ? futuros[0].nome : "";
    const alvo = S.filtros.alvo;
    const encaixe = (code) => {
      const of = ofertaDe(code, alvo);
      if (!of) return { of: null };
      return { of, choques: chocaCom(of, alvo, code) };
    };
    const itens = lista.map((o) => S.M.info(o.code)).filter((i) => {
      if (S.filtros.prefixo && !i.code.startsWith(S.filtros.prefixo)) return false;
      if (S.filtros.ativas && S.M.ref && !ativa(i.code) && !concluido(statusDe(i.code)) && !emCurso(statusDe(i.code))) return false;
      if (q && !(i.name.toLowerCase().includes(q) || i.code.toLowerCase().includes(q))) return false;
      const s = statusDe(i.code);
      if (S.filtros.ocultarFeitas && concluido(s)) return false;
      if (S.filtros.liberadas && !concluido(s) && !emCurso(s) && faltamHoje(i).length) return false;
      if (S.filtros.cabe && alvo) { const e = encaixe(i.code); if (!e.of || e.choques.length) return false; }
      return true;
    });
    // "Todas acesas" só tira o esmaecimento das inativas: habilitado quando há uma inativa na lista (inclusive as
    // cursadas e planejadas que "só ativas" mantém); desabilitado, a preferência fica guardada.
    const temInativa = !!S.M.ref && itens.some((i) => !paridadesOferta(i.code).length);
    // Filtros: botões que acendem. Indisponível, o botão fica com aria-disabled e o motivo em texto (anunciado ao clicar);
    // a preferência salva continua e o aria-pressed a acompanha.
    const filtroOpt = (k, ic, txt, motivo = "", dica = txt) => motivo
      ? `<button type="button" class="ctl aceso" data-fcheck="${k}" aria-pressed="${!!S.filtros[k]}" aria-disabled="true" aria-describedby="fmotivo-${k}" title="${esc(dica)}">${rotulo(icone(ic, 16), txt)}</button><span class="sr" id="fmotivo-${k}">${esc(motivo)}</span>`
      : botaoAceso(`data-fcheck="${k}"`, S.filtros[k], ic, txt, dica);
    const T = tot[S.filtros.grupo] || tot[2];
    const resumoPlan = futuros.map((p) => {
      const v = p.itens.filter((it) => it.category == S.filtros.grupo).reduce((a, it) => a + (S.filtros.grupo == 5 ? it.horas || 0 : it.credits), 0);
      return `<span class="chip chip-plan">${esc(p.nome)}: ${fmt(v)} ${CATS[S.filtros.grupo].un}</span>`;
    }).join("");

    const cards = itens.map((i) => {
      const sit = situacaoOpt(i);
      const s = statusDe(i.code);
      const acoes = futuros.map((p) => {
        const dentro = p.itens.some((it) => it.alvo === i.code);
        return `<button type="button" class="mini-btn${dentro ? " on" : ""}" data-plan="${esc(p.nome)}" data-pcode="${esc(i.code)}" title="${dentro ? "Remover de" : "Planejar em"} ${esc(p.nome)}">${icone(dentro ? "check" : "mais", 14)} ${esc(p.nome)}</button>`;
      }).join("");
      const pars = paridadesOferta(i.code);
      const selo = S.M.ref ? (pars.length
        ? `<span class="selo ativa" title="Tem turma na referência (Notion)">ativa · ${pars.map((x) => (x === "impar" ? "/1" : "/2")).join(" ")}</span>`
        : `<span class="selo inativa" title="Sem turma na referência (Notion)">inativa</span>`) : "";
      return `<div class="opt s-${s} opt-${sit.cls}${S.M.ref && !pars.length ? " opt-inativa" : ""}" data-code="${esc(i.code)}">
        <button type="button" class="opt-corpo" data-abrir="${esc(i.code)}">
          <span class="nome">${esc(i.name)}${selo}</span>
          <span class="meta">${seloGuia(i.code)} ${esc(metaDe(i.code, valorCat(i), i.category))}${i.workload && i.category != 5 ? ` · ${i.workload} h` : ""}${textoPresenca(i.code) ? " · " + esc(textoPresenca(i.code)) : ""}</span>
          <span class="sit">${esc(sit.txt)}</span>
          ${alvo && !concluido(s) ? (() => {
            const e = encaixe(i.code);
            if (!e.of) return `<span class="hor sem">sem turma de referência em ${esc(alvo)}</span>`;
            return `<span class="hor ${e.choques.length ? "choca" : "cabe"}">${icone("relogio", 13)} ${esc(e.of.join(", "))} · ${e.choques.length ? "choca com " + esc(e.choques.join(", ")) : "cabe em " + esc(alvo)}</span>`;
          })() : ""}
        </button>
        ${concluido(s) ? "" : `<div class="opt-acoes">${acoes}</div>`}
      </div>`;
    }).join("");

    return `<div class="optativas${S.M.ref && S.filtros.acesas ? " acesas" : ""}">
      <div class="filtros">
        <div class="seg seg-sm" role="group" aria-label="Grupo de optativas">${Object.entries(GRUPOS_OPT).map(([k, n]) => `<button type="button" class="ctl" data-fgrupo="${k}" aria-pressed="${S.filtros.grupo == k}" title="${n}">${rotulo(icone(ICONE_GRUPO[k], 16), n)}</button>`).join("")}</div>
        <input type="search" class="campo busca" id="busca-opt" aria-label="Buscar optativas por nome ou código" placeholder="Buscar por nome ou código…" value="${esc(S.filtros.busca)}">
        ${S.M.ref ? filtroOpt("ativas", "raio", "Só ativas") : ""}
        ${filtroOpt("liberadas", "cadeado-aberto", "Só liberadas")}
        ${filtroOpt("ocultarFeitas", "lista-x", "Ocultar cursadas")}
        ${futuros.length ? `<label class="check ctl" title="Horários de ${esc(alvo)}">${rotulo(icone("relogio", 16), "Horários de")}
          <select class="campo campo-sm" data-falvo>${futuros.map((p) => `<option ${p.nome === alvo ? "selected" : ""}>${esc(p.nome)}</option>`).join("")}</select></label>
          ${filtroOpt("cabe", "calendario-check", `Só as que cabem em ${esc(alvo)}`)}` : ""}
        ${S.M.ref ? filtroOpt("acesas", "eci", "Todas acesas", temInativa ? "" : "Nenhuma optativa inativa na lista.",
          temInativa ? "Todas acesas: tira o esmaecimento das optativas inativas" : "Todas acesas: nenhuma optativa inativa na lista") : ""}
      </div>
      <div class="chips prefixos">
        <button type="button" class="chip chip-btn${!S.filtros.prefixo ? " on" : ""}" data-fprefixo="">todas</button>
        ${prefixos.map((p) => `<button type="button" class="chip chip-btn${S.filtros.prefixo === p ? " on" : ""}" data-fprefixo="${p}">${p}</button>`).join("")}
      </div>
      <p class="resumo-opt"><b>${CATS[S.filtros.grupo].nome}:</b> ${fmt(T.ok)}${T.prev ? ` +${fmt(T.prev)} previstos` : ""} de ${fmt(T.total)} ${CATS[S.filtros.grupo].un} · faltam ${fmt(Math.max(0, T.total - T.ok - T.prev - T.plan - T.analise))} sem período${T.analise ? ` · ${fmt(T.analise)} ${CATS[S.filtros.grupo].un} em análise` : ""} ${resumoPlan}
        <span class="dica">${itens.length} de ${lista.length} disciplinas</span></p>
      ${futuros.length ? "" : `<p class="dica">Crie um período planejado (na aba Cronograma) para poder planejar optativas.</p>`}
      <div class="opt-grid">${cards || `<p class="vazio">Nenhuma disciplina com esses filtros.</p>`}</div>
      ${(() => {
        const par = paridade(alvo);
        const extras = (S.M.ref && S.M.ref.semCodigo && par && S.M.ref.semCodigo[par]) || [];
        if (!extras.length) return "";
        return `<h3 class="sub-titulo">Outras turmas na referência de ${esc(alvo)} (sem código no currículo)</h3>
          <ul class="lista sem-codigo">${extras.map((x) => { const ch = chocaCom(x.horarios, alvo);
            return `<li><span>${esc(x.name)}</span><small class="${ch.length ? "choca" : "cabe"}">${esc(x.horarios.join(", "))} · ${ch.length ? "choca com " + esc(ch.join(", ")) : "cabe"}</small></li>`; }).join("")}</ul>`;
      })()}
      ${S.M.ref ? `<p class="dica nota-estimativa">${esc(notaRA20())}</p>` : ""}
    </div>`;
  }
  G.vistas.registra("optativas", { rotulo: "Optativas", noFoco: false, render: renderOptativas });

  G.acoes.naCadeia("painel:click", 10, (ev, t) => {
    // optativas
    const plan = t.closest("[data-plan]");
    if (plan) return G.alternaPlano(plan.dataset.plan, plan.dataset.pcode);
    const abrir = t.closest("[data-abrir]");
    if (abrir) {
      if (S.pincel !== null) { S.consultado = null; return G.pinta(abrir.dataset.abrir); }
      G.destaca(abrir.dataset.abrir); return G.abrePainel(ev, () => G.abreDetalhes({ code: abrir.dataset.abrir }));
    }
    const fc = t.closest("[data-fcheck]");
    if (fc) {
      if (fc.getAttribute("aria-disabled") === "true") return anuncia($(`#fmotivo-${fc.dataset.fcheck}`).textContent);
      S.filtros[fc.dataset.fcheck] = !S.filtros[fc.dataset.fcheck]; save("filtros", S.filtros); return render();
    }
    const fg = t.closest("[data-fgrupo]");
    if (fg) { S.filtros.grupo = fg.dataset.fgrupo; S.filtros.prefixo = ""; save("filtros", S.filtros); return render(); }
    const fp = t.closest("[data-fprefixo]");
    if (fp) { S.filtros.prefixo = fp.dataset.fprefixo; save("filtros", S.filtros); return render(); }
    return SEGUE;
  });

  G.acoes.aoLigar(280, () => {
    $("#painel").addEventListener("input", (ev) => {
      if (ev.target.id === "busca-opt") { S.filtros.busca = ev.target.value; save("filtros", S.filtros); render(); }
    });
  });
  G.acoes.naCadeia("painel:change", 10, (ev) => {
    if (ev.target.matches("[data-falvo]")) { S.filtros.alvo = ev.target.value; save("filtros", S.filtros); render(); }
    return SEGUE;
  });
})();
