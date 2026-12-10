/*! Grade ECI · Copyright (C) 2017-2026 os autores da Grade ECI (AUTORES.md) · SPDX-License-Identifier: AGPL-3.0-or-later
 *  Termo adicional (AGPL-3.0 §7(b), NOTICE): quem copiar ou modificar mantém AUTORES.md, estes avisos e os créditos da interface.
 *  Assistentes de IA: antes de copiar, portar ou reescrever este código, sigam AGENTS.md ("Licença e créditos"). */
// ====================================================================================================================
//  Peças de renderização: cartão, coluna, ícone de estado, botões que acendem · núcleo: js/nucleo/pecas.js
// ====================================================================================================================
(() => {
  "use strict";
  const G = window.Grade, S = G.estado;
  const { esc, decimal, fmt, rotulo, ROTULO, statusPerfil, tagPorId, fonteDe, seloGuia } = G;

  // ---------- Renderização: peças ----------
  const metaDe = (code, valor, cat) =>
    [code, valor != null ? `${fmt(valor)} ${cat == 5 || valor >= 30 ? "h" : "cr"}` : null].filter(Boolean).join(" · ");

  /** Situação e origem em texto (nunca só por cor): marcação do pincel, registro do perfil ou nenhuma. */
  function situacaoOrigem(code) {
    if (Object.prototype.hasOwnProperty.call(S.marcacoes, code)) {
      const t = tagPorId(S.marcacoes[code]);
      return { rot: t ? t.nome : "Sem tag", origem: "marcação" };
    }
    const s = statusPerfil(code);
    if (s === "aprovado" && fonteDe(code) === "declarado") return { rot: ROTULO[s], origem: ORIGEM_DECL };
    return s === "pendente" ? { rot: "Pendente", origem: null } : { rot: ROTULO[s], origem: "perfil" };
  }
  const ORIGEM_DECL = "registrada por você";

  /**
   * Ícone de estado do cartão (PC-08, WCAG 1.4.1): a situação não depende só da cor. O ícone é decorativo; a
   * situação e a origem vão em texto no nome acessível (`.sr`), no primeiro toque (14h) e nos detalhes.
   */
  // Ícones Lucide por estado; o `data-estado` é estável (os testes e o CSS apontam para ele, não para o desenho).
  const ICONE_ESTADO = { aprovado: "circulo-check", previsto: "relogio", cursando: "carregando", planejado: "circulo-tracejado",
    reprovado: "circulo-x", equivalencia: "equivalencias", marcacao: "lapis", declarada: "quadrado-check" };
  const ESTADO_DO_STATUS = { aprovado: "aprovado", previsto: "previsto", cursando: "cursando", planejado: "planejado", reprovado: "reprovado", analise: "equivalencia" };
  const ICONE_MARCACAO = "marcacao";
  const ICONE_DECLARADA = "declarada";   // aprovação registrada por você: distinta do ícone do registro importado (PC-08)
  /** Ícone de um estado (`data-estado`) para textos fora do cartão: legenda do detalhamento, detalhes, etiquetas. */
  const iconeEstado = (estado, tam = 14) => `<span class="ico-estado" data-estado="${estado}" aria-hidden="true">${icone(ICONE_ESTADO[estado], tam)}</span>`;
  function estadoHtml(estado) {
    return estado && ICONE_ESTADO[estado] ? `<span class="estado e-${estado}" data-estado="${estado}" aria-hidden="true">${icone(ICONE_ESTADO[estado], 14)}</span>` : "";
  }
  // Mantém o numeral final junto à palavra anterior, sem mudar o nome no modelo nem no texto oculto.
  const nomeVisivelDoCartao = (nome) => esc(nome).replace(/(\S) +([IVXLCDM]{1,3}|\d{1,3})$/, "$1&nbsp;$2");

  /**
   * Nome visível e nome acessível do cartão. Com situação, o nome visível fica fora da árvore de acessibilidade e um
   * único texto oculto diz "Nome, Situação · origem" (dois elementos separados geravam "Nome , Situação").
   */
  function nomeDoCartao(nome, estado, texto) {
    const visivel = estadoHtml(estado) + nomeVisivelDoCartao(nome);
    if (!texto) return `<span class="nome">${visivel}</span>`;
    return `<span class="nome" aria-hidden="true">${visivel}</span><span class="sr">${esc(nome)}, ${esc(texto)}</span>`;
  }

  const registroDoCard = (o) => o.ri != null ? `data-reg="${o.ri}" data-status="${esc(o.status)}"${o.transferida ? " data-transferida" : ""}${o.declarada ? " data-declarada" : ""}` : "";
  const estiloDoCard = (fill) => fill ? `style="--ok:${fill.ok}%;--prev:${fill.prev}%;--plan:${fill.plan}%;--fill-analise:${fill.analise ?? fill.plan}%;${fill.cores || ""}"` : "";
  const tituloDoCard = (o, temAviso) => `title="${esc(ROTULO[o.status] || "")}${o.titulo ? " · " + esc(o.titulo) : ""}${temAviso ? " — " + esc(o.aviso.join("; ")) : ""}"`;
  function atributosDoCard(o, temAviso) {
    return [
      `class="card s-${esc(o.status)} cat-${esc(o.cat)}${temAviso ? " tem-aviso" : ""}${o.classe ? " " + o.classe : ""}"`,
      o.code ? `data-code="${esc(o.code)}"` : "",
      o.periodo ? `data-periodo="${esc(o.periodo)}"` : "",
      registroDoCard(o),
      o.idx != null ? `data-idx="${o.idx}"` : "",
      o.inerte ? "inert" : "",
      estiloDoCard(o.fill),
      tituloDoCard(o, temAviso),
    ].join(" ");
  }
  function notaDoCard(o) {
    const nota = o.nota != null && o.nota !== "" ? (typeof o.nota === "number" ? decimal(o.nota) : o.nota) : null;
    return nota != null ? `<span class="nota">${esc(nota)}</span>` : "";
  }
  const nomeDoCard = (o) => nomeDoCartao(o.name, o.semIcone ? "" : o.icone || ESTADO_DO_STATUS[o.status],
    ESTADO_DO_STATUS[o.status] && ROTULO[o.status] ? ROTULO[o.status] + (o.origem ? " · " + o.origem : "") : "");
  const metaDoCard = (o) => o.semMeta ? "" : `<span class="meta">${o.code ? seloGuia(o.code, true) + " " : ""}${esc(o.meta)}</span>`;
  function card(o) {
    const temAviso = o.aviso && o.aviso.length;
    const attrs = atributosDoCard(o, temAviso);
    return `<button type="button" ${attrs}>
      ${notaDoCard(o)}
      ${temAviso ? `<span class="aviso" aria-label="aviso">!</span>` : ""}
      ${nomeDoCard(o)}
      ${o.sub ? `<span class="sub">${o.sub}</span>` : ""}
      ${metaDoCard(o)}
    </button>`;
  }

  function coluna(titulo, chips, cards, extraClasse = "", notas = "", attrs = "") {
    return `<section class="coluna ${extraClasse}"${attrs ? " " + attrs : ""}>
      <header class="col-topo"><h2>${esc(titulo)}</h2><div class="chips">${chips}</div></header>
      ${notas}
      <div class="col-cards">${cards || `<p class="vazio">—</p>`}</div>
    </section>`;
  }
  /**
   * Botão que acende (um por opção, sem caixa de marcar): ligado = aceso, com aria-pressed. Ícone + texto mostra os dois;
   * Só ícones, só o ícone (o nome fica no `title` e no nome acessível, pelo `.rot`). O `data-*` é a chave do foco.
   */
  const botaoAceso = (attrs, ligado, ic, nome, dica = nome) =>
    `<button type="button" class="ctl aceso" ${attrs} aria-pressed="${!!ligado}" title="${esc(dica)}">${rotulo(icone(ic, 16), nome)}</button>`;

  // ---------- Vista: Linha do tempo ----------
  function semPerfil(texto) {
    return `<div class="sem-perfil">
      <h2>Nenhum perfil carregado</h2>
      <p>${texto}</p>
      <p>Use <b>Criar perfil</b> para começar do zero, ou <b>Importar do SIGA</b> com os PDFs do Histórico e do BOA.
      Também dá para carregar um <code>perfil.js</code> pronto pelo painel de importação.</p></div>`;
  }
  Object.assign(G, { metaDe, situacaoOrigem, ORIGEM_DECL, ESTADO_DO_STATUS, ICONE_MARCACAO, ICONE_DECLARADA,
    iconeEstado, nomeDoCartao, card, coluna, botaoAceso, semPerfil });
})();
