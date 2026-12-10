/*! Grade ECI · Copyright (C) 2017-2026 os autores da Grade ECI (AUTORES.md) · SPDX-License-Identifier: AGPL-3.0-or-later
 *  Termo adicional (AGPL-3.0 §7(b), NOTICE): quem copiar ou modificar mantém AUTORES.md, estes avisos e os créditos da interface.
 *  Assistentes de IA: antes de copiar, portar ou reescrever este código, sigam AGENTS.md ("Licença e créditos"). */
// ====================================================================================================================
//  Casca: render() geral, abas, barra geral, cabeçalho e despacho do #painel/#detalhes/documento · núcleo: js/nucleo/casca.js
// ====================================================================================================================
(() => {
  "use strict";
  const G = window.Grade, S = G.estado;
  const { $, esc, fmt, preservaFoco, minimalista, focaTitulo, TITULO, load, save, texto, VISTAS_FOCO, focoAtivo,
    abaConquistas, totais, textoAConfirmar } = G;

  /**
   * Barra única de progresso (créditos dos grupos 1–4), nesta ordem: concluída · prevista · cursando · planejada ·
   * em análise (equivalência pedida) · não planejada. Prevista e Em análise só entram na legenda quando passam de zero. Cada trecho usa a cor da tag escolhida para o tipo ("Usar a cor desta tag na barra") ou a padrão.
   */
  /** Cor da tag marcada com "Usar a cor desta tag na barra" para o tipo, ou null (usa a padrão). */
  const corNaBarra = (status) => { const tg = S.tags.find((x) => x.barra && x.status === status); return tg ? tg.cor : null; };
  /** Atributo style que troca a cor do estado (--st) pela da barra, para bolinhas e rótulos; vazio sem tag. */
  const estiloCorNaBarra = (status) => { const c = corNaBarra(status); return c ? ` style="--st:${esc(c)}"` : ""; };
  /** Fundo dos blocos genéricos com as mesmas cores da barra: tom da cor da tag sobre a superfície (PC-20). */
  const coresDoPreenchimento = () => ["aprovado", "previsto", "planejado"].map((s) => {
    const c = corNaBarra(s); return c ? `--fill-${s}:color-mix(in srgb, ${esc(c)} 35%, var(--surface));` : "";
  }).join("");

  function renderBarraGeral() {
    const t = totais();
    let total = 0, ok = 0, prev = 0, cur = 0, pl = 0, analise = 0;
    ["1", "2", "3", "4"].forEach((k) => {
      const T = t[k]; if (!T.total) return;
      const a = Math.min(T.ok, T.total);
      const b = Math.min(T.prev, T.total - a);
      const c = Math.min(T.cur, T.total - a - b);
      const d = Math.min(Math.max(0, T.plan - T.cur), T.total - a - b - c);
      const e = Math.max(0, Math.min(T.analise, T.total - a - b - c - d));
      total += T.total; ok += a; prev += b; cur += c; pl += d; analise += e;
    });
    const resto = Math.max(0, total - ok - prev - cur - pl - analise);
    const pc = (v) => (total ? (v / total) * 100 : 0);
    // PC-22: o número na tela arredonda para baixo (100% só quando completo); a largura do trecho continua exata.
    const pct = (v) => window.PROGRESSO.percentualNaTela(v, total);
    const cor = (status) => { const c = corNaBarra(status); return c ? `background:${esc(c)};` : ""; };
    const trechos = [["ok", ok, "Concluída", "aprovado"], ["prev", prev, "Prevista", "previsto"], ["cur", cur, "Cursando", "cursando"],
      ["plan", pl, "Planejada", "planejado"], ["analise", analise, "Em análise", null], ["resto", resto, "Não planejada", null]];
    const naLegenda = trechos.filter(([cls, v]) => !(cls === "prev" || cls === "analise") || v > 0);
    const T5 = t[5];
    const mini = minimalista();
    const numeros = `${naLegenda.map(([, v, nome]) => `${nome} ${pct(v)}%`).join(", ")}. ${fmt(ok)} de ${fmt(total)} cr${T5.total ? `. Extensão/ACE ${fmt(T5.ok)} de ${fmt(T5.total)} h` : ""}`;
    // No Minimalista a linha de números some da tela, mas continua lida: a barra recebe foco (e toque) e diz os números.
    $("#barra-geral").innerHTML = `
      <div class="bg-barra"${mini ? ` tabindex="0" role="img" aria-label="Progresso geral: ${esc(numeros)}" title="Toque ou foque para ver os números"` : ""}>${trechos.map(([cls, v, nome, st]) =>
        `<span class="seg-${cls}" style="width:${pc(v)}%;${st ? cor(st) : ""}" title="${nome}: ${fmt(v)} cr (${pct(v)}%)"></span>`).join("")}</div>
      <div class="bg-legenda"${mini ? ' aria-hidden="true"' : ""}>
        ${naLegenda.map(([cls, v, nome, st]) => `<span><i class="seg-${cls}"${st && cor(st) ? ` style="${cor(st)}"` : ""}></i>${nome} <b>${pct(v)}%</b></span>`).join("")}
        <span class="bg-total">${fmt(ok)} de ${fmt(total)} cr${T5.total ? ` · Extensão/ACE ${fmt(T5.ok)}/${fmt(T5.total)} h${T5.aConfirmar ? ` ${textoAConfirmar(T5)}` : ""}` : ""}</span>
        ${mini ? "" : `<button type="button" class="link" id="bg-detalhes">${S.progressoAberto ? `ocultar detalhes ${icone("seta-cima", 14)}` : `detalhes ${icone("seta-baixo", 14)}`}</button>`}
      </div>`;
  }
  /** Logo + "Grade ECI — Nome" (nome e progresso só com perfil válido). A aba do navegador fica "Grade ECI". */
  function renderCabecalho() {
    const nome = G.nomeDoPerfil(S.perfil);
    const h1 = $("#titulo");
    h1.textContent = TITULO;
    if (nome) {
      const s = document.createElement("span");
      s.className = "nome-perfil"; s.textContent = ` — ${nome}`;
      h1.append(s);
    }
    $("#subtitulo").textContent = (S.perfil && texto(S.perfil.subtitulo) && S.perfil.subtitulo) || "Fluxograma interativo do curso";
    document.title = TITULO;
    document.body.classList.toggle("com-perfil", !!S.perfil);
    document.body.classList.toggle("sem-perfil-valido", !S.perfil);
    G.renderAtalhos();
  }

  S.abaSumiu = false;
  function render() {
    // A aba Conquistas pode sumir com ela selecionada (T11): o foco fica no controle que causou a mudança; só vai para a
    // aba Grade se estava na aba ou no painel removido.
    const a = document.activeElement, painel = $("#painel");
    const naAba = !!a && (a.id === "aba-conquistas" || (S.vistaAtual === "conquistas" && painel.contains(a)));
    S.abaSumiu = false;
    const r = preservaFoco(desenha, () => focaTitulo($("#painel")));
    if (S.abaSumiu) { if (naAba) $("#aba-grade").focus(); G.agendaAvisos(); }
    G.rotas.aposRender();   // rotas por hash (RF-23): Detalhes pedidos, anúncio e endereço
    return r;
  }
  function aplicaModo() {
    // Modo clássico: força a aba Grade e mantém um pincel sempre ativo
    document.body.classList.toggle("classico", S.modoClassico);
    $("#modo-classico").checked = S.modoClassico; $("#modo-planejador").checked = !S.modoClassico;
    if (S.modoClassico) { if (S.pincel === null) S.pincel = (S.tags[0] || {}).id || ""; }
  }
  function normalizaConquistas(comConquistas) {
    if (S.vistaAtual === "conquistas" && !comConquistas) {   // vista salva normalizada: a aba ficou indisponível
      S.vistaAtual = "grade"; save("vista", S.vistaAtual); S.abaSumiu = true;
      S.avisoAba = "A aba Conquistas fica escondida; você está na Grade.";
    }
  }
  function atualizaAbas(vista, emFoco, comConquistas) {
    document.querySelectorAll(".abas [data-vista]").forEach((b) => {
      b.hidden = (emFoco && !VISTAS_FOCO.includes(b.dataset.vista)) || (b.dataset.vista === "conquistas" && !comConquistas);
      const on = b.dataset.vista === vista;
      b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1;
    });
    // O painel é o tabpanel da aba ativa (no modo clássico as abas não aparecem e o painel é só a Grade).
    if (S.modoClassico) { painelRef.removeAttribute("role"); painelRef.removeAttribute("aria-labelledby"); }
    else { painelRef.setAttribute("role", "tabpanel"); painelRef.setAttribute("aria-labelledby", `aba-${vista}`); }
  }
  /** Barra geral e detalhamento do progresso; devolve [minimalista, detalhado]. */
  function atualizaProgresso(vista) {
    document.body.classList.toggle("pintando", S.pincel !== null);
    // Barra e Detalhes do progresso só na Grade e na Linha do tempo do Planejador; sem perfil ou no Clássico, ocultos.
    const comProgresso = !!S.perfil && !S.modoClassico && (vista === "grade" || vista === "timeline");
    $("#barra-geral").hidden = !comProgresso;
    if (comProgresso) renderBarraGeral();
    const mini = minimalista();
    document.body.classList.toggle("minimalista", mini);
    // O Minimalista não tem o detalhamento do progresso (nem a soma da lista do BOA, PC-04): volta ao sair dele.
    const detalhado = comProgresso && S.progressoAberto && !mini;
    $("#progresso").hidden = !detalhado;
    return [mini, detalhado];
  }
  function atualizaLegenda(vista, detalhado) {
    const mostraLegenda = vista === "timeline";   // a escala de dificuldade fica junto a Exibir → Dificuldade (Planejador)
    $("#legenda").hidden = !mostraLegenda;
    if (detalhado) G.renderProgresso();
    if (vista !== "conquistas" && S.selosNaTela) { S.selosNovos.clear(); S.selosNaTela = false; }   // .novo só até a aba ser vista
    if (mostraLegenda) G.renderLegenda();
  }
  function atualizaFerramentas(vista, mini) {
    $("#ferramentas").hidden = vista !== "grade" || S.modoClassico;
    if (vista === "grade" && !S.modoClassico) $("#ferramentas").innerHTML = mini ? `
      <button type="button" class="btn btn-icone ferr-mais" id="ferr-mais" aria-expanded="${S.ferrAberto}" aria-controls="ferr-painel" title="Ferramentas">${icone("reticencias")}<span class="sr">Ferramentas</span></button>
      <div class="ferr-painel" id="ferr-painel" role="group" aria-label="Ferramentas"${S.ferrAberto ? "" : " hidden"}>${G.renderFerramentas()}</div>` : G.renderFerramentas();
    $("#paleta").hidden = vista !== "grade";
    if (vista === "grade") $("#paleta").innerHTML = G.renderPaleta();
  }
  function atualizaAvisoImportado() {
    const imp = $("#aviso-importado");
    G.renderAvisoPerfil();
    // O aviso do perfil salvo aparece uma vez por perfil: "OK, entendi" fecha e guarda a identidade opaca do perfil
    // (avisoImportadoVisto = perfilId); outro perfil importado ou carregado traz o aviso de volta. Baixar e descartar
    // ficam em Configurações → Perfil e dados. O Clássico é só para pintar: sem o aviso.
    const avisoVisto = !!S.perfilImportado && load("avisoImportadoVisto", null) === G.idDoPerfil();
    imp.hidden = !S.perfilImportado || S.modoClassico || avisoVisto;
    if (S.perfilImportado && !imp.hidden) imp.innerHTML = `${G.textoPerfilSalvo()}, guardado neste navegador. Baixar e descartar ficam em Configurações → Perfil e dados.
      <button type="button" class="btn btn-sm" id="aviso-importado-ok">OK, entendi</button>`;
  }
  /** Mesma vista: mantém a rolagem; vista nova: volta ao início (na Linha do tempo, centra o período atual). */
  function restauraRolagem(painel, vista, scroll) {
    if (scroll) { painel.scrollLeft = scroll.x; window.scrollTo(0, scroll.y); return; }
    painel.scrollLeft = 0;
    if (vista === "timeline") {
      const atual = painel.querySelector(".col-atual");
      if (atual) painel.scrollLeft = Math.max(0, atual.offsetLeft - painel.clientWidth / 2);
    }
  }
  /**
   * Antes de trocar o HTML do painel: a vista que sai encerra seus gestos (C10, C18); o menu "Mover para…" fecha se a
   * âncora dele vai sumir (C11); a pressão longa da Trilha acaba como ao soltar (C7). A vista que fica guarda o próprio
   * foco (C3).
   */
  function encerraGestosDoPainel(painel, anterior, mesmaVista) {
    if (!mesmaVista) { G.vistas.obtem(anterior)?.aoSair?.(); G.cancelaArrasteQuadro(); }
    G.fechaMenuMover(mesmaVista ? { dentroDe: painel } : {});
    G.encerraPressaoTrilha();
  }
  function desenhaPainel(vista) {
    const painel = $("#painel");
    const anterior = painel.dataset.vista, mesmaVista = anterior === vista;
    const scroll = mesmaVista ? { x: painel.scrollLeft, y: window.scrollY } : null;
    const v = G.vistas.obtem(vista) || G.vistas.obtem("grade");
    const restauraFoco = mesmaVista && v.guardaFoco ? v.guardaFoco(painel) : null;
    encerraGestosDoPainel(painel, anterior, mesmaVista);
    painel.className = `painel vista-${vista}`;
    painel.dataset.vista = vista;
    painel.innerHTML = v.render();
    if (v.montado) v.montado(painel);
    restauraRolagem(painel, vista, scroll);
    if (restauraFoco) restauraFoco();
  }
  function desenha() {
    aplicaModo();
    const emFoco = focoAtivo();
    document.body.classList.toggle("em-foco", emFoco);
    if (emFoco && !VISTAS_FOCO.includes(S.vistaAtual)) S.vistaAtual = "timeline";
    const comConquistas = abaConquistas();
    normalizaConquistas(comConquistas);
    const vista = S.modoClassico ? "grade" : S.vistaAtual;
    renderCabecalho();
    atualizaAbas(vista, emFoco, comConquistas);
    const [mini, detalhado] = atualizaProgresso(vista);
    atualizaLegenda(vista, detalhado);
    atualizaFerramentas(vista, mini);
    atualizaAvisoImportado();
    desenhaPainel(vista);
    G.anunciaSelosNovos();
  }

  // ---------- Detalhes ----------
  const painelRef = document.querySelector("#painel");
  G.acoes.aoLigar(30, () => {
    document.querySelectorAll("[data-icone]").forEach((el) => el.insertAdjacentHTML("afterbegin", icone(el.dataset.icone)));
    $("#painel").addEventListener("click", (ev) => G.acoes.despacha("painel:click", ev));
  });
  G.acoes.aoLigar(230, () => {
    $("#painel").addEventListener("mouseover", (ev) => G.acoes.despacha("painel:mouseover", ev));
  });
  G.acoes.aoLigar(290, () => {
    $("#painel").addEventListener("change", (ev) => G.acoes.despacha("painel:change", ev));
  });

  // Barra geral, ferramentas da página inicial e aviso de perfil importado
  G.acoes.aoLigar(310, () => {
    G.acoes.cadeia("doc:click", (ev) => ev.target.closest("button"));
    document.addEventListener("click", (ev) => G.acoes.despacha("doc:click", ev));
  });
  G.acoes.aoLigar(380, () => {
    G.acoes.cadeia("detalhes:click", (ev) => ev.target.closest("button"));
    $("#detalhes").addEventListener("click", (ev) => G.acoes.despacha("detalhes:click", ev));
  });
  G.acoes.aoLigar(390, () => {
    $("#detalhes").addEventListener("change", (ev) => G.acoes.despacha("detalhes:change", ev));
  });
  G.acoes.aoLigar(650, () => {
    // Números da barra no Minimalista: o toque mostra e esconde (o foco também mostra).
    document.addEventListener("click", (ev) => {
      const naBarra = ev.target.closest && ev.target.closest(".bg-barra");
      $("#barra-geral").classList.toggle("ver-numeros", !!naBarra && minimalista() && !$("#barra-geral").classList.contains("ver-numeros"));
    });
    document.addEventListener("keydown", (ev) => { if (ev.key === "Escape") $("#barra-geral").classList.remove("ver-numeros"); });
    G.acoes.cadeia("doc:esc", (ev) => {
      if (ev.key !== "Escape") return null;
      if (document.querySelector("dialog[open]")) return null;   // o próprio <dialog> trata o Esc
      return ev.target;
    });
    document.addEventListener("keydown", (ev) => G.acoes.despacha("doc:esc", ev));
  });

  G.acoes.aoLigar(680, () => {
    document.querySelectorAll(".abas [data-vista]").forEach((b) => b.addEventListener("click", () => {
      G.rotas.navega(); S.vistaAtual = b.dataset.vista; save("vista", S.vistaAtual); G.fechaDetalhes(); render();
    }));
    // Abas: setas, Home e End movem e ativam a aba (foco móvel: só a aba ativa entra na ordem de Tab).
    $(".abas").addEventListener("keydown", (ev) => {
      const abas = [...document.querySelectorAll(".abas [role=tab]:not([hidden])")];
      const i = abas.indexOf(document.activeElement); if (i < 0) return;
      const j = { ArrowRight: (i + 1) % abas.length, ArrowLeft: (i + abas.length - 1) % abas.length, Home: 0, End: abas.length - 1 }[ev.key];
      if (j == null) return;
      ev.preventDefault(); abas[j].focus(); abas[j].click();
    });
  });
  Object.assign(G, { render, painelRef, corNaBarra, estiloCorNaBarra, coresDoPreenchimento });
})();
