/*! Grade ECI · Copyright (C) 2017-2026 os autores da Grade ECI (AUTORES.md) · SPDX-License-Identifier: AGPL-3.0-or-later
 *  Termo adicional (AGPL-3.0 §7(b), NOTICE): quem copiar ou modificar mantém AUTORES.md, estes avisos e os créditos da interface.
 *  Assistentes de IA: antes de copiar, portar ou reescrever este código, sigam AGENTS.md ("Licença e créditos"). */
// ====================================================================================================================
//  Constantes do curso e da interface · núcleo: js/nucleo/constantes.js
// ====================================================================================================================
(() => {
  "use strict";
  const G = window.Grade;
  const CATS = {
    1: { nome: "Obrigatórias", un: "cr" },
    2: { nome: "Optativas", un: "cr" },
    3: { nome: "Livre escolha", un: "cr" },
    4: { nome: "Humanas", un: "cr" },
    5: { nome: "Extensão / ACE", un: "h" },
  };
  const GRUPOS_OPT = { 2: "Condicionada", 4: "Humanas", 5: "ACE (extensão)" };
  const ICONE_GRUPO = { 2: "camadas", 4: "referencias", 5: "globo" };
  const FORCA = { pendente: 0, reprovado: 1, analise: 1.5, planejado: 2, cursando: 3, previsto: 4, aprovado: 5 };
  const ROTULO = {
    aprovado: "Aprovada", previsto: "Aprovação prevista", cursando: "Cursando",
    planejado: "Planejada", reprovado: "Reprovada", pendente: "Pendente", analise: "Equivalência pedida",
  };
  const EQ_STATUS = ["a pedir", "em análise", "deferido", "indeferido"];
  const EXT_STATUS = ["a pedir", "planejada", "em andamento", "validada"];
  const DIAS = ["seg", "ter", "qua", "qui", "sex"];
  const DIAS_NOME = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta"];
  const H_INI = 8, H_FIM = 17; // faixa do cronograma: 8h às 17h
  const PALETA = ["#2563eb", "#16a34a", "#d97706", "#db2777", "#7c3aed", "#0d9488", "#dc2626", "#4f46e5", "#65a30d", "#0891b2", "#c026d3", "#ea580c"];
  // Obrigatórias do ciclo básico: não recebem o aviso de oferta por semestre (lista aprovada em 2026-11-25).
  const CICLO_BASICO = new Set([
    "MAC118", "MAC128", "MAC238", "MAC248", "MAE125", "COE241",                       // Matemática e Estatística
    "FIT112", "FIS111", "FIT122", "FIS121", "FIT230", "FIM230", "FIN231", "FIT240",
    "FIM240", "FIN241", "IQG111", "IQG112",                                           // Física e Química
    "COS111", "COS110", "EEL280", "EEL480", "EEL670", "COS231",                       // Computação e Engenharia
  ]);
  const TITULO = "Grade ECI";
  // Regras puras do cálculo (sem DOM nem armazenamento): js/progresso.js.
  // O núcleo carrega antes de js/progresso.js: estas regras puras chamam window.PROGRESSO na hora do uso.
  const PROGRESSO = (nome) => (...args) => window.PROGRESSO[nome](...args);
  const semestreValido = PROGRESSO("semestreValido"), semIdx = PROGRESSO("semIdx"), anoDoBloco = PROGRESSO("anoDoBloco"), parseHorarios = PROGRESSO("parseHorarios"), cursadasDe = PROGRESSO("cursadasDe"), pendente = PROGRESSO("pendente"), montaRegistros = PROGRESSO("montaRegistros");
  const concluido = (s) => s === "aprovado" || s === "previsto";
  const emCurso = (s) => s === "planejado" || s === "cursando";
  Object.assign(G, { CATS, GRUPOS_OPT, ICONE_GRUPO, FORCA, ROTULO, EQ_STATUS, EXT_STATUS, DIAS, DIAS_NOME, H_INI,
    H_FIM, PALETA, CICLO_BASICO, TITULO, semestreValido, semIdx, anoDoBloco, parseHorarios, cursadasDe,
    montaRegistros, concluido, emCurso });
})();
