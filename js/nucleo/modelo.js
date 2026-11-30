// ====================================================================================================================
//  Modelo: currículo + catálogo + perfil, status, totais e textos de estimativa · núcleo: js/nucleo/modelo.js
// ====================================================================================================================
(() => {
  "use strict";
  const G = window.Grade, S = G.estado;
  const { esc, fmt, CATS, FORCA, CICLO_BASICO, semestreValido, semIdx, parseHorarios, montaRegistros, concluido,
    emCurso, save, COR_STATUS } = G;

  // Listas editáveis no app (o navegador guarda as edições até exportar)
  const getEq = () => S.plano.equivalencias || (S.perfil && S.perfil.equivalencias) || [];
  const getExt = () => S.plano.extensao || (S.perfil && S.perfil.extensao) || [];
  /** Aprovações registradas por você (plano sobre perfil), um item por código: vale o último. */
  const getDecl = () => window.PROGRESSO.normalizaDeclaradas(S.plano.aprovacoesDeclaradas || (S.perfil && S.perfil.aprovacoesDeclaradas) || []).itens;
  function setLista(chave, arr) { S.plano[chave] = arr; save("plano", S.plano); montaModelo(); G.render(); }

  // ---------- Modelo ----------
  function montaModelo() {
    const cursoId = S.perfil && S.perfil.curso != null ? S.perfil.curso : 1;
    const grade = ((window.courses || [])[cursoId] || []).map((c, i) =>
      Object.assign({}, c, { idx: i, category: c.category || 1 }));
    const codigosGrade = new Set(grade.map((c) => c.code).filter(Boolean));
    const catalogo = ((window.optativas || {})[cursoId] || []).filter((o) => !codigosGrade.has(o.code));
    const removidos = new Set(S.plano.removidos || []);
    const base = ((S.perfil && S.perfil.periodos) || []).filter((p) => !(p.planejado && removidos.has(p.nome))).map((p) => ({ ...p }));
    (S.plano.novos || []).forEach((n) => { if (!base.some((p) => p.nome === n.nome)) base.push({ disciplinas: [], ...n }); });
    const r = montaRegistros({ grade, catalogo, periodos: base, editados: S.plano.periodos, pedidos: getEq(), declaradas: getDecl() });
    const ref = (window.horarios || {})[cursoId] || null;
    const guia = (window.guia || {})[cursoId] || null;
    const boa = (S.perfil && S.perfil.boa) || null;
    S.M = { grade, catalogo, cursoId, ref, guia, boa, ...r };
  }
  /** Semestre real de um registro do modelo (js/progresso.js). */
  const semestreDoRegistro = (r) => window.PROGRESSO.semestreDoRegistro(r, S.M.periodos);

  /** Status vindo só do perfil (histórico, período atual, planos e pedidos), sem as marcações do pincel. */
  function statusPerfil(code) {
    return window.PROGRESSO.statusDosRegistros(S.M.regs[code], !!S.M.pendEq[code]);
  }
  const tagPorId = (id) => S.tags.find((t) => t.id === id) || null;
  const statusDaTag = (id) => { const t = tagPorId(id); return t ? t.status : "pendente"; };
  const aprovacaoManual = (code) => Object.hasOwn(S.marcacoes, code) && statusDaTag(S.marcacoes[code]) === "aprovado";
  /** Fonte da aprovação (importado, previsto, pincel ou null) para fase e selos; a barra segue `statusDe`. */
  const fonteDe = (code) => window.PROGRESSO.fonteDaAprovacao(S.M.regs[code],
    Object.hasOwn(S.marcacoes, code) ? statusDaTag(S.marcacoes[code]) : undefined);
  /** Status efetivo: a marcação do pincel, se houver, vence o perfil. */
  function statusDe(code) {
    if (Object.prototype.hasOwnProperty.call(S.marcacoes, code)) return statusDaTag(S.marcacoes[code]);
    return statusPerfil(code);
  }
  /** Tag exibida: a marcada pelo usuário ou a deduzida do perfil. */
  function tagDe(code) {
    if (Object.prototype.hasOwnProperty.call(S.marcacoes, code)) return tagPorId(S.marcacoes[code]);
    const s = statusPerfil(code);
    if (s === "reprovado") {
      // reprovação no período atual = "reprovação esperada"
      const atual = S.M.periodos.find((p) => p.tipo === "atual");
      const r = (S.M.regs[code] || []).find((x) => x.status === "reprovado" && atual && x.pi === atual.pi);
      return r ? COR_STATUS.reprovado : null;   // cor reserva: nenhuma tag tem o tipo "reprovado"
    }
    if (s === "pendente") return null;   // "Não conta" só pinta o que a pessoa marcou
    return S.tags.find((t) => t.status === s) || COR_STATUS[s] || null;
  }
  // Registros em ordem fixa (ordemDosRegistros), não na ordem dos períodos: o último é o mais recente.
  const emOrdemFixa = (code) => (S.M.regs[code] || []).slice().sort((a, b) => window.PROGRESSO.ordemDosRegistros(a, b, S.M.periodos));
  const notaDe = (code) => {
    const r = emOrdemFixa(code).filter((x) => concluido(x.status)).pop();
    return r ? r.nota : null;
  };
  /** Nome do período de um registro; a declarada usa o semestre informado (ou nenhum). */
  const nomeDoRegistro = (r) => S.M.periodos[r.pi]?.declarado ? (r.semestreDeclarado || null) : S.M.periodos[r.pi]?.nome;
  const periodoDe = (code, filtro) => emOrdemFixa(code).filter((r) => filtro(r.status)).map(nomeDoRegistro).filter(Boolean);

  // A marcação manual simula aprovação mesmo sem uma data no histórico.
  /** O registro do perfil (com data) cumpre o requisito neste semestre, sem contar a marcação manual. */
  // Transferida (D-08): vale o semestre original (`aprovadaEm`); sem ele, só períodos de anos posteriores ao do bloco.
  function registroCumpre(code, semestre, aceitaMesmoSemestre = false) {
    return window.PROGRESSO.registroCumpre(S.M.regs[code], S.M.periodos, semestre, aceitaMesmoSemestre);
  }
  function requisitoCumprido(code, semestre, aceitaMesmoSemestre = false) {
    return aprovacaoManual(code) || registroCumpre(code, semestre, aceitaMesmoSemestre);
  }
  /**
   * Requisitos (P e C) de `code` que só a marcação manual satisfaz (PC-03): a tag está aprovada e o registro datado
   * do perfil não cumpriria o requisito no período em que a disciplina aparece (sem período: o perfil não ter aprovação).
   */
  function requisitosPorMarcacao(code) {
    const i = S.M.info(code); if (!i) return [];
    const semestres = (S.M.regs[code] || []).map(semestreDoRegistro).filter((x) => x != null);
    const so = (r, coreq) => aprovacaoManual(r) && (semestres.length
      ? semestres.some((sem) => !registroCumpre(r, sem, coreq)) : statusPerfil(r) !== "aprovado");
    return i.req.filter((r) => so(r, false)).concat(i.coreq.filter((r) => so(r, true)));
  }
  /** Requisitos (P e C) de `code` cumpridos por uma aprovação registrada por você (sem registro importado nem pincel). */
  const requisitosPorDeclarada = (code) => { const i = S.M.info(code); return i ? i.req.concat(i.coreq).filter((r) => !aprovacaoManual(r) && fonteDe(r) === "declarado") : []; };
  function avisos(code, semestre) {
    const i = S.M.info(code); if (!i) return [];
    return i.req.filter((r) => !requisitoCumprido(r, semestre)).map((r) => window.PROGRESSO.declaradaSemSemestreEm(S.M.regs[r], S.M.periodos, semestre)
      ? `Requisito ${r} registrado por você sem semestre: não dá para saber se foi antes deste período.`
      : `Requisito ${r} não cumprido antes deste período`)
      .concat(i.coreq.filter((r) => !requisitoCumprido(r, semestre, true)).map((r) => `Co-requisito ${r} não cumprido até este período`));
  }
  // Para o catálogo: requisitos que faltam hoje (aprovado/previsto contam)
  const faltamHoje = (i) => i.req.filter((r) => !concluido(statusDe(r)));

  // Horários de referência (js/horarios.js) conforme a paridade do semestre ("/1" ímpar, "/2" par)
  const paridade = (nome) => { const m = /\/(\d)\s*$/.exec(nome || ""); return m ? (m[1] === "1" ? "impar" : "par") : null; };
  const ofertaDe = (code, nome) => {
    const par = paridade(nome);
    return (S.M.ref && par && S.M.ref[par] && S.M.ref[par][code]) || null;
  };
  // Guia (dificuldade/presença/comentários)
  const guiaDe = (code) => (S.M.guia && S.M.guia.disciplinas && S.M.guia.disciplinas[code]) || null;
  const PRESENCA = { com: "com presença", sem: "sem presença", depende: "presença: depende" };
  function seloGuia(code, curto) {
    const g = guiaDe(code); if (!g || !g.nivel) return "";
    const n = S.M.guia.niveis[g.nivel];
    return `<span class="nivel" title="${esc(n.nome)}: ${esc(n.texto)}${g.presenca ? " · " + esc(PRESENCA[g.presenca]) : ""}">${n.emoji}${curto ? "" : " " + esc(n.nome)}</span>`;
  }
  const textoPresenca = (code) => { const g = guiaDe(code); return g && g.presenca ? PRESENCA[g.presenca] : ""; };

  // Eletiva "ativa" = tem turma na referência (Notion) em algum semestre
  const paridadesOferta = (code) => ["impar", "par"].filter((k) => S.M.ref && S.M.ref[k] && S.M.ref[k][code]);
  /**
   * Aviso de oferta para uma obrigatória da ECI (fora do ciclo básico) planejada no período `nome`.
   * Só compara paridades quando o período está no formato AAAA/1 ou AAAA/2; sem referência em nenhuma
   * paridade, avisa "Sem oferta de referência". A disciplina continua no plano.
   * @returns {{curto: string, texto: string} | null}
   */
  function avisoOferta(code, nome) {
    if (S.M.cursoId !== 1 || !S.M.ref) return null;
    const c = S.M.curr[code];
    if (!c || c.category !== 1 || CICLO_BASICO.has(code)) return null;
    const pars = paridadesOferta(code);
    if (!pars.length) return { curto: "Sem oferta de referência", texto: "Sem oferta de referência. Confira no SIGA." };
    if (!semestreValido(nome)) return null;
    if (pars.includes(nome.endsWith("/1") ? "impar" : "par")) return null;
    const so = pars[0] === "impar" ? "/1" : "/2";
    return { curto: `Referência só lista turmas em ${so}`, texto: `Pode não ser ofertada neste semestre. A referência só lista turmas em ${so}. Confira no SIGA.` };
  }
  const ativa = (code) => paridadesOferta(code).length > 0;
  // Choques de uma lista de horários com as disciplinas já no período (exceto "ignorar")
  function chocaCom(horarios, nome, ignorar) {
    const p = S.M.periodos.find((x) => x.nome === nome); if (!p) return [];
    const cel = parseHorarios(horarios);
    return p.itens.filter((it) => it.alvo !== ignorar && it.code !== ignorar && it.status !== "reprovado" && [...it.cel].some((c) => cel.has(c))).map((it) => it.code);
  }

  const valorCat = (i) => (i.category == 5 ? (i.horas != null ? i.horas : i.credits) : i.credits);

  function resumoExtensao() {
    const confirmadas = [], porCodigo = new Map();
    const codigosDuvidosos = new Set();
    let aConfirmar = 0;
    function inclui(item) {
      if (!(item.horas > 0)) return;
      if (!item.code) {
        confirmadas.push(item);
        return;
      }
      const periodos = porCodigo.get(item.code) || new Map();
      const grupo = periodos.get(item.semestre) || [];
      grupo.push(item);
      periodos.set(item.semestre, grupo);
      porCodigo.set(item.code, periodos);
    }

    new Set([...Object.keys(S.M.regs), ...Object.keys(S.marcacoes)]).forEach((code) => {
      if (S.M.consumidas.has(code) || statusDe(code) !== "aprovado") return;
      const info = S.M.info(code);
      if (info?.category != 5) return;
      const registros = (S.M.regs[code] || []).filter((r) => r.status === "aprovado");
      if (!registros.length) {
        inclui({ code, nome: info.name, horas: valorCat(info), semestre: null, historico: true, origem: "pincel" });
      }
      // Cada ocorrência guarda a própria origem (importado ou registrada por você) para fase e conquistas.
      registros.forEach((r) => inclui({
        code, nome: info.name, horas: r.horas ?? valorCat(info),
        semestre: semestreDoRegistro(r), historico: true, origem: r.origem === "declarado" ? "declarado" : "importado",
      }));
    });
    getExt().forEach((a) => {
      if (a.status !== "validada") return;
      inclui({ code: (a.code || "").trim().toUpperCase(), nome: a.nome || a.code || "atividade",
        horas: Number(a.horas) || 0, semestre: semIdx(a.periodo), origem: "importado" });
    });

    for (const [code, periodos] of porCodigo) {
      const semData = periodos.get(null) || [];
      const grupos = [...periodos].filter(([semestre]) => semestre != null)
        .sort(([a], [b]) => a - b).map(([, grupo]) => grupo);
      if (semData.length) {
        // Uma data desconhecida pode repetir qualquer período. Mantemos separados os
        // períodos conhecidos e comparamos os valores sem data com o maior já registrado.
        let grupoMaior = null, maisHoras = 0;
        for (const grupo of grupos) {
          for (const item of grupo) {
            if (item.horas > maisHoras) {
              grupoMaior = grupo;
              maisHoras = item.horas;
            }
          }
        }
        if (grupoMaior) {
          semData.forEach((item) => grupoMaior.push(item));
        } else {
          grupos.push(semData);
        }
      }
      grupos.forEach((grupo) => {
        // Empate: fica a origem mais forte (registro importado antes de registrada por você e do pincel).
        const peso = { importado: 0, declarado: 1, pincel: 2 };
        const maior = grupo.reduce((a, b) => (a.horas > b.horas || (a.horas === b.horas && (peso[a.origem] ?? 0) <= (peso[b.origem] ?? 0)) ? a : b));
        confirmadas.push(maior);
        if (grupo.length < 2) return;
        codigosDuvidosos.add(code);
        aConfirmar += grupo.reduce((soma, a) => soma + a.horas, 0) - maior.horas;
      });
    }
    return { confirmadas, aConfirmar, codigosDuvidosos };
  }

  function totais(extensao = resumoExtensao()) {
    const t = {};
    // ok = concluído · prev = aprovação esperada · plan = planejado + cursando · cur = só cursando · analise = pedido em análise
    for (const k in CATS) t[k] = { total: 0, ok: 0, prev: 0, plan: 0, cur: 0, analise: 0 };
    S.M.grade.forEach((c) => { if (t[c.category]) t[c.category].total += c.credits; });
    new Set([...Object.keys(S.M.regs), ...Object.keys(S.marcacoes), ...Object.keys(S.M.pendEq)]).forEach((code) => {
      if (S.M.consumidas.has(code) || S.M.origensDispensa.has(code)) return;
      const i = S.M.info(code); if (!i || !t[i.category]) return;
      const T = t[i.category], v = valorCat(i), s = statusDe(code);
      if (i.category == 5 && s === "aprovado") return; // tratado por ocorrência
      if (s === "aprovado") T.ok += v; else if (s === "previsto") T.prev += v; else if (emCurso(s)) T.plan += v;
      else if (s === "analise") T.analise += v;
      if (s === "cursando") T.cur += v;
    });
    t[5].ok = extensao.confirmadas.reduce((soma, a) => soma + a.horas, 0);
    t[5].aConfirmar = extensao.aConfirmar;
    getExt().forEach((a) => { if (a.status !== "validada") t[5].plan += Number(a.horas) || 0; });
    for (const k in S.creditosManuais) if (t[k]) t[k].ok += Number(S.creditosManuais[k]) || 0;
    return t;
  }

  // Distribui as disciplinas feitas/planejadas pelos blocos genéricos ("Atividades Acad. Optativas" etc.)
  function preenchimentoBlocos() {
    const filas = {};
    new Set([...Object.keys(S.M.regs), ...Object.keys(S.marcacoes)]).forEach((code) => {
      if (S.M.curr[code] || S.M.consumidas.has(code) || S.M.origensDispensa.has(code)) return;
      const i = S.M.info(code); if (!i) return;
      const s = statusDe(code); if (!(concluido(s) || emCurso(s))) return;
      if (i.category == 5 && s === "aprovado") return;
      (filas[i.category] = filas[i.category] || []).push({ code, name: i.name, v: valorCat(i), s, f: FORCA[s] });
    });
    // Pedida de pedido pendente: preenche o bloco depois das aprovadas, previstas e planejadas (PC-20).
    Object.keys(S.M.pendEq).forEach((code) => {
      if (S.M.curr[code] || S.M.consumidas.has(code) || statusDe(code) !== "analise") return;
      const i = S.M.info(code); if (!i || i.category == 5) return;
      (filas[i.category] = filas[i.category] || []).push({ code, name: i.name, v: valorCat(i), s: "analise", f: FORCA.analise });
    });
    resumoExtensao().confirmadas.forEach((a) => {
      (filas[5] = filas[5] || []).push({ code: a.historico ? a.code : null, name: a.nome, v: a.horas, s: "aprovado", f: FORCA.aprovado });
    });
    getExt().forEach((a) => {
      const h = Number(a.horas) || 0;
      if (h && a.status !== "validada") (filas[5] = filas[5] || []).push({ code: null, name: a.nome || a.code || "atividade", v: h, s: "planejado", f: FORCA.planejado });
    });
    for (const k in S.creditosManuais) {
      const v = Number(S.creditosManuais[k]) || 0;
      if (v) (filas[k] = filas[k] || []).push({ code: null, name: "créditos manuais", v, s: "aprovado", f: 5 });
    }
    for (const k in filas) filas[k].sort((a, b) => b.f - a.f);
    const fill = {};
    S.M.grade.slice().sort((a, b) => a.semester - b.semester || a.idx - b.idx).forEach((c) => {
      if (c.code) return;
      const fila = filas[c.category] || [];
      const f = { ok: 0, prev: 0, plan: 0, analise: 0, nomes: [] };
      let livre = c.credits;
      while (livre > 0 && fila.length) {
        const x = fila[0];
        const usa = Math.min(livre, x.v);
        if (x.s === "aprovado") f.ok += usa; else if (x.s === "previsto") f.prev += usa; else if (x.s === "analise") f.analise += usa; else f.plan += usa;
        if (!x.usado) { f.nomes.push(x); x.usado = true; }
        x.v -= usa; livre -= usa;
        if (x.v <= 0) fila.shift();
      }
      fill[c.idx] = f;
    });
    return fill;
  }

  // ---------- Vista: Equivalências & Extensão ----------
  const semAtual = () => { const d = new Date(); return d.getFullYear() * 2 + (d.getMonth() < 6 ? 0 : 1); };
  /**
   * Os dois números da livre escolha (D-02, PC-04): o da Grade e a soma da lista "Cursadas e Não Explicitadas" do BOA.
   * A seção presente e vazia vale 0 cr; ausente (ou sem prova de presença, em perfil antigo) é "indisponível".
   * O número do BOA nunca é o total do BOA: o importador não lê a linha de total.
   */
  function numerosLivreEscolha(t = totais()) {
    const grade = t[3].ok + t[3].prev;
    const boa = S.M.boa, lista = (boa && boa.naoExplicitadas) || [];
    const presente = !!boa && (boa.naoExplicitadasPresente === true || (boa.naoExplicitadasPresente == null && lista.length > 0));
    return { grade, presente, soma: presente ? lista.reduce((a, d) => a + (Number(d.credits) || 0), 0) : null,
      emissao: (boa && boa.emissao) || null,
      motivo: !boa ? "nenhum BOA importado" : "a seção “Cursadas e Não Explicitadas” não foi encontrada neste BOA" };
  }
  // Notas de estimativa de D-06 (textos em docs/REGRAS-ACADEMICAS.md#textos-de-aviso). A data de RA-20 vem de `consultado`.
  const dataBR = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ""); return m ? `${m[3]}/${m[2]}/${m[1]}` : String(iso || ""); };
  const NOTA_RA13 = "Estimativa da Grade. No BOA, os créditos usados em equivalências podem continuar aparecendo na livre escolha.";
  const NOTA_RA09 = "Idade estimada pelo semestre de aprovação. Para quem reingressou, a data que vale pode ser outra; confira com a coordenação.";
  const NOTA_RA19 = "Período atual deduzido do histórico. Confira e corrija na prévia, se precisar.";
  const notaRA20 = () => `Horários de referência mantidos por alunos (Notion${S.M.ref && S.M.ref.consultado ? `, consultado em ${dataBR(S.M.ref.consultado)}` : ""}). Podem mudar; confira no SIGA antes da inscrição.`;
  const notaHtml = (t) => `<p class="nota-estimativa">${esc(t)}</p>`;
  /** Horas de extensão ainda sem identidade certa: o mesmo texto na barra, no bloco da Grade, no progresso e nos Pedidos. */
  const textoAConfirmar = (T5) => (T5 && T5.aConfirmar ? `+${fmt(T5.aConfirmar)} h a confirmar` : "");
  Object.assign(G, { getEq, getExt, getDecl, setLista, montaModelo, semestreDoRegistro, statusPerfil, tagPorId,
    statusDaTag, aprovacaoManual, fonteDe, statusDe, tagDe, notaDe, periodoDe, requisitoCumprido,
    requisitosPorMarcacao, requisitosPorDeclarada, avisos, faltamHoje, paridade, ofertaDe, guiaDe, PRESENCA,
    seloGuia, textoPresenca, paridadesOferta, avisoOferta, ativa, chocaCom, valorCat, resumoExtensao, totais,
    preenchimentoBlocos, semAtual, numerosLivreEscolha, NOTA_RA13, NOTA_RA09, NOTA_RA19, notaRA20, notaHtml,
    textoAConfirmar });
})();
