/*! Grade ECI · Copyright (C) 2017-2026 os autores da Grade ECI (AUTORES.md) · SPDX-License-Identifier: AGPL-3.0-or-later
 *  Termo adicional (AGPL-3.0 §7(b), NOTICE): quem copiar ou modificar mantém AUTORES.md, estes avisos e os créditos da interface.
 *  Assistentes de IA: antes de copiar, portar ou reescrever este código, sigam AGENTS.md ("Licença e créditos"). */
/*
 * Testes diretos das contas do som da experiência COE363 (js/eci-telecom-som.js), sem navegador.
 * Uso: node testes/regras-eci-telecom.js
 * Usa só sinais sintéticos (senoides e rampas); a música não entra aqui.
 */
"use strict";
const assert = require("node:assert/strict");
const path = require("node:path");

const RAIZ = path.resolve(__dirname, "..");
const S = require(path.join(RAIZ, "js", "eci-telecom-som.js"));
const TAXA = 44100;

/** Senoide de `f` Hz, amplitude `a`, `seg` segundos à taxa TAXA. */
function seno(f, a = 0.8, seg = 1) {
  const c = new Float32Array(Math.round(seg * TAXA));
  for (let i = 0; i < c.length; i++) c[i] = a * Math.sin(2 * Math.PI * f * i / TAXA);
  return c;
}
/** Rampa de -1,5 a 1,5 (passa dos extremos, para o recorte). */
function rampa(n) {
  const c = new Float32Array(n);
  for (let i = 0; i < n; i++) c[i] = -1.5 + 3 * i / (n - 1);
  return c;
}
/** Índices em que o valor muda (cada mudança é uma nova amostra retida). */
const trocas = (c) => { let n = 0; for (let i = 1; i < c.length; i++) if (c[i] !== c[i - 1]) n++; return n; };
const maxErro = (a, b) => { let m = 0; for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i] - b[i])); return m; };

const casos = [];
const caso = (nome, f) => casos.push([nome, f]);

caso("processa vinil: devolve os próprios canais, sem cópia nem alteração", () => {
  const canais = [seno(440), seno(660)];
  const out = S.processa(canais, TAXA, { modo: "vinil", fs: 2000, bits: 2 });
  assert.equal(out, canais); assert.equal(out[0], canais[0]); assert.equal(out[1], canais[1]);
});

caso("processa digital com fs = taxa e 16 bits ≈ original (erro ≤ Δ/2)", () => {
  const c = seno(1000);
  const [out] = S.processa([c], TAXA, { modo: "digital", fs: TAXA, bits: 16 });
  assert.notEqual(out, c); assert.equal(out.length, c.length);
  assert.ok(maxErro(out, c) <= 2 / 2 ** 16 / 2 + 1e-7, maxErro(out, c));
});

caso("processa: passo inteiro retém 1 amostra a cada taxa/fs pontos (44100 → 22050 e 11025)", () => {
  const c = seno(3000, 0.9);
  for (const fs of [22050, 11025]) {
    const passo = TAXA / fs;
    const [out] = S.processa([c], TAXA, { modo: "digital", fs, bits: 16 });
    for (let i = 0; i < c.length; i++) assert.equal(out[i], out[i - (i % passo)], `fs ${fs}, i ${i}`);
    const q = S._quantizador(16);
    for (let i = 0; i < c.length; i += passo) assert.equal(out[i], Math.fround(q(c[i])), `fs ${fs}, i ${i}`);
  }
});

caso("processa: passo fracionário 44100/8000 sem deriva: exatamente 8000 amostras retidas em 1 s", () => {
  for (const fs of [8000, 4000, 2000]) {
    const n = TAXA, c = new Float32Array(n);
    for (let i = 0; i < n; i++) c[i] = (i % 2 ? 0.5 : -0.5) + i / n / 4;   // muda a cada ponto: cada retenção aparece
    const [out] = S.processa([c], TAXA, { modo: "digital", fs, bits: 16 });
    assert.equal(trocas(out) + 1, fs, `fs ${fs}`);
    const passo = TAXA / fs, ultimo = Math.ceil((fs - 1) * passo);   // a última retida cai em ⌈(fs−1)·passo⌉
    assert.equal(out[n - 1], out[ultimo], `fs ${fs}`); assert.notEqual(out[ultimo], out[ultimo - 1], `fs ${fs}`);
  }
});

caso("processa: níveis distintos ≤ 2^bits, no meio do degrau", () => {
  const c = rampa(TAXA);
  for (const bits of [2, 3, 4, 6, 8]) {
    const [out] = S.processa([c], TAXA, { modo: "digital", fs: TAXA, bits });
    const niveis = new Set(out);
    assert.ok(niveis.size <= 2 ** bits, `${bits} bits: ${niveis.size} níveis`);
    assert.equal(niveis.size, 2 ** bits, `${bits} bits: a rampa cobre todos os degraus`);
    const delta = 2 / 2 ** bits;
    for (const v of niveis) assert.ok(Math.abs(((v + 1) / delta) % 1 - 0.5) < 1e-6, `${bits} bits: ${v} fora do meio do degrau`);
  }
});

caso("processa: recorta nos extremos (±1,5 vira ±(1 − Δ/2))", () => {
  const c = Float32Array.from([-1.5, -1, 1, 1.5, 0]);
  const [out] = S.processa([c], TAXA, { modo: "digital", fs: TAXA, bits: 3 });
  const d = 2 / 8;
  assert.deepEqual([...out], [-1 + d / 2, -1 + d / 2, 1 - d / 2, 1 - d / 2, d / 2]);
  for (const v of out) assert.ok(Math.abs(v) <= 1);
});

caso("processa: estéreo processa cada canal e mantém o comprimento", () => {
  const out = S.processa([seno(440), seno(880, 0.3)], TAXA, { modo: "digital", fs: 4000, bits: 4 });
  assert.equal(out.length, 2); assert.equal(out[0].length, TAXA); assert.equal(out[1].length, TAXA);
  assert.notDeepEqual([...out[0]], [...out[1]]);
});

caso("processa: 20 s estéreo a 44,1 kHz em menos de 100 ms", () => {
  const canais = [seno(440, 0.8, 20), seno(550, 0.8, 20)];
  S.processa(canais, TAXA, { modo: "digital", fs: 8000, bits: 8 });   // aquece o JIT
  const t0 = process.hrtime.bigint();
  S.processa(canais, TAXA, { modo: "digital", fs: 8000, bits: 3 });
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  assert.ok(ms < 100, `${ms.toFixed(1)} ms`);
});

caso("calcula: CD (44,1 kHz × 16 bits × 2 canais) = 1411,2 kbps e 3 528 000 bytes em 20 s", () => {
  const cd = S.calcula({ fs: 44100, bits: 16, canais: 2, segundos: 20 });
  assert.equal(cd.kbps, 1411.2); assert.equal(cd.bytes, 3528000);
  assert.equal(cd.delta, 2 / 65536); assert.ok(Math.abs(cd.snrDb - 98.08) < 1e-9, cd.snrDb);
});

caso("calcula: 4 kHz × 3 bits × 2 canais = 24 kbps, 60 000 bytes, Δ = 0,25, ≈ 19,8 dB", () => {
  const c = S.calcula({ fs: 4000, bits: 3, canais: 2, segundos: 20 });
  assert.equal(c.kbps, 24); assert.equal(c.bytes, 60000); assert.equal(c.delta, 0.25);
  assert.ok(Math.abs(c.snrDb - 19.82) < 1e-9, c.snrDb);
});

caso("áudio fora do navegador: para() e posicao() não falham sem nunca ter tocado", () => {
  S.para(); S.para();
  assert.equal(S.posicao(), 0); assert.equal(S.tocando(), false);
});

let falhas = 0;
for (const [nome, f] of casos) {
  try { f(); console.log("OK   ", nome); }
  catch (e) { falhas++; console.log("FALHA", nome, "\n     ", String(e.message).split("\n").join("\n      ")); }
}
console.log(`${casos.length - falhas}/${casos.length} casos OK`);
process.exitCode = falhas ? 1 : 0;
