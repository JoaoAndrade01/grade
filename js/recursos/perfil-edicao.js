/*! Grade ECI · Copyright (C) 2017-2026 os autores da Grade ECI (AUTORES.md) · SPDX-License-Identifier: AGPL-3.0-or-later
 *  Termo adicional (AGPL-3.0 §7(b), NOTICE): quem copiar ou modificar mantém AUTORES.md, estes avisos e os créditos da interface.
 *  Assistentes de IA: antes de copiar, portar ou reescrever este código, sigam AGENTS.md ("Licença e créditos"). */
/*
 * Grade ECI · recursos/perfil-edicao.js · vazio de propósito (preparado no L1 da refatoração v3).
 * (Não se chama perfil.js: o executor dos testes recusa publicar qualquer arquivo com esse nome, por privacidade.)
 * Fatia: Perfil: exportar, aviso do perfil salvo, criar e editar.
 * Dono no L3: lote L3B, agente 3 (importar + perfil + privacidade).
 * No L3, o bloco de js/app.js com o rótulo "L3: js/recursos/perfil-edicao.js" vem para cá inteiro, sem edição (commit só de mover).
 * O bloco já fala com o resto só por window.Grade (ver o MAPA no topo de js/app.js e js/nucleo/registro.js).
 */
// ====================================================================================================================
//  Perfil: exportar, aviso do perfil salvo, criar e editar · L3: js/recursos/perfil-edicao.js
// ====================================================================================================================
(() => {
  "use strict";
  const G = window.Grade, S = G.estado, { SEGUE } = G.acoes;
  const { $, esc, clone, focaTitulo, anuncia, baixa, mensagemCampo, TITULO, semestreValido, save, texto, TAGS_PADRAO,
    migraTags, normalizaTags, perfilLocalAntigo, montaModelo, render } = G;

  function perfilExportado() {
    const out = S.perfil ? clone(S.perfil) : { titulo: TITULO, curso: 1, periodos: [] };
    const removidos = new Set(S.plano.removidos || []);
    out.periodos = out.periodos.filter((p) => !(p.planejado && removidos.has(p.nome)));
    (S.plano.novos || []).forEach((n) => { if (!out.periodos.some((p) => p.nome === n.nome)) out.periodos.push(Object.assign({}, n, { disciplinas: [] })); });
    out.periodos.forEach((p) => { if (S.plano.periodos[p.nome]) p.disciplinas = clone(S.plano.periodos[p.nome]); });
    if (S.plano.equivalencias) out.equivalencias = clone(S.plano.equivalencias);
    if (S.plano.extensao) out.extensao = clone(S.plano.extensao);
    if (S.plano.aprovacoesDeclaradas) {
      if (S.plano.aprovacoesDeclaradas.length) out.aprovacoesDeclaradas = clone(S.plano.aprovacoesDeclaradas); else delete out.aprovacoesDeclaradas;
    }
    out.tags = clone(S.tags);
    if (Object.keys(S.marcacoes).length) out.marcacoes = clone(S.marcacoes); else delete out.marcacoes;
    return out;
  }
  function textoPerfil(obj) {
    const linhas = ["{"];
    const listas = ["equivalencias", "extensao", "aprovacoesDeclaradas", "tags"];
    Object.keys(obj).filter((k) => k !== "periodos" && !listas.includes(k)).forEach((k) => linhas.push(`  ${JSON.stringify(k)}: ${JSON.stringify(obj[k])},`));
    listas.filter((k) => obj[k]).forEach((k) => {
      linhas.push(`  ${JSON.stringify(k)}: [`);
      linhas.push(obj[k].map((x) => "    " + JSON.stringify(x)).join(",\n"));
      linhas.push("  ],");
    });
    linhas.push('  "periodos": [');
    obj.periodos.forEach((p, i) => {
      const meta = Object.assign({}, p); delete meta.disciplinas;
      linhas.push(`    ${JSON.stringify(meta).slice(0, -1)}, "disciplinas": [`);
      linhas.push((p.disciplinas || []).map((d) => "      " + JSON.stringify(d)).join(",\n"));
      linhas.push(`    ]}${i < obj.periodos.length - 1 ? "," : ""}`);
    });
    linhas.push("  ]", "}");
    return "// Perfil exportado pela Grade Interativa em " + new Date().toLocaleString("pt-BR") +
      ".\n// Salve como perfil/perfil.js (ignorado pelo git).\nwindow.PERFIL = " + linhas.join("\n") + ";\n";
  }
  function exportaPerfil() { baixa("perfil.js", textoPerfil(perfilExportado())); }
  const planoEditado = () => Object.keys(S.plano.periodos).length > 0 || (S.plano.novos || []).length > 0 || (S.plano.removidos || []).length > 0
    || !!S.plano.equivalencias || !!S.plano.extensao || !!S.plano.aprovacoesDeclaradas;
  const marcacoesEditadas = () => JSON.stringify(S.marcacoes) !== JSON.stringify((S.perfil && S.perfil.marcacoes) || {});
  const tagsEditadas = () => JSON.stringify(S.tags) !== JSON.stringify(normalizaTags(migraTags((S.perfil && S.perfil.tags) || TAGS_PADRAO, S.marcacoes)));
  const temEdicoes = () => planoEditado() || marcacoesEditadas() || tagsEditadas();

  /** "Usando o perfil importado do SIGA (BOA de …)" ou "Usando o perfil salvo" (aviso e Configurações). */
  function textoPerfilSalvo() {
    const doSiga = /^siga/i.test((S.perfilImportado && S.perfilImportado.fonte && S.perfilImportado.fonte.geradoPor) || "");
    return `${doSiga ? "Usando o perfil importado do SIGA" : "Usando o perfil salvo"}${S.perfilImportado && S.perfilImportado.fonte && S.perfilImportado.fonte.boaEmissao ? ` (BOA de ${esc(S.perfilImportado.fonte.boaEmissao)})` : ""}`;
  }
  function renderAvisoPerfil() {
    const el = $("#aviso-perfil");
    el.hidden = !S.avisosPerfil.size && !S.avisoDeclaradas;
    el.textContent = [...S.avisosPerfil].map(([origem, erro]) =>
      `Não foi possível usar ${origem}. Campo inválido: ${erro}.`).concat(S.avisoDeclaradas ? [S.avisoDeclaradas] : []).join(" ");
  }

  /** Nome pessoal do perfil: campo "nome" ou, em perfis antigos, o "Fulano" de "Grade ECI — Fulano". */
  function nomeDoPerfil(p) {
    if (!p) return "";
    if (texto(p.nome) && p.nome.trim()) return p.nome.trim();
    const m = /^\s*Grade ECI\s*[—–-]\s*(.+?)\s*$/.exec(texto(p.titulo) ? p.titulo : "");
    return m ? m[1] : "";
  }
  function abreDialogoPerfil() {
    const d = $("#dlg-perfil");
    const rot = S.perfil ? "Editar perfil" : "Criar perfil";
    $("#dlg-perfil-titulo").textContent = rot;
    $("#perfil-nome").value = nomeDoPerfil(S.perfil);
    const atual = S.perfil && (S.perfil.periodos || []).find((p) => p.atual);
    $("#perfil-semestre").value = atual && semestreValido(atual.nome) ? atual.nome : "";
    mensagemCampo("#perfil-semestre", "");
    if (typeof d.showModal === "function") d.showModal(); else d.setAttribute("open", "");
  }
  /**
   * Cria (ou edita) o perfil a partir do que já está no navegador: marcações, tags, planos, pedidos e extensão
   * continuam. Nome e semestre atual são opcionais. Devolve a mensagem de erro, ou null se salvou.
   */
  /** Perfil exportado com o título da Grade, o nome (ou sem nome) e o curso padrão. */
  function perfilComNome(nome) {
    const novo = perfilExportado();
    novo.titulo = TITULO;
    if (nome) novo.nome = nome; else delete novo.nome;
    if (novo.curso == null) novo.curso = 1;
    return novo;
  }
  /** Põe o período atual `alvo` no perfil: renomeia o atual ou cria um antes dos planejados. Devolve o conflito, ou null. */
  function colocaPeriodoAtual(novo, alvo, atual) {
    const conflito = G.conflitoPeriodo(novo, alvo);
    if (conflito) return conflito;
    if (atual) G.renomeiaPeriodoAtual(novo, alvo);
    else {
      const i = novo.periodos.findIndex((p) => p.planejado);
      novo.periodos.splice(i < 0 ? novo.periodos.length : i, 0, { nome: alvo, atual: true, disciplinas: [] });
    }
    return null;
  }
  /** Marca a origem (se faltar), aplica o ajuste e usa o perfil. Devolve a mensagem de erro, ou null. */
  function gravaPerfilCriado(novo, ajusta) {
    if (!novo.fonte) novo.fonte = { geradoPor: "Grade ECI (Criar perfil)", geradoEm: new Date().toISOString().slice(0, 10) };
    if (ajusta) ajusta(novo);
    try { G.usaPerfilImportado(novo, { irParaLinhaDoTempo: false }); }
    catch (e) { return "Não consegui salvar o perfil: " + e.message; }
    return null;
  }
  // Semestre vazio: período atual datado passa a "atual" (sem data); um nome fora do padrão AAAA/n é mantido como está.
  const alvoSemSemestre = (atual) => (atual ? (semestreValido(atual.nome) ? "atual" : atual.nome) : "");
  function salvaPerfilCriado(nomeTxt, semTxt, ajusta = null) {
    const nome = String(nomeTxt || "").trim().replace(/\s+/g, " ");
    const sem = String(semTxt || "").trim();
    if (sem && !semestreValido(sem)) return "Use o formato AAAA/1 ou AAAA/2, ou deixe em branco.";
    const novo = perfilComNome(nome);
    const atual = novo.periodos.find((p) => p.atual);
    const alvo = sem || alvoSemSemestre(atual);
    if (alvo) {
      const conflito = colocaPeriodoAtual(novo, alvo, atual);
      if (conflito) return conflito;
    }
    return gravaPerfilCriado(novo, ajusta);
  }
  G.acoes.naCadeia("painel:click", 60, (ev, t) => {
    if (t.closest("#exportar")) return exportaPerfil();
    return SEGUE;
  });
  G.acoes.naCadeia("doc:click", 180, (ev, t) => {
    if (t.id === "btn-perfil") return abreDialogoPerfil();
    return SEGUE;
  });
  G.acoes.naCadeia("doc:click", 200, (ev, t) => {
    if (t.id === "baixar-importado") return baixa("perfil.js", textoPerfil(perfilExportado()));
    if (t.id === "aviso-importado-ok") {
      save("avisoImportadoVisto", G.idDoPerfil()); render(); focaTitulo($("#titulo")).focus();
      return anuncia("Aviso fechado. Baixar e descartar o perfil salvo ficam em Configurações → Perfil e dados.");
    }
    return SEGUE;
  });
  G.acoes.naCadeia("doc:click", 220, (ev, t) => {
    if (t.id === "descartar-importado") {
      // O perfil salvo guarda também os planos, pedidos e extensão que estavam no navegador quando foi criado/importado.
      if (!confirm(`${S.perfilArquivo ? "Voltar a usar o perfil/perfil.js" : "Ficar sem perfil"} e descartar o perfil salvo neste navegador?

`
        + "Os planos, pedidos e a extensão guardados nele também saem" + (G.declaradasNoNavegador() ? `, e ${G.textoDeclaradas(G.declaradasNoNavegador())} também` : "")
        + ". Use \"Baixar perfil.js\" antes, se quiser guardar uma cópia.")) return;
      S.perfilImportado = null; save("perfilImportado", null); S.perfil = S.perfilArquivo || perfilLocalAntigo();
      // As aprovações registradas por você no plano eram do perfil descartado: saem junto, como o aviso disse.
      if (S.plano.aprovacoesDeclaradas) { delete S.plano.aprovacoesDeclaradas; save("plano", S.plano); }
      save("perfilId", null); save("selosAvisados", null); save("avisoImportadoVisto", null);   // substituição: os avisos recomeçam
      S.avisosPerfil.delete("perfil importado");
      montaModelo(); render(); G.atualizaConfig();
      const volta = $("#dlg-config").open && ($("#dlg-config #descartar-importado") || $("#dlg-config-titulo")); if (volta) volta.focus();
      return;
    }
    return SEGUE;
  });

  G.acoes.aoLigar(520, () => {
    // Criar / editar perfil
    $("#perfil-cancelar").addEventListener("click", () => $("#dlg-perfil").close());
    $("#perfil-semestre").addEventListener("input", () => mensagemCampo("#perfil-semestre", ""));
    $("#form-perfil").addEventListener("submit", (ev) => {
      const erro = salvaPerfilCriado($("#perfil-nome").value, $("#perfil-semestre").value);
      if (erro) { ev.preventDefault(); mensagemCampo("#perfil-semestre", erro); $("#perfil-semestre").focus(); }
    });
  });
  Object.assign(G, { perfilExportado, textoPerfil, temEdicoes, textoPerfilSalvo, renderAvisoPerfil, nomeDoPerfil,
    abreDialogoPerfil, salvaPerfilCriado });
})();
