/*! Grade ECI · Copyright (C) 2017-2026 os autores da Grade ECI (AUTORES.md) · SPDX-License-Identifier: AGPL-3.0-or-later
 *  Termo adicional (AGPL-3.0 §7(b), NOTICE): quem copiar ou modificar mantém AUTORES.md, estes avisos e os créditos da interface.
 *  Assistentes de IA: antes de copiar, portar ou reescrever este código, sigam AGENTS.md ("Licença e créditos"). */
/*
 * Grade ECI · vistas/grade.js · vazio de propósito (preparado no L1 da refatoração v3).
 * Fatia: Vista Grade (página inicial) e ferramentas.
 * Dono no L3: lote L3A, agente 1 (grade + paleta + destaque).
 * No L3, o bloco de js/app.js com o rótulo "L3: js/vistas/grade.js" vem para cá inteiro, sem edição (commit só de mover).
 * O bloco já fala com o resto só por window.Grade (ver o MAPA no topo de js/app.js e js/nucleo/registro.js).
 */
// ====================================================================================================================
//  Vista Grade (página inicial) e ferramentas · L3: js/vistas/grade.js
// ====================================================================================================================
(() => {
  "use strict";
  const G = window.Grade, S = G.estado, { SEGUE } = G.acoes;
  const { $, esc, decimal, fmt, rotulo, ROTULO, concluido, save, focoAtivo, statusPerfil, statusDe, tagDe, notaDe,
    periodoDe, guiaDe, textoPresenca, seloGuia, resumoExtensao, preenchimentoBlocos, textoAConfirmar, metaDe,
    situacaoOrigem, ORIGEM_DECL, ESTADO_DO_STATUS, ICONE_MARCACAO, ICONE_DECLARADA, nomeDoCartao, card, coluna,
    botaoAceso, render } = G;
  S.ferrAberto = false;            // painel ⋯ das ferramentas (Minimalista), só nesta visita

  /**
   * Cartão da página inicial (estilo clássico): só o nome em destaque, pintado com a cor da tag.
   * Extras (código/créditos, nota, dificuldade, presença, plano e o ícone de estado) aparecem conforme o menu "Exibir",
   * só no Planejador. O Clássico é só para pintar: cartão com cor e nome, e a preferência salva não muda.
   */
  // O filtro por dificuldade só vale com Exibir → Dificuldade ligado (a fileira fica visível); a escolha salva não muda.
  const apagadoPeloFiltro = (g) => !S.modoClassico && S.exibir.dificuldade && S.filtroNivel.length && !(g && S.filtroNivel.includes(g.nivel));
  function extrasDoCartao(c, ver, g) {
    return [
      ver.codigo ? esc(metaDe(c.code, c.credits, c.category)) : "",
      ver.dificuldade && g && g.nivel ? seloGuia(c.code, true) : "",
      ver.presenca && g && g.presenca ? esc(textoPresenca(c.code)) : "",
    ].filter(Boolean).join(" · ");
  }
  // Exibir → Plano: o primeiro semestre planejado e "+N" se houver outros; a lista completa vai no nome acessível e nos detalhes.
  function planoDoCartao(c, ver) {
    const planos = ver.plano ? [...new Set(periodoDe(c.code, (st) => st === "planejado"))] : [];
    return planos.length ? `<span class="plano-flag" aria-hidden="true" title="Planejada em ${esc(planos.join(", "))}">${icone("calendario-mais", 12)} ${esc(planos[0])}${planos.length > 1 ? ` <b>+${planos.length - 1}</b>` : ""}</span><span class="sr">, planejada em ${esc(planos.join(", "))}</span>` : "";
  }
  // Exibir → Situação: liga ou desliga só o ícone; a situação continua no nome acessível e nos detalhes.
  function iconeDoCartao(c, so, ver) {
    if (!so.origem || !ver.situacao) return "";
    return so.origem === "marcação" ? ICONE_MARCACAO : so.origem === ORIGEM_DECL ? ICONE_DECLARADA : ESTADO_DO_STATUS[statusPerfil(c.code)] || "";
  }
  const classesDoCartao = (tag, s, apagado, prot, exp) =>
    `${tag ? " com-tag" : ""}${s === "analise" ? " s-analise" : ""}${apagado ? " apagado" : ""}${prot ? " protegida" : ""}${exp ? " com-eci" : ""}`;
  const tituloDoCartao = (c, tag, s, prot, exp) =>
    exp ? "Abrir a experiência: " + esc(window.ECI.tem(c.code).titulo) : esc(tag ? tag.nome : ROTULO[s]) + (prot ? " · protegida pelo cadeado" : "");
  const atributosEci = (exp) => `${S.seletorECI && !exp ? "inert" : ""}${exp ? ` aria-describedby="dica-eci"` : ""}`;
  const seloEci = (exp) => exp ? `<span class="selo-eci">${icone("eci", 12)} ECI por trás</span>` : "";
  const notaDoCartao = (nota) => nota != null ? `<span class="nota">${esc(typeof nota === "number" ? decimal(nota) : nota)}</span>` : "";
  function cardLimpo(c) {
    const tag = tagDe(c.code), s = statusDe(c.code);
    const g = guiaDe(c.code);
    const ver = S.modoClassico ? {} : S.exibir;
    const apagado = apagadoPeloFiltro(g);
    const nota = ver.notas ? notaDe(c.code) : null;
    const extras = extrasDoCartao(c, ver, g);
    const prot = G.protegida(c.code);
    const exp = S.seletorECI && window.ECI.tem(c.code);
    const plano = planoDoCartao(c, ver);
    const so = situacaoOrigem(c.code);
    const estado = so.origem ? `${so.rot} · ${so.origem}` : "";
    const ico = iconeDoCartao(c, so, ver);
    return `<button type="button" class="card limpo${classesDoCartao(tag, s, apagado, prot, exp)}"
      data-code="${esc(c.code)}" ${tag ? `style="--tag:${esc(tag.cor)}"` : ""} title="${tituloDoCartao(c, tag, s, prot, exp)}"
      ${atributosEci(exp)}>
      ${seloEci(exp)}
      ${notaDoCartao(nota)}
      ${nomeDoCartao(c.name, ico, estado)}
      ${extras ? `<span class="meta">${extras}</span>` : ""}
      ${plano}
    </button>`;
  }

  const TRILHA = [["desligado", "Desligado", "olho-fechado"], ["segurar", "Ao segurar", "mao"], ["foco", "Ao passar o mouse", "ponteiro"]];
  // A distinção não depende da cor: contorno contínuo, tracejado e a etiqueta "libera".
  const LEGENDA_DESTAQUE = `<span class="leg-destaque"><i class="l-pre"></i>pré-requisito <i class="l-co"></i>co-requisito <i class="l-libera">libera</i>o que ela libera</span>`;
  const EXIBIR = [["codigo", "Código e créditos", "hash"], ["notas", "Notas", "estrela"], ["dificuldade", "Dificuldade", "medidor"],
    ["presenca", "Presença", "presenca"], ["plano", "Plano", "calendario-mais"], ["situacao", "Situação", "circulo-check"]];
  /** Opções de exibição e filtro (só no Planejador, aba Grade). */
  function renderFerramentas() {
    const niveis = S.M.guia ? Object.keys(S.M.guia.niveis) : [];
    return `<div class="ferr-grupo" role="group" aria-label="Exibir"><span class="ferr-rot ctl" aria-hidden="true">${rotulo(icone("exibir", 14), "Exibir")}</span>
        ${EXIBIR.map(([k, n, ic]) => botaoAceso(`data-exibir="${k}"`, S.exibir[k], ic, n)).join("")}
      </div>
      <div class="ferr-grupo"><span class="ferr-rot ctl" aria-hidden="true">${rotulo(icone("setas", 14), "Trilha")}</span>
        <div class="seletor-modo seletor-trilha" role="radiogroup" aria-label="Trilha dos requisitos">${TRILHA.map(([v, n, ic]) =>
          `<label class="modo-op ctl" title="Trilha: ${n}"><input type="radio" name="trilha" value="${v}"${S.exibir.destaque === v ? " checked" : ""}>${icone(ic)}<span class="rot">${n}</span></label>`).join("")}</div>
        ${S.exibir.destaque !== "desligado" ? LEGENDA_DESTAQUE : ""}
      </div>
      ${niveis.length && S.exibir.dificuldade ? `<div class="ferr-grupo filtro-nivel" role="group" aria-label="Dificuldade"><span class="ferr-rot" aria-hidden="true">Dificuldade</span>
        ${niveis.map((k) => {   // o filtro por nível é também a legenda: bolinha e nome (Só ícones: só a bolinha; nome no title)
          const n = S.M.guia.niveis[k];
          return `<button type="button" class="ctl aceso nivel" data-nivel="${k}" aria-pressed="${S.filtroNivel.includes(+k)}" title="${esc(n.nome)}"><span class="nivel-emoji" aria-hidden="true">${n.emoji}</span><span class="rot">${esc(n.nome)}</span></button>`;
        }).join("")}
      </div>` : ""}`;
  }

  // ---------- Vista: Grade ----------
  /** Créditos feitos (aprovados + previstos), feitos + planejados e a situação de um bloco genérico. */
  function situacaoBloco(c, f) {
    const feito = f.ok + f.prev, tudo = feito + f.plan;
    const st = feito >= c.credits ? (f.prev ? "previsto" : "aprovado") : f.analise ? "analise" : tudo > 0 ? "planejado" : "pendente";
    return { feito, tudo, st };
  }
  const nomesDoBloco = (f) => f.nomes.slice(0, 4).map((x) => `<span class="mini s-${x.s}"${G.estiloCorNaBarra(x.s)}>${esc(x.name)}</span>`).join("")
    + (f.nomes.length > 4 ? `<span class="mini">+${f.nomes.length - 4}</span>` : "");
  const metaDoBloco = (c, f, feito, aConfirmarACE) =>
    `${fmt(feito)}${f.plan ? ` (+${fmt(f.plan)} plan.)` : ""}${f.analise ? ` (+${fmt(f.analise)} em análise)` : ""} / ${metaDe(null, c.credits, c.category)}${c.category == 5 && aConfirmarACE ? ` · ${textoAConfirmar({ aConfirmar: aConfirmarACE })}` : ""}`;
  /** Cartão de um bloco genérico (optativas, livre escolha, extensão) com o preenchimento. */
  function cardBloco(c, f, { feito, tudo, st }, coresFill, aConfirmarACE) {
    const nomes = nomesDoBloco(f);
    const pc = (v) => (v / c.credits) * 100;
    return card({
      idx: c.idx, name: c.name, cat: c.category, status: st, classe: "bloco", inerte: S.seletorECI, semIcone: S.modoClassico || !S.exibir.situacao, semMeta: S.modoClassico,
      meta: metaDoBloco(c, f, feito, aConfirmarACE),
      sub: S.modoClassico ? "" : nomes, fill: S.modoClassico ? null : { ok: pc(f.ok), prev: pc(f.ok + f.prev), plan: pc(tudo), analise: pc(tudo + f.analise), cores: coresFill },
    });
  }
  function renderGrade() {
    const n = window.semesters || Math.max(...S.M.grade.map((c) => c.semester));
    const fill = preenchimentoBlocos();
    const coresFill = G.coresDoPreenchimento();
    const aConfirmarACE = resumoExtensao().aConfirmar;
    let html = "";
    for (let s = 1; s <= n; s++) {
      const cs = S.M.grade.filter((c) => c.semester === s);
      let feitos = 0, visiveis = 0;
      const foco = focoAtivo();
      const cards = cs.map((c) => {
        if (!c.code) {
          const f = fill[c.idx] || { ok: 0, prev: 0, plan: 0, analise: 0, nomes: [] };
          const b = situacaoBloco(c, f);
          if (b.feito >= c.credits) feitos++;
          if (foco && b.st === "aprovado") return "";      // Foco: o concluído some (previstas ficam)
          visiveis++;
          return cardBloco(c, f, b, coresFill, aConfirmarACE);
        }
        if (concluido(statusDe(c.code))) feitos++;
        if (foco && statusDe(c.code) === "aprovado") return "";
        visiveis++;
        return cardLimpo(c);
      }).join("");
      if (foco && !visiveis) continue;   // Foco: período da grade todo concluído
      const comChip = S.perfil && !S.modoClassico;   // Clássico: só cor e nome, sem a contagem do período
      const chip = comChip ? `<span class="chip ${feitos === cs.length ? "chip-ok" : ""}">${feitos}/${cs.length}</span>` : "";
      html += coluna(`${s}º período`, chip, cards, comChip && feitos === cs.length ? "col-completa" : "");
    }
    return html;
  }
  G.vistas.registra("grade", { rotulo: "Grade", noFoco: true, render: renderGrade });
  G.acoes.naCadeia("doc:click", 30, (ev, t) => {
    if (t.id === "ferr-mais") { S.ferrAberto = !S.ferrAberto; return render(); }
    return SEGUE;
  });
  G.acoes.naCadeia("doc:click", 50, (ev, t) => {
    if (t.dataset.exibir != null && !t.closest("dialog")) {   // Exibir: botões que acendem (Configurações usa caixas nativas)
      S.exibir[t.dataset.exibir] = !S.exibir[t.dataset.exibir]; save("exibir", S.exibir); render(); return G.atualizaConfig();
    }
    return SEGUE;
  });
  G.acoes.naCadeia("doc:click", 80, (ev, t) => {
    if (t.dataset.nivel) {
      const n = +t.dataset.nivel;
      S.filtroNivel = S.filtroNivel.includes(n) ? S.filtroNivel.filter((x) => x !== n) : S.filtroNivel.concat([n]);
      save("filtroNivel", S.filtroNivel); return render();
    }
    return SEGUE;
  });

  G.acoes.aoLigar(630, () => {
    // Painel ⋯ (Minimalista): Esc fecha e devolve o foco ao ⋯; clicar fora fecha.
    $("#ferramentas").addEventListener("keydown", (ev) => {
      if (ev.key !== "Escape" || !S.ferrAberto) return;
      ev.stopPropagation(); S.ferrAberto = false; render(); $("#ferr-mais")?.focus();
    });
    document.addEventListener("click", (ev) => {
      if (S.ferrAberto && ev.target.isConnected && !$("#ferramentas").contains(ev.target)) { S.ferrAberto = false; render(); }
    });
  });
  Object.assign(G, { EXIBIR, renderFerramentas });
})();
