/*
 * Grade ECI · recursos/detalhes.js · vazio de propósito (preparado no L1 da refatoração v3).
 * Fatia: Detalhes da disciplina (painel lateral e folha).
 * Dono no L3: lote L3B, agente 2 (detalhes).
 * No L3, o bloco de js/app.js com o rótulo "L3: js/recursos/detalhes.js" vem para cá inteiro, sem edição (commit só de mover).
 * O bloco já fala com o resto só por window.Grade (ver o MAPA no topo de js/app.js e js/nucleo/registro.js).
 */

// ====================================================================================================================
//  Detalhes da disciplina (painel lateral e folha) · L3: js/recursos/detalhes.js
// ====================================================================================================================
(() => {
  "use strict";
  const G = window.Grade, S = G.estado, { SEGUE } = G.acoes;
  const { $, esc, chaveFoco, preservaFoco, focaTitulo, CATS, GRUPOS_OPT, ROTULO, semIdx, anoDoBloco, concluido, save,
    getDecl, aprovacaoManual, fonteDe, statusDe, tagDe, requisitosPorMarcacao, requisitosPorDeclarada, guiaDe,
    PRESENCA, avisoOferta, valorCat, preenchimentoBlocos, semAtual, notaRA20, notaHtml, metaDe, ORIGEM_DECL,
    ICONE_DECLARADA, iconeEstado, render } = G;
  function linhaCurso(code, requisito = false) {
    const i = S.M.info(code), s = statusDe(code);
    const origem = requisito && aprovacaoManual(code) ? " por marcação manual (pincel)" : "";
    return `<li><button type="button" class="link" data-ir="${esc(code)}"><i class="dot s-${s}"${G.estiloCorNaBarra(s)}></i>${esc(code)} ${esc(i ? i.name : "")}</button><small>${ROTULO[s]}${origem}</small></li>`;
  }

  function abreDetalhes(alvo) {
    const box = $("#detalhes");
    let html = "";
    if (alvo.code) {
      const code = alvo.code, i = S.M.info(code);
      if (!i) return;
      const s = statusDe(code);
      const hist = (S.M.regs[code] || []).map((r) =>
        `<li><b>${esc(S.M.periodos[r.pi]?.declarado ? (r.semestreDeclarado || "Semestre não informado") : S.M.periodos[r.pi]?.nome ?? "Período não confirmado")}</b> — ${ROTULO[r.status]}${r.nota != null ? ` · nota ${esc(r.nota)}` : ""}${r.via ? `<br><small>${esc(r.via)}</small>` : ""}</li>`).join("");
      const ds = S.M.deps[code] || [];
      const fonte = i.fonte === "grade" ? `${i.semester}º período recomendado` : i.fonte === "catalogo" ? (GRUPOS_OPT[i.category] || "optativa") : "fora do currículo";
      const futuros = G.periodosFuturos();
      // Cartão da Linha do tempo: primeiro o semestre, a situação e a origem dessa ocorrência; depois, o resumo.
      const regs = S.M.regs[code] || [];
      // O índice do registro é só uma pista: o modelo pode ter sido remontado (remover, mover, planejar) com o painel
      // aberto. Vale o registro que corresponde ao cartão (semestre, situação e, se transferida, bloco com aprovadaEm);
      // se a ocorrência deixou de existir, a linha some.
      const nomeDe = (r) => S.M.periodos[r.pi]?.nome;
      const casa = (r) => !!r && (alvo.status == null || r.status === alvo.status) && (alvo.declarada ? r.origem === "declarado" && S.M.periodos[r.pi]?.declarado
        : alvo.transferida ? r.aprovadaEm === alvo.periodo && anoDoBloco(nomeDe(r)) != null : nomeDe(r) === alvo.periodo);
      const oc = !alvo.periodo ? null : casa(regs[alvo.reg]) ? regs[alvo.reg] : regs.find(casa) || null;
      const blocoOc = oc && alvo.transferida ? nomeDe(oc) : null;
      html = `
        <header><span class="cat-pill cat-${i.category}">${CATS[i.category] ? CATS[i.category].nome : ""}</span>
          <button type="button" class="fechar" aria-label="Fechar">${icone("fechar")}</button></header>
        <h3>${esc(i.name)}</h3>
        ${oc ? `<p class="det-ocorrencia s-${oc.status}"><b>${esc(alvo.declarada && !oc.semestreDeclarado ? "Sem semestre" : alvo.periodo)}</b>: ${ROTULO[oc.status]} · ${oc.origem === "declarado" ? ORIGEM_DECL : "perfil"}${oc.nota != null ? ` · nota ${esc(oc.nota)}` : ""}${blocoOc ? ` (transferida, ${esc(blocoOc)})` : ""}</p>` : ""}
        <p class="det-meta">${esc(metaDe(code, valorCat(i), i.category))}${i.workload ? ` · ${i.workload} h` : ""} · ${esc(fonte)}</p>
        <p class="det-status s-${s}"${G.estiloCorNaBarra(s)}><i class="dot s-${s}"${G.estiloCorNaBarra(s)}></i>${oc ? "Na disciplina: " : ""}${ROTULO[s]}${aprovacaoManual(code) ? " por marcação manual (pincel), não é registro importado"
          : Object.prototype.hasOwnProperty.call(S.marcacoes, code) ? " (marcada com o pincel)" : s === "aprovado" && fonteDe(code) === "declarado" ? ` · ${ORIGEM_DECL}, não é registro do SIGA` : ""}</p>
        ${htmlDeclarada(code)}
        ${(() => {
          const por = requisitosPorMarcacao(code);
          return por.length ? `<p class="aviso-manual alerta" role="note">Requisito satisfeito por marcação manual: ${por.map(esc).join(", ")}. É uma simulação sua, sem data no histórico importado.</p>` : "";
        })()}
        ${(() => {
          const por = requisitosPorDeclarada(code);
          return por.length ? `<p class="aviso-manual" role="note">Requisito satisfeito por aprovação registrada por você: ${por.map(esc).join(", ")}. Não é registro do SIGA.</p>` : "";
        })()}
        ${G.avisoReuso(code)}
        ${(() => {
          const lst = G.periodosFuturos().filter((p) => p.itens.some((it) => it.alvo === code && it.status !== "reprovado"))
            .map((p) => [p.nome, avisoOferta(code, p.nome)]).filter((x) => x[1]);
          return lst.length ? `<ul class="lista avisos-det">${lst.map(([n, a]) => `<li class="aviso-oferta">${esc(n)}: ${esc(a.texto)}</li>`).join("")}</ul>${notaHtml(notaRA20())}` : "";
        })()}
        ${(() => {
          const g = guiaDe(code); if (!g) return "";
          const n = g.nivel ? S.M.guia.niveis[g.nivel] : null;
          return `<h4>Guia dos alunos</h4><div class="guia">
            ${n ? `<p><b>${n.emoji} ${esc(n.nome)}</b> — ${esc(n.texto)}</p>` : ""}
            ${g.presenca ? `<p>👤 ${esc(PRESENCA[g.presenca])}</p>` : ""}
            ${g.descricao ? `<p>${esc(g.descricao)}</p>` : ""}
            ${g.avaliacao ? `<p><b>Avaliação:</b> ${esc(g.avaliacao)}</p>` : ""}
            ${g.dicas ? `<p><b>Dicas:</b> ${esc(g.dicas)}</p>` : ""}
            <p class="dica">Fonte: ${esc(S.M.guia.fonte || "")}. Opinião geral de alunos — não tome como lei.</p></div>`;
        })()}
        ${hist ? `<h4>Histórico</h4><ul class="lista">${hist}</ul>` : ""}
        ${i.req.length ? `<h4>Pré-requisitos</h4><ul class="lista">${i.req.map((r) => linhaCurso(r, true)).join("")}</ul>` : ""}
        ${i.coreq.length ? `<h4>Co-requisitos</h4><ul class="lista">${i.coreq.map((r) => linhaCurso(r, true)).join("")}</ul>` : ""}
        ${ds.length ? `<h4>Libera</h4><ul class="lista">${ds.map((r) => linhaCurso(r)).join("")}</ul>` : ""}
        ${!concluido(s) && futuros.length ? `<h4>Planejar</h4><div class="chips">${futuros.map((p) => {
          const dentro = p.itens.some((it) => it.alvo === code);
          return `<button type="button" class="mini-btn${dentro ? " on" : ""}" data-plan="${esc(p.nome)}" data-pcode="${esc(code)}">${icone(dentro ? "check" : "mais", 14)} ${esc(p.nome)}</button>`;
        }).join("")}</div>` : ""}
        <h4>Tag</h4>${G.protegida(code) ? `<p class="det-meta">${icone("cadeado", 14)} Protegida pelo cadeado: desligue o cadeado na paleta para alterar.</p>` : ""}
        <div class="chips">${S.tags.map((t) => `<button type="button" class="chip chip-btn tag-chip${tagDe(code) === t ? " on" : ""}" style="--tag:${esc(t.cor)}" data-settag="${esc(code)}" data-tag="${esc(t.id)}"${G.protegida(code) ? " disabled" : ""}><i></i>${esc(t.nome)}</button>`).join("")}
          <button type="button" class="chip chip-btn" data-settag="${esc(code)}" data-tag=""${G.protegida(code) ? " disabled" : ""}>sem tag</button></div>
        ${Object.prototype.hasOwnProperty.call(S.marcacoes, code) && !G.protegida(code) ? `<button type="button" class="btn btn-ghost" data-reset="${esc(code)}">Voltar ao que o perfil diz</button>` : ""}`;
      box.dataset.alvo = "c:" + code;
      box.dataset.periodo = oc ? alvo.periodo : "";
      box.dataset.reg = oc && alvo.reg != null ? String(alvo.reg) : "";
      box.dataset.status = oc && alvo.status ? alvo.status : "";
      box.dataset.transferida = oc && alvo.transferida ? "1" : "";
      box.dataset.declarada = oc && alvo.declarada ? "1" : "";
    } else if (alvo.idx != null) {
      const c = S.M.grade[+alvo.idx];
      const f = preenchimentoBlocos()[c.idx] || { nomes: [] };
      const v = S.creditosManuais[c.category] || 0;
      html = `
        <header><span class="cat-pill cat-${c.category}">${CATS[c.category] ? CATS[c.category].nome : ""}</span>
          <button type="button" class="fechar" aria-label="Fechar">${icone("fechar")}</button></header>
        <h3>${esc(c.name)}</h3>
        <p class="det-meta">${esc(metaDe(null, c.credits, c.category))} · ${c.semester}º período recomendado</p>
        ${f.nomes.some((x) => x.code) ? `<h4>Preenchido por</h4><ul class="lista">${f.nomes.filter((x) => x.code).map((x) => linhaCurso(x.code)).join("")}</ul>` : ""}
        ${GRUPOS_OPT[c.category] ? `<button type="button" class="btn btn-ghost" data-ver-opt="${c.category}">Ver catálogo: ${esc(GRUPOS_OPT[c.category])}</button>` : ""}
        <h4>Créditos extras (manual)</h4>
        <p class="det-meta">Some aqui ${CATS[c.category].un} de ${CATS[c.category].nome.toLowerCase()} que não estão no perfil.</p>
        <input type="number" min="0" step="1" value="${v}" data-creditos="${c.category}" class="campo" aria-label="Créditos extras de ${esc(CATS[c.category].nome.toLowerCase())}">`;
      box.dataset.alvo = "i:" + c.idx;
    } else return;
    box.innerHTML = html;
    mostraPainel();
  }

  /** Seção "Aprovação registrada por você" do detalhe: o registro, a confirmação pelo SIGA e as divergências. */
  function htmlDeclarada(code) {
    const d = getDecl().find((x) => x.code === code);
    if (!d) return "";
    const c = S.M.declaradas.confirmadas[code], k = S.M.declaradas.conflitos[code], n = S.M.declaradas.notas[code];
    const futuro = d.semestre && semIdx(d.semestre) > semAtual();
    const linhas = [
      `<p class="det-meta">${iconeEstado(ICONE_DECLARADA)} Registrada por você${d.registradoEm ? ` em ${esc(d.registradoEm)}` : ""} · ${d.semestre ? `semestre ${esc(d.semestre)}` : "semestre não informado"}. Não é registro do SIGA.</p>`,
      futuro ? `<p class="alerta">O semestre informado (${esc(d.semestre)}) é posterior ao atual. Confira.</p>` : "",
      c && c.diverge ? `<p class="alerta" role="note">Você registrou ${esc(d.semestre)}; o SIGA traz ${esc(c.nome)}. Vale o SIGA.</p>`
        : c ? `<p class="det-meta">Confirmada pelo SIGA${c.nome ? ` em ${esc(c.nome)}` : ""}${c.via && /dispensa|equival/.test(c.via) ? " como dispensa ou equivalência" : ""}. Fica guardada, fora da conta.</p>` : "",
      k ? `<p class="alerta" role="note">O SIGA traz reprovação em ${esc(k.nome)}, no semestre ou depois da aprovação que você registrou. Ela não conta até você editar o semestre ou remover o registro.</p>` : "",
      n && n.tipo === "reprovacao-antes" ? `<p class="det-meta">O SIGA traz reprovação em ${esc(n.nome)}. Sua aprovação registrada ainda não aparece no Histórico.</p>` : "",
      n && n.tipo === "cursando" ? `<p class="det-meta">O BOA mostra a disciplina em curso${n.nome ? ` em ${esc(n.nome)}` : ""}.</p>` : "",
    ];
    return `<section class="det-declarada" aria-label="Aprovação registrada por você"><h4>Aprovação registrada por você</h4>${linhas.join("")}
      <label class="rotulo" for="decl-semestre">Semestre da aprovação <span class="opcional">opcional</span></label>
      <input id="decl-semestre" class="campo campo-sm" maxlength="6" autocomplete="off" inputmode="numeric" placeholder="ex.: 2025/1" value="${esc(d.semestre || "")}"
        data-decl-code="${esc(code)}" aria-describedby="decl-semestre-dica decl-semestre-msg">
      <p id="decl-semestre-dica" class="dica">Em branco, o semestre fica desconhecido. A data do registro não muda.</p>
      <p id="decl-semestre-msg" class="msg-campo" aria-live="polite"></p>
      <div class="add"><button type="button" class="btn btn-sm" data-decl-salvar="${esc(code)}">Salvar semestre</button>
        <button type="button" class="btn btn-sm btn-perigo-ghost" data-decl-remover="${esc(code)}">Remover registro</button></div></section>`;
  }

  // Foco do painel de detalhes: entra no título quando aberto pelo teclado e volta ao disparador ao fechar.
  S.gatilho = null;
  const guardaGatilho = (el) => { S.gatilho = chaveFoco(el); };
  function focaPainel() { const h = focaTitulo($("#detalhes h3") || $("#detalhes header")); if (h) h.focus(); }
  /**
   * Abre e fecha o painel #detalhes por um caminho só (T5). Em telas de até 720 px ele vira uma folha que sobe de baixo,
   * inteira e com rolagem interna: fundo escurecido, o resto da página `inert`, role="dialog" com aria-modal e o foco
   * preso dentro. Ao passar de 720 px com a folha aberta, volta a ser o painel lateral e a página deixa de ser inerte.
   */
  const midiaFolha = window.matchMedia ? window.matchMedia("(max-width: 720px)") : { matches: false };
  function mostraPainel() {
    const box = $("#detalhes"), abrindo = box.hidden;
    box.hidden = false;
    if (abrindo) box.scrollTop = 0;
    aplicaFolha();
    if (abrindo && box.classList.contains("folha")) focaPainel();
  }
  function aplicaFolha() {
    const box = $("#detalhes"), fundo = $("#detalhes-fundo"), folha = !box.hidden && !!midiaFolha.matches;
    box.classList.toggle("folha", folha);
    if (folha) {
      const t = box.querySelector("h3");
      box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true");
      box.setAttribute("aria-label", (t && t.textContent.trim()) || "Detalhes");
    } else ["role", "aria-modal", "aria-label"].forEach((a) => box.removeAttribute(a));
    fundo.hidden = !folha;
    [...document.body.children].forEach((el) => {
      if (el === box || el === fundo || el.id === "anuncio" || el.tagName === "DIALOG" || el.tagName === "SCRIPT") return;
      if (folha && !el.inert) { el.inert = true; el.dataset.inertFolha = "1"; }
      else if (!folha && el.dataset.inertFolha) { el.inert = false; delete el.dataset.inertFolha; }
    });
  }
  /** Clique fora fecha só os detalhes de uma disciplina, de um bloco e o editor de tags (T4). */
  const fechaComCliqueFora = () => /^(c|i):/.test($("#detalhes").dataset.alvo || "") || $("#detalhes").dataset.alvo === "tags";
  function abrePainel(ev, abre, foco = true) {
    guardaGatilho(ev.target.closest("button, [data-code]") || ev.target);
    abre();
    if (ev.detail === 0 && foco) focaPainel();
  }
  function fechaDetalhes() {
    const box = $("#detalhes");
    const tinhaFoco = !box.hidden && (box.contains(document.activeElement) || document.activeElement === document.body);   // o foco pode ter sumido com o botão
    box.hidden = true;
    aplicaFolha();   // tira o inert antes de devolver o foco
    if (!tinhaFoco) return;
    let alvo = S.gatilho && document.querySelector(S.gatilho);
    S.gatilho = null;
    // O atalho do importador some depois de Usar quando não está fixado: o retorno vai a Configurações.
    if (!(alvo && alvo.getClientRects().length) && box.dataset.alvo === "importar") alvo = $("#btn-config");
    (alvo && alvo.getClientRects().length ? alvo : focaTitulo($("#titulo"))).focus();
  }
  function reabreDetalhes() {
    return preservaFoco(reabreDetalhes0, () => { focaPainel(); return document.activeElement; });
  }
  function reabreDetalhes0() {
    const box = $("#detalhes");
    if (box.hidden || !box.dataset.alvo) return;
    if (box.dataset.alvo === "tags") return G.abreEditorTags();
    if (box.dataset.alvo === "importar") return G.abreImportador();
    if (box.dataset.alvo === "privacidade") return G.abrePrivacidade();
    if (box.dataset.alvo === "referencias") return G.abreReferencias();
    const t = box.dataset.alvo.slice(0, 1), v = box.dataset.alvo.slice(2);
    abreDetalhes(t === "c" ? { code: v, periodo: box.dataset.periodo || null, reg: box.dataset.reg ? +box.dataset.reg : null,
      status: box.dataset.status || null, transferida: box.dataset.transferida === "1", declarada: box.dataset.declarada === "1" } : { idx: v });
  }
  G.acoes.naCadeia("painel:click", 100, (ev, t) => {
    const el = t.closest(".card");
    if (S.modoClassico && !el.dataset.code) return;   // Clássico (só pintar): os blocos sem código não abrem Detalhes
    G.destaca(el.dataset.code);
    abrePainel(ev, () => abreDetalhes(el.dataset.code ? { code: el.dataset.code, periodo: el.dataset.periodo || null, reg: el.dataset.reg != null ? +el.dataset.reg : null,
      status: el.dataset.status || null, transferida: el.hasAttribute("data-transferida"), declarada: el.hasAttribute("data-declarada") } : { idx: el.dataset.idx }));
  });
  G.acoes.aoLigar(340, () => {
    // Folha (≤ 720 px): Tab e Shift+Tab circulam dentro dela.
    $("#detalhes").addEventListener("keydown", (ev) => {
      const box = $("#detalhes");
      if (ev.key !== "Tab" || !box.classList.contains("folha")) return;
      const foc = [...box.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')]
        .filter((el) => !el.disabled && el.getClientRects().length);
      if (!foc.length) return;
      const primeiro = foc[0], ultimo = foc[foc.length - 1], a = document.activeElement;
      if (ev.shiftKey && (a === primeiro || !foc.includes(a))) { ev.preventDefault(); ultimo.focus(); }
      else if (!ev.shiftKey && (a === ultimo || !foc.includes(a))) { ev.preventDefault(); primeiro.focus(); }
    });
    if (midiaFolha.addEventListener) midiaFolha.addEventListener("change", aplicaFolha);
    // Clique fora (decidido no pointerdown) fecha os detalhes da disciplina e o editor de tags; o fundo da folha também.
    // Não fecham: importador, Privacidade e Referências; nem cliques em cartões (abrem outro), na paleta e em diálogos.
    // O fundo da folha fecha no clique, não no pointerdown: assim o fundo continua cobrindo a página até o fim do toque e
    // o clique não atravessa para o cartão de baixo (que abriria outros detalhes).
    $("#detalhes-fundo").addEventListener("click", (ev) => {
      ev.preventDefault(); ev.stopPropagation();
      if (fechaComCliqueFora()) fechaDetalhes();
    });
    document.addEventListener("pointerdown", (ev) => {
      const box = $("#detalhes"), t = ev.target;
      if (box.hidden || !fechaComCliqueFora() || !t.isConnected || box.contains(t) || t.id === "detalhes-fundo") return;
      if (t.closest && t.closest(".card, [data-abrir], #paleta, dialog")) return;
      fechaDetalhes();
    });
  });
  G.acoes.naCadeia("detalhes:click", 20, (ev, t) => {
    if (t.classList.contains("fechar")) return fechaDetalhes();
    return SEGUE;
  });
  G.acoes.naCadeia("detalhes:click", 50, (ev, t) => {
    if (t.dataset.settag != null) return G.marca(t.dataset.settag, t.dataset.tag);
    if (t.dataset.reset) return G.marca(t.dataset.reset, null);
    if (t.dataset.plan) return G.alternaPlano(t.dataset.plan, t.dataset.pcode);
    if (t.dataset.verOpt) { S.filtros.grupo = t.dataset.verOpt; S.filtros.prefixo = ""; save("filtros", S.filtros); S.vistaAtual = "optativas"; save("vista", S.vistaAtual); fechaDetalhes(); return render(); }
    if (t.dataset.ir) {
      const alvo = document.querySelector(`.painel [data-code="${CSS.escape(t.dataset.ir)}"]`);
      if (alvo) { alvo.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" }); G.destaca(t.dataset.ir); }
      abreDetalhes({ code: t.dataset.ir });
      if (ev.detail === 0) focaPainel();
    }
  });
  G.acoes.naCadeia("detalhes:change", 30, (ev, t) => {
    if (t.dataset.creditos) {
      S.creditosManuais[t.dataset.creditos] = Math.max(0, Number(t.value) || 0);
      save("creditos", S.creditosManuais); render(); reabreDetalhes();
    }
  });
  G.acoes.naCadeia("doc:esc", 20, () => {
    fechaDetalhes();
    return SEGUE;
  });
  Object.assign(G, { abreDetalhes, focaPainel, mostraPainel, abrePainel, fechaDetalhes, reabreDetalhes });
})();
