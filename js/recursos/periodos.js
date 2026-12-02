/*
 * Grade ECI · recursos/periodos.js · vazio de propósito (preparado no L1 da refatoração v3).
 * Fatia: Edição do planejamento: períodos, novo período e excluir período.
 * Dono no L3: lote L3A, agente 4 (cronograma + períodos).
 * No L3, o bloco de js/app.js com o rótulo "L3: js/recursos/periodos.js" vem para cá inteiro, sem edição (commit só de mover).
 * O bloco já fala com o resto só por window.Grade (ver o MAPA no topo de js/app.js e js/nucleo/registro.js).
 */

// ====================================================================================================================
//  Edição do planejamento: períodos, novo período e excluir período · L3: js/recursos/periodos.js
// ====================================================================================================================
(() => {
  "use strict";
  const G = window.Grade, S = G.estado, { SEGUE } = G.acoes;
  const { $, clone, formataHorarios, parseHorarios, save, nomePeriodo, montaModelo, ofertaDe, render } = G;

  // ---------- Edição do planejamento (fica no navegador até exportar) ----------
  function periodoBase(nome) {
    return ((S.perfil && S.perfil.periodos) || []).find((p) => p.nome === nome) || (S.plano.novos || []).find((p) => p.nome === nome);
  }
  function itensBrutos(nome) {
    if (S.plano.periodos[nome]) return clone(S.plano.periodos[nome]);
    const p = periodoBase(nome);
    return ((p && p.disciplinas) || []).map((r) => (typeof r === "string" ? { code: r } : clone(r)));
  }
  function gravaItens(nome, arr) {
    S.plano.periodos[nome] = arr;
    save("plano", S.plano);
    montaModelo(); render();
  }
  function adicionaAoPeriodo(nome, code) {
    const arr = itensBrutos(nome);
    if (arr.some((x) => x.code === code)) return;
    const of = ofertaDe(code, nome);
    arr.push(of ? { code, horarios: of.slice() } : { code });
    gravaItens(nome, arr);
  }
  function removeDoPeriodo(nome, code) {
    gravaItens(nome, itensBrutos(nome).filter((x) => x.code !== code));
  }
  function usaReferencia(nome, code, ocorrencia) {
    const of = ofertaDe(code, nome); if (!of) return;
    const arr = itensBrutos(nome);
    const it = ocorrencia ? itemSemHorario(nome, arr, ocorrencia) : arr.find((x) => x.code === code);
    if (it?.code !== code) return;
    it.horarios = of.slice();
    gravaItens(nome, arr);
    return true;
  }
  function itemSemHorario(nome, arr, { alvo, reg }) {
    const p = S.M.periodos.find((x) => x.nome === nome);
    const i = indiceDaOcorrencia(p, alvo, reg);
    const it = p?.itens[i];
    return it && !it.cel.size ? arr[i] : null;
  }
  function alteraCelula(nome, code, cel, adicionar) {
    const arr = itensBrutos(nome);
    const it = arr.find((x) => x.code === code); if (!it) return;
    const s = parseHorarios(it.horarios);
    if (adicionar) s.add(cel); else s.delete(cel);
    it.horarios = formataHorarios(s);
    if (!it.horarios.length) delete it.horarios;
    gravaItens(nome, arr);
  }
  const periodosPlanejaveis = () => G.regras.planejamento.periodosPlanejaveis(S.M.periodos);
  const periodosFuturos = () => G.regras.planejamento.periodosFuturos(S.M.periodos);

  function alternaPlano(nome, code) {
    const p = S.M.periodos.find((x) => x.nome === nome); if (!p) return;
    const atual = p.itens.find((it) => it.alvo === code);
    if (atual) removeDoPeriodo(nome, atual.code); else adicionaAoPeriodo(nome, code);
    G.reabreDetalhes();
  }

  const periodoPlanejado = (nome) => S.M.periodos.find((p) => p.nome === nome && p.tipo === "planejado");

  function jaEstaNoDestino(destino, item, code) {
    const alvo = item?.alvo ?? code, bruto = item?.code ?? code;
    return destino?.itens.some((x) => x.alvo === alvo || x.code === alvo || x.code === bruto);
  }

  // Os itens do modelo mantêm a ordem dos registros brutos do período.
  function indiceDaOcorrencia(p, code, reg) {
    return p?.itens.findIndex((it) => it.alvo === code && it.ri === reg) ?? -1;
  }

  function validaMovimento(code, de, para, reg) {
    const origem = periodoPlanejado(de), destino = periodoPlanejado(para);
    if ((de && !origem) || (para && !destino) || de === para) return null;
    const i = reg == null ? origem?.itens.findIndex((x) => x.alvo === code || x.code === code) : indiceDaOcorrencia(origem, code, reg);
    if (i === -1) return null;
    if (jaEstaNoDestino(destino, origem?.itens[i], code)) {
      G.anuncia(`${code} já está em ${para}.`);
      return null;
    }
    return { origem, destino, i };
  }

  function gravaMovimento(code, { origem, destino, i }) {
    let registro = { code };
    if (origem) {
      const arr = itensBrutos(origem.nome);
      [registro] = arr.splice(i, 1);
      delete registro.horarios;   // horário gravado vale para o período de origem
      S.plano.periodos[origem.nome] = arr;
    }
    if (destino) S.plano.periodos[destino.nome] = [...itensBrutos(destino.nome), registro];
    save("plano", S.plano); montaModelo(); render();
  }

  /**
   * Quadro (PC-26): move a disciplina `code` (alvo) de `de` para `para`; "" é a "A alocar". Só períodos planejados
   * cedem e recebem (atual e cursados ficam travados). `reg` identifica a ocorrência no período, quando informado.
   * Mover não grava horário. Devolve true se moveu.
   */
  function movePara(code, de, para, reg) {
    const movimento = validaMovimento(code, de, para, reg);
    if (!movimento) return false;
    gravaMovimento(code, movimento);
    G.anuncia(`${code} ${para ? `movida para ${para}` : "de volta à A alocar"}.`);
    return true;
  }

  // ---------- Novo período planejado (janela central, como "Excluir período") ----------
  let aoCriarPeriodo = null;   // quadro: "Novo período…" do menu move a disciplina para o período criado
  function abreDialogoPeriodo(sugestao, aoCriar = null) {
    aoCriarPeriodo = aoCriar;
    const d = $("#dlg-periodo"), campo = $("#periodo-nome");
    campo.value = sugestao; campo.removeAttribute("aria-invalid"); $("#periodo-msg").textContent = "";
    d.returnValue = "";
    d.showModal(); campo.focus(); campo.select();
  }
  function criaPeriodo(ev) {
    ev.preventDefault();
    const campo = $("#periodo-nome"), nome = campo.value.trim();
    const erro = G.regras.planejamento.erroNovoPeriodo(nome, S.M.periodos, nomePeriodo);
    if (erro) { $("#periodo-msg").textContent = erro; campo.setAttribute("aria-invalid", "true"); campo.focus(); return; }
    $("#dlg-periodo").close("ok");
    if ((S.plano.removidos || []).includes(nome)) S.plano.removidos = S.plano.removidos.filter((x) => x !== nome);   // recria vazio
    else S.plano.novos = (S.plano.novos || []).concat([{ nome, planejado: true }]);
    S.plano.periodos[nome] = [];
    S.cronoPeriodo = nome; save("cronoPeriodo", nome); save("plano", S.plano); montaModelo(); render();
    const cb = aoCriarPeriodo; aoCriarPeriodo = null;
    if (cb) cb(nome); else focaPeriodo(nome);
  }
  const focaPeriodo = (nome) => {
    const b = nome && document.querySelector(`[data-cperiodo="${CSS.escape(nome)}"]`);
    (b || $("#novo-periodo") || $("#painel")).focus();
  };

  // ---------- Excluir período planejado ----------
  const periodoDoPerfil = (nome) => ((S.perfil && S.perfil.periodos) || []).some((p) => p.nome === nome);
  /** Texto da confirmação de exclusão: as disciplinas que saem do plano, ou o aviso de período vazio. */
  function textoExclusao(p) {
    const n = p.itens.length;
    const lista = p.itens.map((it) => it.code).join(", ");
    return n ? `${n} ${n === 1 ? "disciplina sairá" : "disciplinas sairão"} do plano: ${lista}. O período também sai do perfil.js exportado.`
      : "O período está vazio. Ele também sai do perfil.js exportado.";
  }
  async function excluiPeriodo(nome) {
    const p = S.M.periodos.find((x) => x.nome === nome);
    if (!p || p.tipo !== "planejado") return;   // atual e cursados ficam protegidos
    const ok = await G.confirma({
      titulo: `Excluir o período ${nome}?`,
      texto: textoExclusao(p),
      ok: "Excluir período",
    });
    if (!ok) return;
    const ordem = periodosPlanejaveis().map((x) => x.nome);
    S.plano.novos = (S.plano.novos || []).filter((x) => x.nome !== nome);
    delete S.plano.periodos[nome];
    if (periodoDoPerfil(nome)) S.plano.removidos = [...new Set([...(S.plano.removidos || []), nome])];
    if (S.proposta && S.proposta.periodo === nome) S.proposta = null;
    save("plano", S.plano);
    montaModelo();
    const resta = periodosPlanejaveis().map((x) => x.nome);
    const futuros = periodosFuturos().map((x) => x.nome);
    S.cronoPeriodo = G.regras.planejamento.periodoAposExcluir(ordem, nome, futuros, resta);
    save("cronoPeriodo", S.cronoPeriodo);
    S.cronoSel = null; S.cronoSlot = null;
    render();
    focaPeriodo(S.cronoPeriodo);
  }
  G.acoes.naCadeia("painel:click", 70, (ev, t) => {
    if (t.closest("#descartar")) {
      const nome = S.cronoPeriodo;
      G.confirma({ titulo: `Descartar as edições de ${nome}?`, texto: "O período volta ao conteúdo original do perfil. As outras edições continuam.", ok: "Descartar edições" })
        .then((sim) => {
          if (!sim) return;
          delete S.plano.periodos[nome];
          save("plano", S.plano); montaModelo(); render(); focaPeriodo(nome);
        });
      return;
    }
    if (t.closest("#excluir-periodo")) { excluiPeriodo(S.cronoPeriodo); return; }
    if (t.closest("#novo-periodo")) {
      return abreDialogoPeriodo(G.regras.planejamento.sugestaoNovoPeriodo(S.M.periodos));
    }
    return SEGUE;
  });
  G.acoes.aoLigar(590, () => {
    $("#periodo-cancelar").addEventListener("click", () => $("#dlg-periodo").close());
    $("#form-periodo").addEventListener("submit", criaPeriodo);
    $("#dlg-periodo").addEventListener("close", () => {
      if ($("#dlg-periodo").returnValue !== "ok") aoCriarPeriodo = null;
      const b = $("#novo-periodo"), a = document.activeElement;
      if ((!a || a === document.body || $("#dlg-periodo").contains(a)) && b) b.focus();
    });
  });
  Object.assign(G, { itensBrutos, gravaItens, adicionaAoPeriodo, removeDoPeriodo, usaReferencia, alteraCelula,
    periodosPlanejaveis, periodosFuturos, alternaPlano, periodoDoPerfil, movePara, abreDialogoPeriodo });
})();
