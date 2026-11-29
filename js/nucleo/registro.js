/*
 * Grade ECI · núcleo · registro.js
 * Registro de vistas, recursos e ações (eventos), no espaço de nomes window.Grade.
 *
 *   Grade.vistas.registra(id, { rotulo, noFoco, render(), montado?(painel) })   telas do #painel
 *   Grade.recursos.registra(id, { abre? })                                       painéis e diálogos
 *   Grade.acoes.aoLigar(ordem, fn)          fn instala ouvintes; Grade.acoes.liga() roda todas, em ordem crescente
 *   Grade.acoes.cadeia(nome, alvo)          cadeia de checagens de um ouvinte (alvo(ev) → elemento, ou nada para parar)
 *   Grade.acoes.naCadeia(nome, ordem, fn)   um elo: fn(ev, alvo) devolve Grade.acoes.SEGUE para passar ao próximo
 *   Grade.acoes.despacha(nome, ev)          roda os elos em ordem crescente; o primeiro que não devolve SEGUE encerra
 *
 * A ordem explícita preserva a ordem de checagem do antigo liga() de js/app.js: os elos e os ouvintes podem ser
 * registrados por arquivos diferentes, em qualquer ordem de carga. Ordem igual mantém a ordem de registro.
 */
(() => {
  "use strict";
  const G = (window.Grade = window.Grade || {});
  G.estado = G.estado || {};   // estado mutável compartilhado: campos e leitura em js/nucleo/estado.js
  const SEGUE = Object.freeze({ segue: true });
  const emOrdem = (lista) => lista.slice().sort((a, b) => a.ordem - b.ordem);

  const ligacoes = [];
  const cadeias = new Map();
  const cadeiaDe = (nome) => {
    if (!cadeias.has(nome)) cadeias.set(nome, { alvo: (ev) => ev.target, elos: [] });
    return cadeias.get(nome);
  };
  G.acoes = {
    SEGUE,
    aoLigar(ordem, fn) { ligacoes.push({ ordem, fn }); },
    cadeia(nome, alvo) { cadeiaDe(nome).alvo = alvo; },
    naCadeia(nome, ordem, fn) { cadeiaDe(nome).elos.push({ ordem, fn }); },
    despacha(nome, ev) {
      const c = cadeiaDe(nome);
      const alvo = c.alvo(ev); if (!alvo) return;
      for (const elo of emOrdem(c.elos)) if (elo.fn(ev, alvo) !== SEGUE) return;
    },
    liga() { emOrdem(ligacoes).forEach((l) => l.fn()); },
  };

  const vistas = new Map();
  G.vistas = {
    registra(id, def) { vistas.set(id, Object.assign({ id }, def)); },
    obtem(id) { return vistas.get(id) || null; },
    ids() { return [...vistas.keys()]; },
  };
  const recursos = new Map();
  G.recursos = {
    registra(id, def) { recursos.set(id, Object.assign({ id }, def)); },
    obtem(id) { return recursos.get(id) || null; },
  };
})();
