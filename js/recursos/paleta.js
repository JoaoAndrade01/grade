/*! Grade ECI · Copyright (C) 2017-2026 os autores da Grade ECI (AUTORES.md) · SPDX-License-Identifier: AGPL-3.0-or-later
 *  Termo adicional (AGPL-3.0 §7(b), NOTICE): quem copiar ou modificar mantém AUTORES.md, estes avisos e os créditos da interface.
 *  Assistentes de IA: antes de copiar, portar ou reescrever este código, sigam AGENTS.md ("Licença e créditos"). */
/*
 * Grade ECI · recursos/paleta.js · vazio de propósito (preparado no L1 da refatoração v3).
 * Fatia: Paleta do pincel, consulta por toque e editor de tags.
 * Dono no L3: lote L3A, agente 1 (grade + paleta + destaque).
 * No L3, o bloco de js/app.js com o rótulo "L3: js/recursos/paleta.js" vem para cá inteiro, sem edição (commit só de mover).
 * O bloco já fala com o resto só por window.Grade (ver o MAPA no topo de js/app.js e js/nucleo/registro.js).
 */
// ====================================================================================================================
//  Paleta do pincel, consulta por toque e editor de tags · L3: js/recursos/paleta.js
// ====================================================================================================================
(() => {
  "use strict";
  const G = window.Grade, S = G.estado, { SEGUE } = G.acoes;
  const { $, esc, clone, anuncia, save, TAGS_PADRAO, CONTA_COMO, statusPerfil, tagPorId, statusDaTag, tagDe,
    situacaoOrigem, render } = G;

  /** Cor do texto (preto/branco) com melhor contraste sobre a cor de fundo `hex` (WCAG, luminância relativa). */
  function corTextoSobre(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || ""); if (!m) return "#fff";
    const [r, g, b] = [0, 2, 4].map((i) => { const c = parseInt(m[1].slice(i, i + 2), 16) / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); });
    const L = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    return (L + 0.05) / 0.05 > 1.05 / (L + 0.05) ? "#111" : "#fff";
  }

  /**
   * Paleta flutuante (fixa embaixo da tela): escolhe a tag do pincel.
   * No modo clássico sempre há um pincel ativo (clique = pintar). No Planejador existe a opção
   * "Detalhes" (pincel nulo): o clique abre o painel da disciplina.
   */
  /** Quantas disciplinas da grade têm cada tag. */
  function contaTags() {
    const conta = {};
    S.M.grade.forEach((c) => { if (!c.code) return; const t = tagDe(c.code); if (t && t.id) conta[t.id] = (conta[t.id] || 0) + 1; });
    return conta;
  }
  const botaoPaleta = (id, rotulo, cor, extra = "") => {
    const on = S.pincel === id;
    return `<button type="button" class="pal-btn${on ? " on" : ""}" data-pincel="${esc(id)}" aria-pressed="${on}"
        ${cor ? `style="--tag:${esc(cor)};--tag-txt:${corTextoSobre(cor)}"` : ""} ${extra}>
        ${cor ? `<i class="pal-cor"></i>` : ""}<span>${rotulo}</span></button>`;
  };
  /** Consulta por toque: situação e origem da disciplina consultada, no próprio painel da paleta. */
  function htmlConsulta(pinc) {
    const jaTem = S.consultado && tagDe(S.consultado) && pinc && S.marcacoes[S.consultado] === pinc.id;
    if (!S.consultado || !pinc) return "";
    const so = situacaoOrigem(S.consultado), i = S.M.info(S.consultado);
    return `<p class="consulta" id="consulta" role="status">${esc(S.consultado)} · ${esc(i ? i.name : "")}: ${esc(so.rot)} · ${so.origem ? esc(so.origem) : "sem marcação"}.
        ${jaTem ? `Toque de novo para tirar a tag ${esc(pinc.nome)}.` : `Toque de novo para marcar como ${esc(pinc.nome)}.`}
        ${S.modoClassico ? "" : `<button type="button" class="btn btn-sm" id="consulta-detalhes">Detalhes</button>`}</p>`;
  }
  function renderPaleta() {
    const conta = contaTags();
    const botao = botaoPaleta;
    const pinc = tagPorId(S.pincel);
    const consulta = htmlConsulta(pinc);
    return `${consulta}<div class="pal-trilho" role="toolbar" aria-label="Paleta: escolha a tag e clique nas disciplinas">
      ${S.modoClassico ? "" : botao("__detalhes", `${icone("detalhes")} Detalhes`, null, 'title="Clique abre os detalhes da disciplina"')}
      ${S.modoClassico ? "" : `<button type="button" class="pal-btn pal-eci${S.seletorECI ? " on" : ""}" id="pal-eci" aria-pressed="${S.seletorECI}"
        title="Destaca as disciplinas com experiência de A ECI por trás da Grade">${icone("eci")} <span>ECI por trás</span></button>`}
      ${S.tags.map((t) => botao(t.id, `${esc(t.nome)}${conta[t.id] ? ` <small>${conta[t.id]}</small>` : ""}`, t.cor, `title="${esc(CONTA_COMO[t.status] || "")}"`)).join("")}
      ${S.modoClassico ? botao("", `${icone("borracha")} Limpar`, null, 'title="Limpar: tira a tag da disciplina"')
        : botao("", `${icone("borracha")} Borracha`, null, 'title="Tirar a tag"')}
      ${S.modoClassico ? "" : G.botaoRegistrar("pal-btn pal-registrar", "btn-registrar")}
      <button type="button" class="pal-btn pal-icone" id="editar-tags" title="Editar tags" aria-label="Editar tags">${icone("tags")}</button>
      <button type="button" class="pal-btn pal-icone pal-cadeado" id="cadeado" aria-pressed="${S.cadeado}" aria-label="Proteger disciplinas cursadas"
        title="${S.cadeado ? "Cursadas protegidas: clique para liberar alterações" : "Proteger as cursadas contra alterações"}">${icone(S.cadeado ? "cadeado" : "cadeado-aberto")}</button>
    </div>
    ${S.seletorECI ? `<p class="dica-eci" id="dica-eci">Escolha um cartão destacado para abrir a experiência. As outras disciplinas ficam inativas até você desligar “ECI por trás”.</p>` : ""}`;
  }

  /** Editor de tags (no painel lateral). */
  function abreEditorTags() {
    const box = $("#detalhes");
    box.innerHTML = `<header><span class="cat-pill">Tags</span><button type="button" class="fechar" aria-label="Fechar">${icone("fechar")}</button></header>
      <h3>Tags de cor</h3>
      <p class="det-meta">Cada tag pinta as disciplinas e diz como elas entram na barra de progresso.</p>
      <ul class="lista tags-edit">${S.tags.map((t, k) => `<li>
        <input type="color" value="${esc(t.cor)}" data-tagcor="${k}" aria-label="Cor da tag ${esc(t.nome)}">
        <input class="campo campo-sm" value="${esc(t.nome)}" data-tagnome="${k}" aria-label="Nome da tag ${k + 1}">
        <select class="campo campo-sm" data-tagstatus="${k}" aria-label="Como a tag ${esc(t.nome)} conta no progresso">${Object.entries(CONTA_COMO).map(([v, n]) => `<option value="${v}" ${t.status === v ? "selected" : ""}>${n}</option>`).join("")}</select>
        <button type="button" class="x" data-tagdel="${k}" title="Apagar tag" aria-label="Apagar a tag ${esc(t.nome)}">${icone("fechar", 16)}</button>
        ${t.status !== "pendente" ? `<label class="check tag-barra"><input type="checkbox" data-tagbarra="${k}" ${t.barra ? "checked" : ""}> Usar a cor desta tag na barra</label>` : ""}</li>`).join("")}</ul>
      <p class="dica">Na barra, cada tipo (concluída, prevista, cursando, planejada) usa a cor de no máximo uma tag; sem escolha, a cor padrão.</p>
      <div class="add"><button type="button" class="btn btn-sm" id="tag-nova">${icone("mais", 16)} Nova tag</button>
      <button type="button" class="btn btn-sm btn-ghost" id="tag-padrao">Restaurar padrão</button></div>`;
    G.mostraPainel();
    box.dataset.alvo = "tags";
  }
  /** Salva e redesenha o editor de tags devolvendo o foco ao mesmo controle (o redesenho troca o HTML do painel). */
  /** Controle do editor de tags com o foco: o atributo data-tag*, o valor dele e o id. */
  function controleComFoco(box) {
    const a = document.activeElement;
    const dentro = !!a && box.contains(a);
    const attr = dentro ? [...a.attributes].find((x) => x.name.startsWith("data-tag")) : null;
    return { attr, k: attr && attr.value, id: dentro && a.id };
  }
  /** O mesmo controle depois do redesenho; sem ele (ex.: a opção da barra some ao virar "Não conta"), o tipo da mesma tag. */
  function mesmoControle(box, { attr, k, id }) {
    const porTag = attr && (box.querySelector(`[${attr.name}="${CSS.escape(k)}"]`) || box.querySelector(`[data-tagstatus="${CSS.escape(k)}"]`));
    return porTag || (id && document.getElementById(id));
  }
  function salvaTags() {
    const box = $("#detalhes");
    const antes = controleComFoco(box);
    save("tags", S.tags); render(); abreEditorTags();
    const alvo = mesmoControle(box, antes);
    if (alvo) alvo.focus();
  }

  /** Cadeado ligado: aprovadas pelo perfil ou marcadas como Cursada (tag que conta como concluída) não mudam. */
  function protegida(code) {
    if (!S.cadeado || !code) return false;
    if (statusPerfil(code) === "aprovado") return true;
    return Object.prototype.hasOwnProperty.call(S.marcacoes, code) && statusDaTag(S.marcacoes[code]) === "aprovado";
  }
  /** Aplica a tag `id` à disciplina; "" (Limpar, Borracha, sem tag) ou null apaga a marcação e volta ao estado anterior (14aa). */
  function marca(code, id) {
    if (protegida(code)) { anuncia(`${code} está protegida pelo cadeado. Desligue o cadeado na paleta para alterar.`); return; }
    if (id) S.marcacoes[code] = id; else delete S.marcacoes[code];
    save("marcacoes", S.marcacoes);
    render(); G.reabreDetalhes();
  }
  /** Clique com o pincel: aplica a tag; clicar de novo com a mesma tag tira a tag. */
  function pinta(code) {
    if (protegida(code)) {   // Planejador: o clique continua mostrando os detalhes e o destaque; Clássico: só o anúncio
      if (!S.modoClassico) { G.destaca(code); G.abreDetalhes({ code }); }
      anuncia(`${code} está protegida pelo cadeado. Desligue o cadeado na paleta para alterar.`);
      return;
    }
    const atual = tagDe(code);
    marca(code, atual && atual.id === S.pincel ? "" : S.pincel);
  }

  // ---------- Eventos ----------
  // Toque: não há hover nem `title`. A primeira ativação de um cartão só consulta (situação e origem em texto,
  // no próprio painel da paleta); a segunda, no mesmo cartão, aplica o pincel. Mouse e teclado marcam de uma vez.
  S.toqueEm = 0;
  const porToque = () => Date.now() - S.toqueEm < 1200;
  function consulta(code) {
    S.consultado = code;
    G.destaca(code);
    $("#paleta").innerHTML = renderPaleta();
    const so = situacaoOrigem(code);
    anuncia(`${code}: ${so.rot}, ${so.origem || "sem marcação"}. Toque de novo para aplicar a tag.`);
  }


  G.acoes.aoLigar(10, () => {
    document.addEventListener("touchstart", () => { S.toqueEm = Date.now(); }, { capture: true, passive: true });
    document.addEventListener("pointerdown", (ev) => { if (ev.pointerType === "touch") S.toqueEm = Date.now(); }, true);
  });
  // Pincel num cartão: por toque, a primeira ativação só consulta; senão, aplica a tag.
  function pincelNoCartao(code) {
    if (porToque() && S.consultado !== code && !protegida(code)) return consulta(code);
    S.consultado = null; return pinta(code);
  }
  G.acoes.naCadeia("painel:click", 90, (ev, t) => {
    // cartões
    const el = t.closest(".card"); if (!el) return;
    // "ECI por trás" e o pincel só agem na Grade; nas outras vistas o clique abre os detalhes.
    const naGrade = S.modoClassico || S.vistaAtual === "grade";
    if (S.seletorECI && naGrade && el.dataset.code && window.ECI.tem(el.dataset.code)) return window.ECI.abre(el.dataset.code, G.contextoECI(), el);
    if (S.pincel !== null && el.dataset.code && naGrade) return pincelNoCartao(el.dataset.code);
    return SEGUE;
  });
  G.acoes.naCadeia("doc:click", 70, (ev, t) => {
    if (t.dataset.pincel != null) { S.consultado = null; S.pincel = t.dataset.pincel === "__detalhes" ? null : t.dataset.pincel; S.seletorECI = false; return render(); }
    if (t.id === "pal-eci") {
      S.seletorECI = !S.seletorECI; if (S.seletorECI) { S.pincel = null; G.fechaDetalhes(); }
      render(); $("#pal-eci").focus();
      return anuncia(S.seletorECI ? "ECI por trás ligado: escolha uma disciplina destacada." : "ECI por trás desligado.");
    }
    return SEGUE;
  });
  G.acoes.naCadeia("doc:click", 90, (ev, t) => {
    if (t.id === "consulta-detalhes") {   // ao fechar, o foco volta ao cartão consultado (o botão some com a consulta)
      const c = S.consultado; S.consultado = null; $("#paleta").innerHTML = renderPaleta();
      const cartao = c && document.querySelector(`#painel .card[data-code="${CSS.escape(c)}"]`);
      return c && G.abrePainel({ target: cartao || t, detail: ev.detail }, () => G.abreDetalhes({ code: c }));
    }
    if (t.id === "editar-tags") return G.abrePainel(ev, abreEditorTags);
    if (t.id === "cadeado") {
      S.cadeado = !S.cadeado; save("cadeado", S.cadeado); render(); $("#cadeado").focus(); G.atualizaConfig();
      return anuncia(S.cadeado ? "Cadeado ligado: as cursadas estão protegidas." : "Cadeado desligado: as cursadas podem ser alteradas.");
    }
    return SEGUE;
  });
  G.acoes.naCadeia("doc:click", 130, (ev, t) => {
    if (t.id === "btn-tags") return G.abrePainel(ev, abreEditorTags);
    return SEGUE;
  });
  G.acoes.naCadeia("detalhes:click", 30, (ev, t) => {
    // editor de tags
    if (t.dataset.tagdel != null) {
      const k = +t.dataset.tagdel, id = S.tags[k].id;
      if (!confirm(`Apagar a tag "${S.tags[k].nome}"? As disciplinas marcadas com ela ficam sem tag.`)) return;
      S.tags.splice(k, 1);
      Object.keys(S.marcacoes).forEach((c) => { if (S.marcacoes[c] === id) delete S.marcacoes[c]; });
      save("marcacoes", S.marcacoes); if (S.pincel === id) S.pincel = null; return salvaTags();
    }
    if (t.id === "tag-nova") { S.tags.push({ id: "tag-" + Date.now().toString(36), nome: "Nova tag", cor: "#f59e0b", status: "pendente" }); return salvaTags(); }
    if (t.id === "tag-padrao") { if (confirm("Restaurar as tags padrão?")) { S.tags = clone(TAGS_PADRAO); return salvaTags(); } return; }
    return SEGUE;
  });
  G.acoes.naCadeia("detalhes:change", 10, (ev, t) => {
    if (t.dataset.tagcor != null) { S.tags[+t.dataset.tagcor].cor = t.value; return salvaTags(); }
    if (t.dataset.tagnome != null) { S.tags[+t.dataset.tagnome].nome = t.value.trim() || S.tags[+t.dataset.tagnome].nome; return salvaTags(); }
    if (t.dataset.tagstatus != null) {
      const tg = S.tags[+t.dataset.tagstatus]; tg.status = t.value;
      if (tg.barra && (tg.status === "pendente" || S.tags.some((x) => x !== tg && x.barra && x.status === tg.status))) delete tg.barra;
      return salvaTags();
    }
    if (t.dataset.tagbarra != null) {
      const tg = S.tags[+t.dataset.tagbarra];
      S.tags.forEach((x) => { if (x.status === tg.status) delete x.barra; });   // no máximo uma tag por tipo
      if (t.checked) tg.barra = true;
      return salvaTags();
    }
    return SEGUE;
  });
  G.acoes.naCadeia("doc:esc", 10, () => {
    if (S.consultado) { S.consultado = null; $("#paleta").innerHTML = renderPaleta(); return; }
    if (S.seletorECI) { S.seletorECI = false; render(); return; }
    if (S.pincel !== null && !S.modoClassico) { S.pincel = null; render(); }
    return SEGUE;
  });
  Object.assign(G, { renderPaleta, abreEditorTags, protegida, marca, pinta });
})();
