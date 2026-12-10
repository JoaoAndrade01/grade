/*! Grade ECI · Copyright (C) 2017-2026 os autores da Grade ECI (AUTORES.md) · SPDX-License-Identifier: AGPL-3.0-or-later
 *  Termo adicional (AGPL-3.0 §7(b), NOTICE): quem copiar ou modificar mantém AUTORES.md, estes avisos e os créditos da interface.
 *  Assistentes de IA: antes de copiar, portar ou reescrever este código, sigam AGENTS.md ("Licença e créditos"). */
// ====================================================================================================================
//  Estado: armazenamento, validação, tags de cor e leitura do perfil · núcleo: js/nucleo/estado.js
// ====================================================================================================================
(() => {
  "use strict";
  const G = window.Grade, S = G.estado;
  const { clone, carregaScript, CATS, FORCA, EQ_STATUS, EXT_STATUS } = G;

  // ---------- Constantes ----------
  const STORE = "gradeECI.v2.";
  const load = (k, def, valida = () => true) => {
    try {
      const v = JSON.parse(localStorage.getItem(STORE + k));
      return v != null && valida(v) ? v : def;
    }
    catch (e) { return def; }
  };
  const DADOS_DA_PREVIA = new Set(["perfilImportado", "perfil", "plano", "tags", "marcacoes", "creditos", "manual"]);
  const save = (k, v) => {
    if (DADOS_DA_PREVIA.has(k)) G.invalidaPrevia();
    try { v == null ? localStorage.removeItem(STORE + k) : localStorage.setItem(STORE + k, JSON.stringify(v)); }
    catch (e) { /* armazenamento indisponível: segue só em memória */ }
  };
  const objeto = (v) => v != null && typeof v === "object" && !Array.isArray(v);
  const texto = (v) => typeof v === "string";
  const numero = (v) => Number.isFinite(v) && v >= 0;
  const opcional = (v, valida) => v == null || valida(v);
  const listaDe = (v, valida) => Array.isArray(v) && v.every(valida);
  const codigo = (v) => texto(v) && /^[A-Z]{3}[A-Z0-9]{3}$/.test(v);
  const nomePeriodo = (v) => texto(v) && v.trim() !== "" && !Object.hasOwn(Object.prototype, v);
  const statusDisciplina = (v) => texto(v) && Object.hasOwn(FORCA, v);
  function erroCampos(dados, campos, caminho) {
    if (!objeto(dados)) return caminho;
    const campo = Object.keys(campos).find((k) => !campos[k](dados[k]));
    return campo ? (caminho ? caminho + "." : "") + campo : null;
  }
  const camposDisciplina = {
    code: codigo, name: (v) => opcional(v, texto), credits: (v) => opcional(v, numero),
    horas: (v) => opcional(v, numero), category: (v) => opcional(v, (c) => [1, 2, 3, 4, 5].includes(c)),
  };
  const dadosDisciplina = (d) => !erroCampos(d, camposDisciplina, "disciplina");
  const camposItem = {
    ...camposDisciplina,
    status: (v) => opcional(v, statusDisciplina), nota: (v) => opcional(v, (n) => texto(n) || numero(n)),
    equivale: (v) => opcional(v, codigo), aprovadaEm: (v) => opcional(v, texto), horarios: (v) => opcional(v, (h) => listaDe(h, texto)),
    dispensa: (v) => opcional(v, (d) => listaDe(d, (x) => codigo(x) || dadosDisciplina(x))),
  };
  const erroDisciplina = (d, caminho) => codigo(d) ? null : erroCampos(d, camposItem, caminho);
  const disciplinaValida = (d) => !erroDisciplina(d, "disciplina");
  const camposPeriodo = {
    nome: nomePeriodo, atual: (v) => opcional(v, (b) => typeof b === "boolean"),
    planejado: (v) => opcional(v, (b) => typeof b === "boolean"), nota: (v) => opcional(v, (n) => texto(n) || numero(n)),
    deduzido: (v) => opcional(v, (b) => typeof b === "boolean"),
  };
  const periodoValido = (p) => !erroCampos(p, camposPeriodo, "periodo")
    && opcional(p.disciplinas, (v) => listaDe(v, disciplinaValida));
  const pedidoValido = (e) => objeto(e) && codigo(e.pedida)
    && opcional(e.status, (v) => EQ_STATUS.includes(v)) && opcional(e.obs, texto)
    && (Array.isArray(e.cursadas)
      ? e.cursadas.every((c) => codigo(c) || (objeto(c) && codigo(c.code) && opcional(c.papel, (v) => ["conteudo", "horas"].includes(v))))
      : codigo(e.cursada));
  const extensaoValida = (a) => objeto(a) && opcional(a.nome, texto) && opcional(a.code, texto)
    && opcional(a.horas, numero) && opcional(a.periodo, texto) && opcional(a.status, (v) => EXT_STATUS.includes(v));
  const camposTag = {
    id: texto, nome: texto, cor: (v) => texto(v) && /^#[\da-f]{6}$/i.test(v),
    // "reprovado" é o antigo "Reprovação (não conta)": perfis e navegadores antigos continuam válidos e viram "Não conta".
    status: (v) => texto(v) && (Object.hasOwn(CONTA_COMO, v) || v === "reprovado"),
    barra: (v) => opcional(v, (x) => typeof x === "boolean"),
  };
  const tagsValidas = (v) => listaDe(v, (t) => !erroCampos(t, camposTag, "tag"));
  const marcacoesValidas = (v) => objeto(v) && Object.entries(v).every(([c, t]) => codigo(c) && texto(t));
  const listasValidas = (v) => opcional(v.equivalencias, (e) => listaDe(e, pedidoValido))
    && opcional(v.extensao, (e) => listaDe(e, extensaoValida));
  /** Erro de uma lista opcional do perfil: o caminho dela, se não for lista, ou o do primeiro item inválido. */
  function erroLista(lista, caminho, erroItem) {
    if (lista == null) return null;
    if (!Array.isArray(lista)) return caminho;
    for (const [i, x] of lista.entries()) {
      const erro = erroItem(x, `${caminho}[${i}]`);
      if (erro) return erro;
    }
    return null;
  }
  function erroPeriodo(periodo, caminho) {
    return erroCampos(periodo, camposPeriodo, caminho) || erroLista(periodo.disciplinas, caminho + ".disciplinas", erroDisciplina);
  }
  function erroPerfil(p) {
    if (!objeto(p)) return "objeto do perfil";
    if (!Array.isArray(p.periodos)) return "periodos";
    const erro = erroLista(p.periodos, "periodos", erroPeriodo)
      || erroLista(p.aprovacoesDeclaradas, "aprovacoesDeclaradas", (d, caminho) => window.PROGRESSO.erroDeclarada(d, caminho))
      || erroLista(p.tags, "tags", (t, caminho) => erroCampos(t, camposTag, caminho));
    if (erro) return erro;
    return erroCampos(p, {
      equivalencias: (v) => opcional(v, (e) => listaDe(e, pedidoValido)),
      extensao: (v) => opcional(v, (e) => listaDe(e, extensaoValida)),
      curso: (v) => opcional(v, (i) => Number.isInteger(i) && Array.isArray((window.courses || [])[i])),
      titulo: (v) => opcional(v, texto), subtitulo: (v) => opcional(v, texto), nome: (v) => opcional(v, texto),
      fonte: (v) => opcional(v, (f) => objeto(f) && opcional(f.boaEmissao, texto)
        && opcional(f.historicoAtual, (h) => ["automatico", "duvida", "escolhido"].includes(h))),
      marcacoes: (v) => opcional(v, marcacoesValidas),
      boa: (v) => opcional(v, (b) => objeto(b) && opcional(b.naoExplicitadasPresente, (x) => typeof x === "boolean")
        && listaDe(b.naoExplicitadas, (d) => dadosDisciplina(d)
        && numero(d.credits) && numero(d.ch) && (texto(d.grau) || numero(d.grau)))),
    }, "");
  }
  const planoValido = (p) => objeto(p) && listasValidas(p)
    && opcional(p.novos, (v) => listaDe(v, periodoValido))
    && opcional(p.removidos, (v) => listaDe(v, nomePeriodo))
    && (p.periodos === undefined || (objeto(p.periodos)
      && Object.entries(p.periodos).every(([nome, itens]) => nomePeriodo(nome) && listaDe(itens, disciplinaValida))));

  // ---------- Tags de cor (pincel) ----------
  // Cada tag tem um "status" que diz como ela entra nas contas:
  //   aprovado (concluída) · previsto (aprovação esperada, conta como cursando na barra)
  //   cursando · planejado · reprovado (não conta) · pendente (não conta)
  // Paleta padrão: Cursada (= cursada e aprovada, conta como concluída), Cursando e Planejada.
  const TAGS_PADRAO = [
    { id: "aprovada", nome: "Cursada", cor: "#16a34a", status: "aprovado" },
    { id: "cursando", nome: "Cursando", cor: "#2563eb", status: "cursando" },
    { id: "planejada", nome: "Planejada", cor: "#7c3aed", status: "planejado" },
  ];
  // Paleta padrão até 2026-11 (5 tags). Quem nunca a personalizou passa para a nova, mantendo as tags antigas
  // que ainda pintam alguma disciplina (assim nenhuma marcação muda de estado).
  const TAGS_PADRAO_V1 = [
    { id: "aprovada", nome: "Aprovada", cor: "#16a34a", status: "aprovado" },
    { id: "aprov-esperada", nome: "Aprovação esperada", cor: "#84cc16", status: "previsto" },
    { id: "cursando", nome: "Cursando", cor: "#2563eb", status: "cursando" },
    { id: "reprov-esperada", nome: "Reprovação esperada", cor: "#dc2626", status: "reprovado" },
    { id: "planejada", nome: "Planejada", cor: "#7c3aed", status: "planejado" },
  ];
  function migraTags(lista, marc) {
    if (!lista || JSON.stringify(lista) !== JSON.stringify(TAGS_PADRAO_V1)) return lista;
    const usadas = new Set(Object.values(marc || {}));
    return clone(TAGS_PADRAO).concat(TAGS_PADRAO_V1.filter((t) => usadas.has(t.id) && !TAGS_PADRAO.some((n) => n.id === t.id)));
  }
  // Cor de estados do perfil que não têm tag na paleta (perfis antigos): o cartão continua pintado.
  const COR_STATUS = {
    previsto: { id: "", nome: "Aprovação esperada", cor: "#84cc16", status: "previsto" },
    reprovado: { id: "", nome: "Reprovação esperada", cor: "#dc2626", status: "reprovado" },
  };
  const CONTA_COMO = { aprovado: "Concluída (cursada e aprovada)", previsto: "Aprovação esperada", cursando: "Em curso", planejado: "Planejada", pendente: "Não conta" };
  /**
   * Tags no formato atual: o antigo "Reprovação (não conta)" vira "Não conta" (os dois não contam no progresso) e
   * "Usar a cor desta tag na barra" vale para no máximo uma tag por tipo, nunca para "Não conta".
   */
  function normalizaTags(lista) {
    if (!Array.isArray(lista)) return lista;
    const naBarra = new Set();
    return lista.map((t) => {
      const n = { ...t, status: t.status === "reprovado" ? "pendente" : t.status };
      if (n.barra && n.status !== "pendente" && !naBarra.has(n.status)) naBarra.add(n.status);
      else delete n.barra;
      return n;
    });
  }

  // ---------- Estado ----------
  // Ordem de prioridade do perfil: importado pelo app (localStorage) > perfil/perfil.js > nenhum.
  S.avisosPerfil = new Map();
  function perfilOuAviso(p, origem) {
    const erro = erroPerfil(p);
    if (!erro) return p;
    S.avisosPerfil.set(origem, erro);
    return null;
  }
  function lerPerfilSalvo(chave, origem) {
    let salvo;
    try { salvo = localStorage.getItem(STORE + chave); } catch { return null; }
    if (salvo == null) return null;
    try { return perfilOuAviso(JSON.parse(salvo), origem); }
    catch {
      S.avisosPerfil.set(origem, "JSON inválido");
      return null;
    }
  }
  const perfilLocalAntigo = () => lerPerfilSalvo("perfil", "perfil antigo do navegador");
  // Barra do topo: atalhos fixados em Configurações (todos começam desafixados) e o seletor de modo.
  const ATALHOS = ["perfil", "importar", "tema", "privacidade", "referencias", "tags"];
  // Trilha dos requisitos na Grade (chave `destaque`): "segurar" (Ao segurar, padrão), "foco" (Ao passar o mouse, o antigo
  // "Em foco") ou "desligado". Migração pela regra literal: sem a chave, vale "segurar" (nada é gravado); "foco" e
  // "desligado" salvos continuam. A cadeia antiga `setas` migra (Ocultas → Desligado; Disciplina em foco e Todas → "foco")
  // e sai do objeto salvo.
  const TRILHAS = ["desligado", "segurar", "foco"];
  const VISTAS_FOCO = ["grade", "timeline", "cronograma", "conquistas"];
  const NOMES_VISTA = { optativas: "Optativas", pedidos: "Equivalências e Extensão / ACE", eci: "A ECI por trás da Grade", conquistas: "Conquistas" };
  // Filtro da estante (Todas | Obtidas | Faltam): só esconde cartões por CSS; padrão "todas".
  const FILTROS_CQ = ["todas", "obtidas", "faltam"];
  const focoAtivo = () => S.foco && !S.modoClassico && !!S.perfil;
  const abaConquistas = () => !S.modoClassico && (focoAtivo() || S.conquistasFora);
  // Modo clássico (padrão ao abrir): só a grade inteira numa tela e a paleta para pintar.
  // Desligado = modo Planejador, com as abas (linha do tempo, optativas, cronograma, pedidos).
  const abrirNoModoClassico = new URLSearchParams(window.location.search).get("modo") === "classico";
  /** Tags e marcações do pincel: as salvas neste navegador, as do perfil ou as padrão (migra as antigas). */
  function leTagsEMarcacoes() {
    S.tags = load("tags", null, tagsValidas) || (S.perfil && S.perfil.tags) || clone(TAGS_PADRAO);
    // marcações feitas com o pincel: código -> id da tag ("" = sem tag)
    S.marcacoes = load("marcacoes", null, marcacoesValidas) || (S.perfil && S.perfil.marcacoes) || (() => {
      const antigo = load("manual", {}, objeto); const m = {};   // migra o "✎ Marcar" da versão anterior
      Object.keys(antigo).filter(codigo).forEach((c) => { m[c] = antigo[c] === "aprovado" ? "aprovada" : ""; });
      return m;
    })();
    tiraMarcacoesVazias();
    S.tags = normalizaTags(migraTags(S.tags, S.marcacoes));
    gravaTagsConvertidas();
  }
  /** Marcação vazia ("" = sem tag) de versões anteriores: sai na carga, para não esconder o que o perfil traz (14aa). */
  function tiraMarcacoesVazias() {
    const vazias = Object.keys(S.marcacoes).filter((c) => S.marcacoes[c] === "");
    if (!vazias.length) return;
    S.marcacoes = clone(S.marcacoes);   // pode ser o objeto do perfil carregado: a limpeza não mexe nele
    vazias.forEach((c) => { delete S.marcacoes[c]; });
    try {   // regrava só quando as marcações vieram do armazenamento deste navegador
      if (load("marcacoes", null, marcacoesValidas)) localStorage.setItem(STORE + "marcacoes", JSON.stringify(S.marcacoes));
    } catch (e) { /* armazenamento indisponível: a limpeza vale só nesta visita */ }
  }
  function gravaTagsConvertidas() {
    try {   // grava a conversão das tags salvas neste navegador (a marcação continua apontando para o mesmo id)
      const salvas = localStorage.getItem(STORE + "tags");
      if (salvas && tagsValidas(JSON.parse(salvas)) && salvas !== JSON.stringify(S.tags)) localStorage.setItem(STORE + "tags", JSON.stringify(S.tags));
    } catch (e) { /* armazenamento indisponível: a conversão vale só nesta visita */ }
  }
  /** Opções do menu Exibir (migra a antiga "setas" para a Trilha). */
  function leExibir() {
    S.exibir = Object.assign({ codigo: true, notas: false, dificuldade: false, presenca: false, plano: false, situacao: true, destaque: "segurar" }, load("exibir", {}));
    if (Object.prototype.hasOwnProperty.call(S.exibir, "setas")) {
      if (!TRILHAS.includes(load("exibir", {}).destaque)) S.exibir.destaque = S.exibir.setas === "ocultas" ? "desligado" : "foco";
      delete S.exibir.setas; save("exibir", S.exibir);
    }
    if (!TRILHAS.includes(S.exibir.destaque)) S.exibir.destaque = "segurar";
  }
  /** Aprovações registradas por você no navegador: lidas item a item (um item inválido não derruba o plano inteiro). */
  function leDeclaradas() {
    S.avisoDeclaradas = "";
    if (S.plano.aprovacoesDeclaradas !== undefined) {
      const lidas = window.PROGRESSO.normalizaDeclaradas(S.plano.aprovacoesDeclaradas);
      if (lidas.ignoradas) S.avisoDeclaradas = `${lidas.ignoradas} ${lidas.ignoradas === 1 ? "aprovação registrada por você foi ignorada" : "aprovações registradas por você foram ignoradas"} por formato inválido.`;
      if (Array.isArray(S.plano.aprovacoesDeclaradas)) S.plano.aprovacoesDeclaradas = lidas.itens; else delete S.plano.aprovacoesDeclaradas;
    }
  }
  /** Lê o perfil e as preferências salvas (o perfil/perfil.js opcional, só por file://). Chamada por js/iniciar.js. */
  async function iniciaEstado() {
    if (location.protocol === "file:" && window.PERFIL === undefined) {
      await carregaScript("perfil/perfil.js").catch(() => { /* arquivo local opcional */ });
    }
    S.perfilArquivo = window.PERFIL === undefined ? null : perfilOuAviso(window.PERFIL, "perfil/perfil.js");
    S.perfilImportado = lerPerfilSalvo("perfilImportado", "perfil importado");
    S.perfil = S.perfilImportado || S.perfilArquivo || perfilLocalAntigo();
    leTagsEMarcacoes();
    S.pincel = null;                 // id da tag selecionada para pintar (null = clique abre detalhes)
    S.cadeado = load("cadeado", false, (v) => typeof v === "boolean"); // protege as cursadas contra alterações manuais
    S.atalhos = load("atalhos", [], (v) => listaDe(v, (x) => ATALHOS.includes(x)));
    S.ocultarSeletor = load("ocultarSeletor", false, (v) => typeof v === "boolean");
    S.celTab = null;                 // célula do cronograma que entra na ordem de Tab (foco móvel)
    S.consultado = null;             // toque: cartão consultado, à espera do segundo toque que marca
    S.seletorECI = false;            // paleta "ECI por trás" (só nesta visita): destaca os cartões com experiência
    leExibir();
    S.filtroNivel = load("filtroNivel", [], (v) => listaDe(v, numero));   // níveis de dificuldade em destaque (vazio = todos)
    S.progressoAberto = load("progressoAberto", false);
    // Foco (Planejador): ficam Grade, Linha do tempo e Cronograma; o concluído some e aparecem a fase e as conquistas.
    S.foco = load("foco", false, (v) => typeof v === "boolean");
    S.tom = load("tom", "zoeira", (v) => v === "zoeira" || v === "discreto");
    // Aba Conquistas (Planejador): com o Foco ligado e, se Configurações → Conquistas permitir, também fora do Foco.
    S.conquistasFora = load("conquistasFora", false, (v) => typeof v === "boolean");
    S.filtroCq = load("filtroConquistas", "todas", (v) => FILTROS_CQ.includes(v));
    S.infoLivreAberta = false;      // explicação dos números da livre escolha (ⓘ do detalhamento), só nesta visita
    S.modoClassico = abrirNoModoClassico || load("modoClassico", true);
    S.creditosManuais = load("creditos", {}, (v) => objeto(v)
      && Object.entries(v).every(([k, n]) => Object.hasOwn(CATS, k) && numero(n))); // categoria -> créditos extras
    S.plano = { periodos: {}, novos: [], ...load("plano", {}, planoValido) }; // edições de planejamento
    leDeclaradas();
    S.vistaAtual = load("vista", S.perfil ? "timeline" : "grade");   // aba do Planejador
    S.filtros = Object.assign({ busca: "", grupo: "2", prefixo: "", liberadas: false, ocultarFeitas: true, cabe: false, alvo: "", ativas: true, acesas: false }, load("filtros", {}));
    S.cronoPeriodo = load("cronoPeriodo", null);
    S.cronoSel = null;
    S.cronoSlot = null;   // célula escolhida para "busca por horário"
    S.proposta = null;    // { periodo, itens: [{code, horarios}] }
    S.M = null; // modelo calculado (ver montaModelo)
  }
  Object.assign(G, { STORE, load, save, objeto, texto, nomePeriodo, erroPerfil, TAGS_PADRAO, migraTags, COR_STATUS,
    CONTA_COMO, normalizaTags, perfilLocalAntigo, ATALHOS, TRILHAS, VISTAS_FOCO, NOMES_VISTA, FILTROS_CQ, focoAtivo,
    abaConquistas, iniciaEstado });
})();
