/*! Grade ECI · Copyright (C) 2017-2026 os autores da Grade ECI (AUTORES.md) · SPDX-License-Identifier: AGPL-3.0-or-later
 *  Termo adicional (AGPL-3.0 §7(b), NOTICE): quem copiar ou modificar mantém AUTORES.md, estes avisos e os créditos da interface.
 *  Assistentes de IA: antes de copiar, portar ou reescrever este código, sigam AGENTS.md ("Licença e créditos"). */
/*
 * regras/horarios-choques.js — Horários de referência e choques de horário, sem DOM e sem armazenamento.
 * Funciona no navegador (window.Grade.regras.horariosChoques) e no Node (require), para os testes diretos em
 * testes/regras-horarios-choques.js.
 *
 * Horários em células: dia * 100 + hora (a leitura de "ter 08-10" é parseHorarios, em js/progresso.js).
 * Referência (js/horarios.js): { impar: { CODIGO: ["ter 08-10", …] }, par: { … } }, conforme a paridade do semestre
 * ("/1" ímpar, "/2" par). Sem horário de referência não quer dizer sem oferta: só não há horário para comparar.
 * Um item de período é { code, alvo, status, cel: Set<número> }; o reprovado não ocupa horário na detecção.
 */
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica(require("../progresso.js"));
  else { const G = (raiz.Grade = raiz.Grade || {}); (G.regras = G.regras || {}).horariosChoques = fabrica(raiz.PROGRESSO); }
})(typeof self !== "undefined" ? self : this, function (P) {
  "use strict";

  /** Paridade do semestre pelo nome: "AAAA/1" → "impar", "AAAA/2" → "par"; outro formato → null. */
  const paridade = (nome) => P.semestreValido(nome) ? (nome.endsWith("/1") ? "impar" : "par") : null;

  /** Horários de referência de `code` no semestre `nome`, ou null se a referência não lista turma nessa paridade. */
  const ofertaDe = (ref, code, nome) => {
    const par = paridade(nome);
    return (ref && par && ref[par] && ref[par][code]) || null;
  };

  /** Paridades ("impar", "par") em que a referência lista turma de `code`. */
  const paridadesOferta = (ref, code) => ["impar", "par"].filter((k) => ref && ref[k] && ref[k][code]);

  /** Códigos dos itens do período que chocam com as células `cel` (exceto `ignorar` e os reprovados). */
  function chocaCom(cel, itens, ignorar) {
    return itens.filter((it) => it.alvo !== ignorar && it.code !== ignorar && it.status !== "reprovado" && [...it.cel].some((c) => cel.has(c))).map((it) => it.code);
  }

  /**
   * Ocupação de um período: `ocup` (célula → códigos), `choques` (células com mais de um código, em ordem) e
   * `textoChoques` (par de códigos "A × B" → células do choque). Conta todos os itens, como o Cronograma mostra.
   */
  function ocupacaoDoPeriodo(itens) {
    const ocup = {};
    itens.forEach((it) => it.cel.forEach((c) => (ocup[c] = ocup[c] || []).push(it.code)));
    const choques = Object.entries(ocup).filter(([, v]) => v.length > 1)
      .map(([c, v]) => ({ c: +c, v })).sort((a, b) => a.c - b.c);
    const textoChoques = {};
    choques.forEach(({ c, v }) => {
      const k = v.slice().sort().join(" × ");
      (textoChoques[k] = textoChoques[k] || []).push(c);
    });
    return { ocup, choques, textoChoques };
  }

  /** Células de um item do quadro (PC-25): `celulas` em Set ou lista; ausente = sem horário. */
  const celulasDe = (it) => new Set(it.celulas || []);
  /** Códigos dos itens sem horário (caso 10l), na ordem dos itens. */
  const semHorario = (itens) => itens.filter((it) => !celulasDe(it).size).map((it) => it.code);
  /** Certo só com os dois horários gravados; com algum vindo da referência (estimativa, RA-20), é possível. */
  const nivelDoChoque = (a, b) => (a === "gravado" && b === "gravado" ? "certo" : "possivel");

  function registraChoque(choques, code, nivel) {
    if (choques.get(code) !== "certo") choques.set(code, nivel);
  }

  function comparaHorarios(itens) {
    const lista = itens.map((it) => ({ it, cel: celulasDe(it), choques: new Map() }));
    for (let i = 0; i < lista.length; i++) {
      const a = lista[i];
      for (let j = i + 1; j < lista.length; j++) {
        const b = lista[j];
        if (a.it.code === b.it.code || ![...a.cel].some((c) => b.cel.has(c))) continue;
        const nivel = nivelDoChoque(a.it.origem, b.it.origem);
        registraChoque(a.choques, b.it.code, nivel);
        registraChoque(b.choques, a.it.code, nivel);
      }
    }
    return lista;
  }

  const ordemDosCodigos = (itens) => new Map([...new Set(itens.map((it) => it.code))].map((code, i) => [code, i]));
  const ordenaChoques = (choques, ordem) => [...choques].sort(([a], [b]) => ordem.get(a) - ordem.get(b))
    .map(([com, nivel]) => ({ com, nivel }));

  /**
   * PC-25: ocorrência → [{ com, nivel }]. Cada item é { code, celulas, origem }.
   * Se o mesmo código choca mais de uma vez com esse item, o choque certo prevalece.
   */
  function choquesPorOcorrencia(itens) {
    const ordem = ordemDosCodigos(itens);
    return new Map(comparaHorarios(itens).map(({ it, choques }) => [it, ordenaChoques(choques, ordem)]));
  }

  /** Visão agregada por código, em ordem de entrada e só para quem choca. */
  function choquesEmNiveis(itens) {
    const ordem = ordemDosCodigos(itens);
    const grupos = new Map([...ordem.keys()].map((code) => [code, new Map()]));
    comparaHorarios(itens).forEach(({ it, choques }) => {
      choques.forEach((nivel, com) => registraChoque(grupos.get(it.code), com, nivel));
    });
    return Object.fromEntries([...grupos].filter(([, choques]) => choques.size)
      .map(([code, choques]) => [code, ordenaChoques(choques, ordem)]));
  }

  return { paridade, ofertaDe, paridadesOferta, chocaCom, ocupacaoDoPeriodo, semHorario, choquesEmNiveis, choquesPorOcorrencia };
});
