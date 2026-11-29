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
  function usaReferencia(nome, code) {
    const of = ofertaDe(code, nome); if (!of) return;
    const arr = itensBrutos(nome);
    const it = arr.find((x) => x.code === code); if (!it) return;
    it.horarios = of.slice();
    gravaItens(nome, arr);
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
  const periodosPlanejaveis = () => S.M.periodos.filter((p) => p.tipo !== "cursado");
  const periodosFuturos = () => S.M.periodos.filter((p) => p.tipo === "planejado");

  function alternaPlano(nome, code) {
    const p = S.M.periodos.find((x) => x.nome === nome); if (!p) return;
    const atual = p.itens.find((it) => it.alvo === code);
    if (atual) removeDoPeriodo(nome, atual.code); else adicionaAoPeriodo(nome, code);
    G.reabreDetalhes();
  }

  // ---------- Novo período planejado (janela central, como "Excluir período") ----------
  function abreDialogoPeriodo(sugestao) {
    const d = $("#dlg-periodo"), campo = $("#periodo-nome");
    campo.value = sugestao; campo.removeAttribute("aria-invalid"); $("#periodo-msg").textContent = "";
    d.returnValue = "";
    d.showModal(); campo.focus(); campo.select();
  }
  function criaPeriodo(ev) {
    ev.preventDefault();
    const campo = $("#periodo-nome"), nome = campo.value.trim();
    const erro = !nomePeriodo(nome) ? "Informe o nome do período, por exemplo 2028/1."
      : S.M.periodos.some((p) => p.nome === nome) || nome === window.PROGRESSO.NOME_DECL ? `O período ${nome} já existe.` : null;
    if (erro) { $("#periodo-msg").textContent = erro; campo.setAttribute("aria-invalid", "true"); campo.focus(); return; }
    $("#dlg-periodo").close("ok");
    if ((S.plano.removidos || []).includes(nome)) S.plano.removidos = S.plano.removidos.filter((x) => x !== nome);   // recria vazio
    else S.plano.novos = (S.plano.novos || []).concat([{ nome, planejado: true }]);
    S.plano.periodos[nome] = [];
    S.cronoPeriodo = nome; save("cronoPeriodo", nome); save("plano", S.plano); montaModelo(); render();
    focaPeriodo(nome);
  }
  const focaPeriodo = (nome) => {
    const b = nome && document.querySelector(`[data-cperiodo="${CSS.escape(nome)}"]`);
    (b || $("#novo-periodo") || $("#painel")).focus();
  };

  // ---------- Excluir período planejado ----------
  const periodoDoPerfil = (nome) => ((S.perfil && S.perfil.periodos) || []).some((p) => p.nome === nome);
  async function excluiPeriodo(nome) {
    const p = S.M.periodos.find((x) => x.nome === nome);
    if (!p || p.tipo !== "planejado") return;   // atual e cursados ficam protegidos
    const n = p.itens.length;
    const lista = p.itens.map((it) => it.code).join(", ");
    const ok = await G.confirma({
      titulo: `Excluir o período ${nome}?`,
      texto: n ? `${n} ${n === 1 ? "disciplina sairá" : "disciplinas sairão"} do plano: ${lista}. O período também sai do perfil.js exportado.`
        : "O período está vazio. Ele também sai do perfil.js exportado.",
      ok: "Excluir período",
    });
    if (!ok) return;
    const ordem = periodosPlanejaveis().map((x) => x.nome);
    const i = ordem.indexOf(nome);
    S.plano.novos = (S.plano.novos || []).filter((x) => x.nome !== nome);
    delete S.plano.periodos[nome];
    if (periodoDoPerfil(nome)) S.plano.removidos = [...new Set([...(S.plano.removidos || []), nome])];
    if (S.proposta && S.proposta.periodo === nome) S.proposta = null;
    save("plano", S.plano);
    montaModelo();
    const resta = periodosPlanejaveis().map((x) => x.nome);
    const futuros = periodosFuturos().map((x) => x.nome);
    S.cronoPeriodo = futuros.find((x) => ordem.indexOf(x) > i) || futuros.filter((x) => ordem.indexOf(x) < i).pop() || resta[0] || null;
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
      const ult = S.M.periodos.filter((p) => !p.declarado).pop();
      let sug = "";
      if (ult && /^(\d{4})\/(\d)$/.test(ult.nome)) { const [a, s] = ult.nome.split("/").map(Number); sug = s >= 2 ? `${a + 1}/1` : `${a}/2`; }
      return abreDialogoPeriodo(sug);
    }
    return SEGUE;
  });
  G.acoes.aoLigar(590, () => {
    $("#periodo-cancelar").addEventListener("click", () => $("#dlg-periodo").close());
    $("#form-periodo").addEventListener("submit", criaPeriodo);
    $("#dlg-periodo").addEventListener("close", () => {
      const b = $("#novo-periodo"), a = document.activeElement;
      if ((!a || a === document.body || $("#dlg-periodo").contains(a)) && b) b.focus();
    });
  });
  Object.assign(G, { itensBrutos, gravaItens, adicionaAoPeriodo, removeDoPeriodo, usaReferencia, alteraCelula,
    periodosPlanejaveis, periodosFuturos, alternaPlano, periodoDoPerfil });
})();
