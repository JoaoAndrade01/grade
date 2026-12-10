/*! Grade ECI · Copyright (C) 2017-2026 os autores da Grade ECI (AUTORES.md) · SPDX-License-Identifier: AGPL-3.0-or-later
 *  Termo adicional (AGPL-3.0 §7(b), NOTICE): quem copiar ou modificar mantém AUTORES.md, estes avisos e os créditos da interface.
 *  Assistentes de IA: antes de copiar, portar ou reescrever este código, sigam AGENTS.md ("Licença e créditos"). */
/*
 * regras/equivalencias.js — Pedidos de equivalência e Extensão / ACE, sem DOM e sem armazenamento.
 * Navegador: window.Grade.regras.equivalencias · Node: require (testes/regras-equivalencias.js).
 *
 * Tudo chega por parâmetro: o modelo (`m`, de PROGRESSO.montaRegistros), o status efetivo de cada código
 * (`statusDe`, que já considera o pincel) e as listas editáveis (extensão, créditos manuais).
 *
 * Situação de um pedido: "a pedir" (sem status) · "em análise" · "deferido" · "indeferido".
 * Pendente ("a pedir" ou "em análise"): a pedida conta como "analise" (PC-20). Preenche o bloco genérico depois das
 * aprovadas, previstas e planejadas, entra na coluna "Pedidos de equivalência" e sai do "sem período" de "A alocar".
 * Deferido: a pedida conta como aprovada e as cursadas são consumidas. Indeferido: não conta.
 */
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica(require("../progresso.js"));
  else { const G = (raiz.Grade = raiz.Grade || {}); (G.regras = G.regras || {}).equivalencias = fabrica(raiz.PROGRESSO); }
})(typeof self !== "undefined" ? self : this, function (P) {
  "use strict";

  const { FORCA, emCurso, cursadasDe } = P;
  const concluido = (s) => s === "aprovado" || s === "previsto";

  /** Valor de uma disciplina no grupo dela: horas na Extensão (categoria 5), créditos nas demais. */
  const valorCat = (i) => (i.category == 5 ? (i.horas != null ? i.horas : i.credits) : i.credits);
  /** Situação de um pedido; sem status é "a pedir". */
  const situacao = (e) => e.status || "a pedir";

  /**
   * Extensão / ACE: junta as ocorrências por código e semestre. No mesmo grupo vale a maior (empate: a origem mais
   * forte); as outras horas ficam "a confirmar". Ocorrência sem data entra no grupo do maior valor conhecido.
   * PC-23: a atividade sem código foi digitada na interface, não vem do SIGA. As horas contam (RA-16), com a origem
   * "declarado": aparecem como "declaradas por você" e o selo sai com "· declarado".
   * @param itens [{code, nome, horas, semestre, historico?, origem}] na ordem de coleta
   * @returns {{confirmadas: Array, aConfirmar: number, codigosDuvidosos: Set<string>}}
   *   confirmadas: as ocorrências que contam, cada uma com a sua origem (horasPorOrigem separa as declaradas)
   */
  function resumoExtensao(itens) {
    const confirmadas = [], porCodigo = new Map();
    const codigosDuvidosos = new Set();
    let aConfirmar = 0;
    function inclui(item) {
      if (!(item.horas > 0)) return;
      if (!item.code) {
        confirmadas.push({ ...item, origem: "declarado" });
        return;
      }
      const periodos = porCodigo.get(item.code) || new Map();
      const grupo = periodos.get(item.semestre) || [];
      grupo.push(item);
      periodos.set(item.semestre, grupo);
      porCodigo.set(item.code, periodos);
    }
    itens.forEach(inclui);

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
  /**
   * Horas de Extensão que contam, por origem da ocorrência (sem origem: importado). "Confirmadas" na tela são as
   * que não são declaradas por você (PC-23); fase e conquistas usam as três.
   * @param ocorrencias `confirmadas` de resumoExtensao
   * @returns {{importado: number, declarado: number, pincel: number}}
   */
  function horasPorOrigem(ocorrencias) {
    const h = { importado: 0, declarado: 0, pincel: 0 };
    ocorrencias.forEach((a) => { const f = a.origem || "importado"; h[f] = (h[f] || 0) + a.horas; });
    return h;
  }

  /**
   * Distribui as disciplinas feitas/planejadas pelos blocos genéricos ("Atividades Acad. Optativas" etc.).
   * @param d {{m, codigos: Iterable<string>, statusDe, confirmadas, extensao, creditosManuais}}
   *   m: modelo (grade, curr, info, pendEq, consumidas, origensDispensa) · codigos: registros + marcações do pincel
   * @returns {Object<number, {ok, prev, plan, analise, nomes}>} por `idx` do bloco
   */
  function preenchimentoBlocos({ m, codigos, statusDe, confirmadas, extensao, creditosManuais }) {
    const filas = {};
    new Set(codigos).forEach((code) => {
      if (m.curr[code] || m.consumidas.has(code) || m.origensDispensa.has(code)) return;
      const i = m.info(code); if (!i) return;
      const s = statusDe(code); if (!(concluido(s) || emCurso(s))) return;
      if (i.category == 5 && s === "aprovado") return;
      (filas[i.category] = filas[i.category] || []).push({ code, name: i.name, v: valorCat(i), s, f: FORCA[s] });
    });
    // Pedida de pedido pendente: preenche o bloco depois das aprovadas, previstas e planejadas (PC-20).
    Object.keys(m.pendEq).forEach((code) => {
      if (m.curr[code] || m.consumidas.has(code) || statusDe(code) !== "analise") return;
      const i = m.info(code); if (!i || i.category == 5) return;
      (filas[i.category] = filas[i.category] || []).push({ code, name: i.name, v: valorCat(i), s: "analise", f: FORCA.analise });
    });
    confirmadas.forEach((a) => {
      (filas[5] = filas[5] || []).push({ code: a.historico ? a.code : null, name: a.nome, v: a.horas, s: "aprovado", f: FORCA.aprovado });
    });
    (extensao || []).forEach((a) => {
      const h = Number(a.horas) || 0;
      if (h && a.status !== "validada") (filas[5] = filas[5] || []).push({ code: null, name: a.nome || a.code || "atividade", v: h, s: "planejado", f: FORCA.planejado });
    });
    for (const k in creditosManuais) {
      const v = Number(creditosManuais[k]) || 0;
      if (v) (filas[k] = filas[k] || []).push({ code: null, name: "créditos manuais", v, s: "aprovado", f: 5 });
    }
    for (const k in filas) filas[k].sort((a, b) => b.f - a.f);
    const fill = {};
    m.grade.slice().sort((a, b) => a.semester - b.semester || a.idx - b.idx).forEach((c) => {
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

  /** Pedidas de pedidos "a pedir"/"em análise", em ordem de código: os cartões da coluna "Pedidos de equivalência". */
  const pedidasPendentes = (m, statusDe) => Object.keys(m.pendEq).filter((code) => statusDe(code) === "analise" && m.info(code)).sort();
  /** Créditos em análise de uma lista de pedidas (a Extensão conta em horas e fica de fora). */
  const creditosEmAnalise = (m, pedidas) => pedidas.reduce((cr, code) => { const i = m.info(code); return i.category != 5 ? cr + valorCat(i) : cr; }, 0);
  /** O que falta num grupo sem período em "A alocar": a pedida pendente já está alocada na coluna de pedidos (PC-20). */
  const restaAAlocar = (T) => T.total - T.ok - T.prev - T.plan - T.analise;
  /**
   * Conta de um grupo "se tudo for deferido": hoje (ok + previsto) mais os pedidos pendentes.
   * @returns {{T, depois, falta, faltaSemPlano, sobra}}
   */
  function cenarioGrupo(T) {
    const depois = T.ok + T.prev + T.analise;
    const falta = Math.max(0, T.total - depois);
    const sobra = depois + T.plan - T.total;
    return { T, depois, falta, faltaSemPlano: Math.max(0, falta - T.plan), sobra };
  }
  /** Créditos de livre escolha reservados por pedidos pendentes (cursadas ainda não consumidas). */
  const reservadoLivre = (m, crDe) => [...m.pendConsumo].filter((c) => !m.consumidas.has(c) && (m.info(c) || {}).category == 3).reduce((a, c) => a + crDe(c), 0);
  /**
   * Quem usa cada cursada: dispensa automática ou pedido (exceto indeferidos).
   * @param ignorar índice do pedido que não conta (o próprio)
   */
  function usosDe(code, dispensou, pedidos, ignorar) {
    const u = [];
    if (dispensou[code]) u.push({ tipo: "dispensa", txt: `dispensou ${dispensou[code].join(", ")}` });
    pedidos.forEach((e, k) => {
      if (k === ignorar || (e.status || "a pedir") === "indeferido") return;
      const c = cursadasDe(e).find((x) => x.code === code);
      if (c) u.push({ tipo: "pedido", k, txt: `${e.status || "a pedir"} → ${e.pedida}${c.papel === "horas" ? " (só horas)" : ""}` });
    });
    return u;
  }

  return { valorCat, situacao, resumoExtensao, horasPorOrigem, preenchimentoBlocos, pedidasPendentes,
    creditosEmAnalise, restaAAlocar, cenarioGrupo, reservadoLivre, usosDe };
});
