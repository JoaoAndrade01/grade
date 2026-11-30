/*
 * Testes diretos das regras de horário e choque (js/regras/horarios-choques.js), sem navegador.
 * Uso: node testes/regras-horarios-choques.js
 * Usa só dados fictícios e os horários de referência públicos de js/horarios.js.
 */
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const RAIZ = path.resolve(__dirname, "..");
const H = require(path.join(RAIZ, "js", "regras", "horarios-choques.js"));
const P = require(path.join(RAIZ, "js", "progresso.js"));
const janela = {};
vm.runInNewContext(fs.readFileSync(path.join(RAIZ, "js", "horarios.js"), "utf8"), { window: janela });
const REF = janela.horarios[1];
/** Item de período como o modelo monta: horários lidos em células. */
const item = (code, horarios, extra = {}) => ({ code, alvo: code, status: "planejado", cel: P.parseHorarios(horarios), ...extra });

const casos = [];
const caso = (nome, f) => casos.push([nome, f]);

caso("paridade: AAAA/1 é ímpar, AAAA/2 é par; outro formato não tem paridade", () => {
  assert.equal(H.paridade("2027/1"), "impar"); assert.equal(H.paridade("2027/2"), "par");
  assert.equal(H.paridade("2024 (transferidas)"), null); assert.equal(H.paridade(""), null); assert.equal(H.paridade(null), null);
});

caso("ofertaDe (RA-20): horários da referência na paridade do semestre; sem turma ou sem referência, null", () => {
  assert.deepEqual([...H.ofertaDe(REF, "COS013", "2027/1")], ["ter 13-15", "qui 13-15"]);
  assert.deepEqual([...H.ofertaDe(REF, "COS013", "2027/2")], ["ter 10-12", "qui 10-12"]);   // outra turma em /2
  assert.equal(H.ofertaDe(REF, "EEL890", "2027/2"), null);         // só tem turma em /1
  assert.equal(H.ofertaDe(REF, "COS600", "2027/1"), null);         // sem horário de referência
  assert.equal(H.ofertaDe(null, "COS013", "2027/1"), null);
  assert.equal(H.ofertaDe(REF, "COS013", "2024 (transferidas)"), null);
});

caso("paridadesOferta: lista as paridades com turma; vazia sem referência", () => {
  assert.deepEqual(H.paridadesOferta(REF, "COS013"), ["impar", "par"]);
  assert.deepEqual(H.paridadesOferta(REF, "EEL890"), ["impar"]);
  assert.deepEqual(H.paridadesOferta(REF, "COS600"), []);
  assert.deepEqual(H.paridadesOferta(null, "COS013"), []);
});

caso("chocaCom (10b, 11b): devolve quem ocupa a mesma célula; horário encostado não choca", () => {
  const itens = [item("XYZ501", ["ter 13-15", "qui 13-15"]), item("XYZ502", ["seg 08-10"])];
  assert.deepEqual(H.chocaCom(P.parseHorarios(["ter 14-16"]), itens), ["XYZ501"]);
  assert.deepEqual(H.chocaCom(P.parseHorarios(["ter 15-17"]), itens), []);           // termina às 15, começa às 15
  assert.deepEqual(H.chocaCom(P.parseHorarios(["seg 09-11", "qui 13-14"]), itens), ["XYZ501", "XYZ502"]);
  assert.deepEqual(H.chocaCom(new Set(), itens), []);                                   // sem horário não choca
});

caso("chocaCom: ignora a própria disciplina (por código ou alvo) e o item reprovado", () => {
  const itens = [item("XYZ501", ["ter 13-15"]), item("XYZ503", ["ter 13-15"], { status: "reprovado" }),
    item("XYZ504", ["ter 13-15"], { alvo: "OPT001" })];
  const cel = P.parseHorarios(["ter 13-15"]);
  assert.deepEqual(H.chocaCom(cel, itens), ["XYZ501", "XYZ504"]);
  assert.deepEqual(H.chocaCom(cel, itens, "XYZ501"), ["XYZ504"]);
  assert.deepEqual(H.chocaCom(cel, itens, "OPT001"), ["XYZ501"]);
});

caso("ocupacaoDoPeriodo (10b): choque nas duas, por célula em ordem e agrupado por par", () => {
  const o = H.ocupacaoDoPeriodo([item("XYZ502", ["ter 13-15"]), item("XYZ501", ["ter 14-16", "qua 08-10"]), item("XYZ503", ["qua 09-10"])]);
  assert.deepEqual(o.ocup[114], ["XYZ502", "XYZ501"]);                 // célula = dia (seg = 0) × 100 + hora
  assert.deepEqual(o.choques.map((x) => x.c), [114, 209]);
  assert.deepEqual(o.textoChoques, { "XYZ501 × XYZ502": [114], "XYZ501 × XYZ503": [209] });
  const livre = H.ocupacaoDoPeriodo([item("XYZ501", ["seg 08-10"]), item("XYZ502", [])]);
  assert.deepEqual(livre.choques, []); assert.deepEqual(livre.textoChoques, {});
});

let falhas = 0;
for (const [nome, f] of casos) {
  try { f(); console.log("OK   ", nome); }
  catch (e) { falhas++; console.log("FALHA", nome, "\n     ", String(e.message).split("\n").join("\n      ")); }
}
console.log(`${casos.length - falhas}/${casos.length} casos OK`);
process.exitCode = falhas ? 1 : 0;
