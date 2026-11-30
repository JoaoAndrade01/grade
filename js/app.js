/*
 * =============================================================================
 *  Grade Interativa — app.js (refatoração v3, L1)
 * =============================================================================
 *  Aplicação 100% estática (HTML + JS, sem build e sem servidor). Visão geral em
 *  docs/ARQUITETURA.md; formato do perfil em docs/PERFIL.md.
 *
 *  Este arquivo guarda os blocos que o L3 move para js/recursos/ e js/vistas/, e a cola de "A ECI por trás
 *  da Grade". Cada bloco é um IIFE que só fala com o resto por window.Grade: Grade.estado (S), as funções
 *  exportadas por Object.assign(G, …), Grade.vistas, Grade.recursos e Grade.acoes (js/nucleo/registro.js).
 *  Mover um bloco = recortar do banner "// ====" até o "})();" (deixe a linha em branco entre os blocos: assim
 *  os recortes paralelos do L3 não conflitam) e colar, sem editar, no fim do arquivo de destino. Não edite este
 *  MAPA no L3: quem integra o lote atualiza.
 *
 *  DADOS DE ENTRADA (variáveis globais carregadas pelo index.html)
 *    window.courses / window.semesters  js/database.js   currículo (grade fixa, requisitos)
 *    window.optativas                   js/optativas.js  catálogo de eletivas (SIGA)
 *    window.horarios                    js/horarios.js   horários de referência (Notion)
 *    window.guia                        js/guia.js       dificuldade/presença/comentários (Notion)
 *    window.SIGA                        js/siga.js       regras do importador de PDFs do SIGA
 *    window.icone                       js/icones.js     ícones Lucide (SVG embutido)
 *    window.PERFIL                      perfil/perfil.js perfil pessoal (opcional, fora do git)
 *
 *  ESTADO NO NAVEGADOR (localStorage, prefixo "gradeECI.v2.")
 *    perfilImportado  perfil gerado pelo "Importar do SIGA" (tem prioridade sobre perfil.js)
 *    tags, marcacoes  tags de cor e o que foi pintado com o pincel
 *    plano            edições de planejamento/pedidos/extensão e aprovações registradas por você ainda não exportadas
 *                     (plano.removidos = períodos planejados do perfil excluídos no Cronograma)
 *    tema             "claro" | "escuro": escolha do botão sol/lua (js/tema.js); sem ela, segue o sistema
 *    modoClassico     seletor Clássico | Planejador do topo (padrão: Clássico = só a grade e a paleta)
 *    ocultarSeletor   esconde o seletor de modo (o modo continua o escolhido; troca em Configurações)
 *    atalhos          atalhos fixados na barra: perfil, importar, tema, privacidade, referencias, tags (começa vazio)
 *    aparencia        "icone" (Só ícones) | "minimalista" (sem a chave = Ícone + texto); lida, migrada (da chave
 *                     antiga seletorIcones) e aplicada por js/tema.js
 *    cadeado          protege as cursadas contra alterações manuais
 *    foco             modo Foco do Planejador (true/false); tom: "zoeira" (padrão) | "discreto" nas mensagens do Foco
 *    perfilId         identidade local opaca do perfil (nunca dado do aluno); selosAvisados: { id, vistos } conquistas já anunciadas
 *    vista, filtros, exibir, filtroNivel, cronoPeriodo, progressoAberto   preferências de tela
 *
 *  FLUXO (núcleo em js/nucleo/, início em js/iniciar.js)
 *    iniciaEstado()  estado.js: lê perfil e preferências salvas em Grade.estado (S)
 *    montaModelo()   modelo.js: junta currículo + catálogo + perfil (+ edições) no modelo S.M
 *    statusDe()      modelo.js: status efetivo de uma disciplina (pincel > perfil)
 *    totais()        modelo.js: créditos por grupo: ok / prev / plan / cur / analise
 *    render()        casca.js: barra geral e a vista ativa (Grade.vistas.obtem(id).render())
 *    Grade.acoes.liga()  registro.js: instala os ouvintes e as cadeias, na ordem do antigo liga()
 *
 *  MAPA (bloco → arquivo de destino no L3 · linhas neste arquivo)
 *    62–324      js/recursos/detalhes.js            Detalhes da disciplina (painel lateral e folha)
 *    326–746     js/recursos/importar.js            Importar do SIGA (PDFs) e carregar perfil pronto
 *    748–905     js/recursos/perfil-edicao.js       Perfil: exportar, aviso do perfil salvo, criar e editar
 *    907–970     js/recursos/privacidade.js         Privacidade
 *    972–1245    js/recursos/marcacoes.js           Registrar marcações (aprovações registradas por você)
 *    1247–1441   js/recursos/configuracoes.js       Configurações
 *    1443–1747   js/vistas/pedidos.js               Vista Equivalências e Extensão / ACE
 *    1749–1768   fica em js/app.js                  Cola de "A ECI por trás da Grade" (js/eci.js): contexto e aba
 *
 *  PRIVACIDADE: o index.html tem Content-Security-Policy com connect-src 'self' — o navegador
 *  bloqueia qualquer envio para outro endereço. Não adicione scripts, fontes ou APIs externas.
 * =============================================================================
 */



// ====================================================================================================================
//  Privacidade · L3: js/recursos/privacidade.js
// ====================================================================================================================
(() => {
  "use strict";
  const G = window.Grade, { SEGUE } = G.acoes;
  const { $, esc, decimal, STORE, mostraPainel, abrePainel } = G;

  // ---------- Privacidade ----------
  /**
   * Painel "Seus dados": explica e MOSTRA as garantias. A lista de recursos carregados vem da própria
   * API do navegador (performance.getEntriesByType), então dá para conferir que nada saiu deste site.
   */
  function abrePrivacidade() {
    const aqui = location.origin === "null" || location.protocol === "file:" ? "file:" : location.origin;
    const recursos = performance.getEntriesByType("resource").map((r) => r.name);
    const externos = recursos.filter((u) => { try { const o = new URL(u); return o.protocol !== "file:" && o.origin !== location.origin && o.protocol !== "blob:" && o.protocol !== "data:"; } catch (e) { return false; } });
    const chaves = [];
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(STORE)) chaves.push([k.slice(STORE.length), (localStorage.getItem(k) || "").length]); } } catch (e) { /* sem acesso */ }
    const box = $("#detalhes");
    box.innerHTML = `<header><span class="cat-pill">${icone("privacidade", 14)} Privacidade</span><button type="button" class="fechar" aria-label="Fechar">${icone("fechar")}</button></header>
      <h3>Seus dados ficam neste computador</h3>
      <ul class="lista garantias">
        <li>${icone("cadeado", 16)} <span><b>A importação não envia dados.</b> A política de segurança (CSP)
          bloqueia conexões do código com outras origens, scripts externos e envios de formulário.</span></li>
        <li>${icone("offline", 16)} <span><b>Sem servidor, sem conta, sem rastreadores.</b> Tudo (inclusive o leitor de PDF) vem dos arquivos do próprio site.
          Funciona até sem internet.</span></li>
        <li>${icone("importar", 16)} <span><b>PDFs processados neste dispositivo.</b> O leitor de PDF decodifica cada página em memória.
          O importador descarta os cabeçalhos e usa somente as linhas acadêmicas e a data de emissão do BOA.</span></li>
        <li>${icone("privacidade", 16)} <span><b>Guardado só neste navegador</b> (localStorage). Outra pessoa, outro navegador ou o site publicado não veem nada disso.</span></li>
      </ul>
      <h4>Verificação ao vivo</h4>
      <p class="det-meta">${aqui === "file:" ? "Aberto direto do seu computador (<code>file:</code>): nenhum endereço de internet é usado." :
        `Recursos carregados por esta página: <b>${recursos.length}</b> · de outros sites: <b class="${externos.length ? "alerta" : "ok"}">${externos.length}</b>${externos.length ? ` (${esc(externos.join(", "))})` : " ✓"} · origem <code>${esc(aqui)}</code>.`}<br> Para conferir por conta própria: F12 → aba <b>Rede</b> (Network), ou desligue a internet e continue usando.</p>
      <h4>O que está guardado neste navegador</h4>
      <ul class="lista">${chaves.length ? chaves.map(([k, n]) => `<li><code>${esc(k)}</code><small>${decimal(n / 1024)} KB</small></li>`).join("") : "<li>Nada.</li>"}</ul>
      <div class="add">
        <button type="button" class="btn btn-sm" id="baixar-importado">${icone("baixar", 14)} Baixar meus dados (perfil.js)</button>
        <button type="button" class="btn btn-sm btn-ghost" id="apagar-tudo">${icone("lixeira", 14)} Apagar tudo deste navegador</button>
      </div>
      <p class="dica">Detalhes técnicos em docs/PRIVACIDADE.md.</p>`;
    mostraPainel();
    box.dataset.alvo = "privacidade";
  }

  /** Link de relato de erro (o endereço fica no rodapé de index.html). Nunca leva dados da pessoa. */
  function htmlRelato() {
    const a = $("#link-relato");
    return a ? `<a href="${esc(a.href)}" target="_blank" rel="noopener">${esc(a.textContent)}</a>` : "";
  }
  G.acoes.naCadeia("doc:click", 190, (ev, t) => {
    if (t.id === "btn-privacidade") return abrePainel(ev, abrePrivacidade);
    return SEGUE;
  });
  G.acoes.naCadeia("doc:click", 210, (ev, t) => {
    if (t.id === "apagar-tudo") {
      if (!confirm("Apagar TUDO o que este site guardou neste navegador (perfil importado, tags, marcações, planos e preferências)?")) return;
      try { Object.keys(localStorage).filter((k) => k.startsWith(STORE)).forEach((k) => localStorage.removeItem(k)); } catch (e) { /* ok */ }
      location.reload(); return;
    }
    return SEGUE;
  });
  Object.assign(G, { abrePrivacidade, htmlRelato });
})();



// ====================================================================================================================
//  Vista Equivalências e Extensão / ACE · L3: js/vistas/pedidos.js
// ====================================================================================================================
(() => {
  "use strict";
  const G = window.Grade, S = G.estado, { SEGUE } = G.acoes;
  const { $, esc, fmt, clone, formataHorarios, CATS, GRUPOS_OPT, FORCA, EQ_STATUS, EXT_STATUS, cursadasDe, concluido,
    emCurso, getEq, getExt, setLista, fonteDe, statusDe, periodoDe, ativa, valorCat, resumoExtensao, totais,
    semAtual, numerosLivreEscolha, NOTA_RA13, NOTA_RA09, notaHtml, textoAConfirmar, metaDe, periodosPlanejaveis,
    temEdicoes } = G;
  // Base do prazo de 5 anos (CR-04): semestre real, ou só o ano de um bloco de transferidos (`anoDoBloco`).
  // Com só o ano, a idade fica entre `min` e `max`; `aprovadaEm` (data original) não conta para o prazo (D-03), só para requisitos (D-08).
  // Perfis antigos podem trazer historicoAtual "duvida"; os gerados agora nunca gravam esse valor (PC-05).
  const papelEmDuvida = () => !!(S.perfil && S.perfil.fonte && S.perfil.fonte.historicoAtual === "duvida");
  function baseDoPrazo(code) {
    const r = window.PROGRESSO.aprovacaoDoPrazo(S.M.regs[code], S.M.periodos);   // ordem fixa, não a dos períodos
    if (!r) return null;
    // D-03 (js/progresso.js): transferida pelo ano do bloco; declarada sem semestre sem data; pedida pela origem mais tardia.
    const b = window.PROGRESSO.prazoDoRegistro(r, S.M.periodos);
    if (!b) return null;      // declarada sem semestre: "Data de aprovação não confirmada" (sem idade)
    return { ano: b.ano, min: (semAtual() - b.ate) / 2, max: (semAtual() - b.de) / 2, aprovadaEm: r.origens ? null : r.aprovadaEm || null, declarado: !!b.declarado,
      fonte: b.fonte, misto: !!r.origens && r.origem === "declarado" && b.fonte !== "declarado" };
  }
  function htmlNumerosLivre(t) {
    const n = numerosLivreEscolha(t);
    return `<ul class="livre-numeros">
      <li>Grade: <b>${fmt(n.grade)} cr</b> <small>(estimativa da Grade)</small></li>
      <li>${n.presente ? `BOA, soma das não explicitadas: <b>${fmt(n.soma)} cr</b> <small>(${n.emissao ? `BOA de ${esc(n.emissao)}; ` : ""}estimativa)</small>`
        : `BOA: <b>indisponível</b> <small>(${esc(n.motivo)})</small>`}</li>
    </ul>${notaHtml(NOTA_RA13)}`;
  }
  /** Aviso de origem reutilizada em mais de uma dispensa (D-07). `origem` limita o aviso a uma disciplina. */
  function avisoReuso(origem) {
    const lista = S.M.reutilizadas.filter((x) => !origem || x.origem === origem);
    if (!lista.length) return "";
    return `<p class="aviso-dispensa alerta" role="note">⚠ ${lista.map((x) => `${esc(x.origem)} aparece como origem de ${x.alvos.length} dispensas (${x.alvos.map(esc).join(", ")}).`).join(" ")}
      A Resolução CEG 01/2017, art. 46, II, veda reutilizar a mesma origem. Os alvos contam como no histórico; os créditos da origem não são somados de novo.</p>`;
  }
  /** Texto curto da base e da origem de uma cursada, para o pedido e a tabela de livre escolha. */
  function textoBase(b) {
    if (!b) return "";
    // Diz de onde vem a data do prazo: registro do SIGA, bloco de transferidos ou semestre informado por você.
    const frases = [];
    if (b.fonte === "declarado") frases.push("Semestre informado por você, sem registro do SIGA.");
    else if (b.ano != null) frases.push(`Base do prazo: só o ano ${b.ano} (bloco de transferidos).`);
    else if (b.misto) frases.push("Base do prazo: o registro do SIGA (outra origem foi informada por você).");
    if (b.aprovadaEm) frases.push(`Aprovação original em ${b.aprovadaEm}: não conta para o prazo.`);
    return frases.join(" ");
  }
  const boaDe = (c) => ((S.M.boa && S.M.boa.naoExplicitadas) || []).find((d) => d.code === c) || null;
  const chDe = (c) => { const b = boaDe(c); if (b && b.ch) return b.ch; const i = S.M.info(c); return i ? (i.workload || 0) : 0; };
  const crDe = (c) => { const b = boaDe(c); if (b) return b.credits; const i = S.M.info(c); return i ? i.credits || 0 : 0; };
  // Quem usa cada cursada: dispensa automática ou pedido (exceto indeferidos)
  function usosDe(code, ignorar) {
    const u = [];
    if (S.M.dispensou[code]) u.push({ tipo: "dispensa", txt: `dispensou ${S.M.dispensou[code].join(", ")}` });
    getEq().forEach((e, k) => {
      if (k === ignorar || (e.status || "a pedir") === "indeferido") return;
      const c = cursadasDe(e).find((x) => x.code === code);
      if (c) u.push({ tipo: "pedido", k, txt: `${e.status || "a pedir"} → ${e.pedida}${c.papel === "horas" ? " (só horas)" : ""}` });
    });
    return u;
  }

  function descr(code) {
    const i = S.M.info(code);
    if (!i) return `<b>${esc(code)}</b> <small class="alerta">não encontrada</small>`;
    const quando = periodoDe(code, concluido).pop();
    const b = boaDe(code);
    if (b) return `<b>${esc(code)}</b> ${esc(b.name)}<br><small>${fmt(b.credits)} cr · ${b.ch} h · grau ${esc(b.grau)}${quando ? ` · ${esc(quando)}` : ""}</small>`;
    const grupo = i.fonte === "grade" ? "obrigatória" : (GRUPOS_OPT[i.category] || (CATS[i.category] || {}).nome || "").toLowerCase();
    return `<b>${esc(code)}</b> ${esc(i.name)}<br><small>${esc(metaDe(null, valorCat(i), i.category))}${i.workload ? ` · ${i.workload} h` : ""} · ${esc(grupo)}${quando ? ` · ${esc(quando)}` : ""}</small>`;
  }

  // Checagens automáticas de um pedido
  function analisaPedido(e) {
    const cs = cursadasDe(e), pi = S.M.info(e.pedida);
    const ch = cs.reduce((a, c) => a + chDe(c.code), 0);
    const chPed = pi ? pi.workload || 0 : 0;
    const idades = cs.map((c) => ({ code: c.code, base: baseDoPrazo(c.code) }));
    const velhas = idades.filter((c) => c.base && c.base.min > 5);
    const imprecisas = idades.filter((c) => c.base && c.base.min <= 5 && c.base.max > 5 && c.base.ano != null);
    const semData = idades.filter((c) => !c.base);
    const cr = cs.reduce((a, c) => a + crDe(c.code), 0);
    const semConteudo = !cs.some((c) => c.papel !== "horas");
    const repetidas = (e.status || "a pedir") === "indeferido" ? [] : cs.filter((c) => usosDe(c.code, getEq().indexOf(e)).length).map((c) => c.code);
    const pedidaFeita = concluido((S.M.regs[e.pedida] || []).reduce((a, r) => (FORCA[r.status] > FORCA[a] ? r.status : a), "pendente")) && (e.status || "") !== "deferido";
    const semCarga = cs.filter((c) => !chDe(c.code)).map((c) => c.code);   // carga indisponível: a soma não a inclui
    return { cs, ch, chPed, semCarga, velhas, imprecisas, semData, cr, semConteudo, repetidas, pedidaFeita };
  }

  function renderPedidos() {
    const resumo = resumoExtensao();
    const tot = totais(resumo);
    const eqs = getEq(), ext = getExt();
    const boaNE = (S.M.boa && S.M.boa.naoExplicitadas) || null;
    const neCodes = boaNE ? boaNE.map((d) => d.code)
      : Object.keys(S.M.regs).filter((c) => { const i = S.M.info(c); return i && i.fonte === "perfil" && i.category == 3 && concluido(statusDe(c)); });

    // ----- contas -----
    const livreExig = tot[3].total;
    const livreHoje = tot[3].ok + tot[3].prev;
    const reservado = [...S.M.pendConsumo].filter((c) => !S.M.consumidas.has(c) && (S.M.info(c) || {}).category == 3).reduce((a, c) => a + crDe(c), 0);
    const livreDepois = livreHoje - reservado;
    const cenario = (k) => {
      const T = tot[k];
      const depois = T.ok + T.prev + T.analise;
      const falta = Math.max(0, T.total - depois);
      const sobra = depois + T.plan - T.total;
      return { T, depois, falta, faltaSemPlano: Math.max(0, falta - T.plan), sobra };
    };
    const op = cenario(2), hu = cenario(4);
    const planejadas = (k) => periodosPlanejaveis().flatMap((p) => p.itens.filter((it) => it.category == k && emCurso(it.status)).map((it) => ({ p: p.nome, it })));
    const sobraTxt = (k, c) => {
      if (c.sobra <= 0) return "";
      const lista = planejadas(k).filter((x) => valorCat(x.it) <= c.sobra);
      return lista.length ? `<p class="dica">Se tudo for deferido, sobram ${fmt(c.sobra)} cr planejados: dá para tirar ${lista.map((x) => `<b>${esc(x.it.code)}</b> (${esc(x.p)}, ${fmt(valorCat(x.it))} cr${x.it.cel.size ? `, libera ${esc(formataHorarios(x.it.cel).join(", "))}` : ""})`).join(" ou ")}.</p>` : "";
    };
    const linhaConta = (nome, hoje, maisAnal, depois, total, un, extra) =>
      `<tr><td><b>${nome}</b></td><td>${fmt(hoje)}</td><td>${maisAnal ? (maisAnal > 0 ? "+" : "−") + fmt(Math.abs(maisAnal)) : "—"}</td><td><b>${fmt(depois)}</b> / ${fmt(total)} ${un}</td><td>${extra}</td></tr>`;
    const contas = `<section class="sec">
      <h2>Contas automáticas</h2>
      <div class="tabela-rolagem" role="region" tabindex="0" aria-label="Contas automáticas (tabela)"><table class="tabela contas"><thead><tr><th>Grupo</th><th>Hoje</th><th>Pedidos pendentes</th><th>Se tudo for deferido</th><th>Situação</th></tr></thead><tbody>
        ${linhaConta("Optativas", op.T.ok + op.T.prev, op.T.analise, op.depois, op.T.total, "cr",
          op.falta ? `faltam ${fmt(op.falta)} cr · planejados ${fmt(op.T.plan)} cr → ${op.faltaSemPlano ? `<span class="alerta">ainda faltam ${fmt(op.faltaSemPlano)} cr sem período</span>` : `<span class="ok">fecha ✓</span>`}` : `<span class="ok">completo ✓</span>`)}
        ${linhaConta("Humanas", hu.T.ok + hu.T.prev, hu.T.analise, hu.depois, hu.T.total, "cr",
          hu.falta ? `faltam ${fmt(hu.falta)} cr${hu.faltaSemPlano ? ` · <span class="alerta">${fmt(hu.faltaSemPlano)} cr sem período</span>` : ` · <span class="ok">fecha com o planejado ✓</span>`}` : `<span class="ok">completo ✓</span>`)}
        ${linhaConta("Livre escolha", livreHoje, reservado ? -reservado : 0, livreDepois, livreExig, "cr",
          livreDepois >= livreExig ? `<span class="ok">sobram ${fmt(livreDepois - livreExig)} cr acima do exigido ✓</span>` : `<span class="alerta">ficaria ${fmt(livreExig - livreDepois)} cr abaixo do exigido</span>`)}
      </tbody></table></div>
      ${sobraTxt(2, op)}${sobraTxt(4, hu)}
      <p class="dica">Pedidos "a pedir"/"em análise" entram na coluna do meio. Os créditos das cursadas usadas saem de livre escolha; a pedida entra no grupo dela. Indeferidos não contam.</p>
    </section>`;

    // ----- pedidos -----
    const linhasEq = eqs.map((e, k) => {
      const a = analisaPedido(e);
      const cursCell = a.cs.map((c, j) => {
        const base = baseDoPrazo(c.code);
        const id = base ? base.max : null;
        const infoBase = textoBase(base);
        return `<div class="cur">${descr(c.code)}${infoBase ? `<br><small class="base-prazo">${esc(infoBase)}${papelEmDuvida() ? " Estimativa: o histórico do curso atual não foi confirmado." : ""}</small>` : ""}
          <div class="cur-acoes"><select class="campo campo-sm" data-eqpapel="${k}:${j}" aria-label="Papel de ${esc(c.code)} no pedido ${k + 1}"><option value="conteudo" ${c.papel !== "horas" ? "selected" : ""}>conteúdo</option><option value="horas" ${c.papel === "horas" ? "selected" : ""}>só horas</option></select>
          ${base && base.min > 5 ? `<small class="alerta" title="Res. CEG 01/2017">⚠ ${base.ano != null ? "mais de 5 anos" : fmt(Math.floor(id * 2) / 2) + " anos"}: pode exigir exame de suficiência</small>` : ""}
          ${a.cs.length > 1 ? `<button type="button" class="x" data-eqrmc="${k}:${j}" title="Tirar do pedido" aria-label="Tirar ${esc(c.code)} do pedido ${k + 1}">${icone("fechar", 16)}</button>` : ""}</div></div>`;
      }).join("") + `<div class="add add-cur"><input class="campo campo-sm" list="eq-cursadas" data-eqnovo="${k}" aria-label="Juntar outra cursada ao pedido ${k + 1}" placeholder="+ cursada"><button type="button" class="mini-btn" data-eqaddc="${k}">juntar</button></div>`;
      const checks = [
        // D-01: a comparação de carga horária é orientação (a CEG 01/2017 pede conteúdo e orientação, não percentual): sem ✓/✗.
        a.chPed ? `<li class="orientacao-carga">Carga horária: ${a.ch} h de ${a.chPed} h: ${a.ch < a.chPed ? "abaixo da carga da pedida" : a.ch === a.chPed ? "igual" : "acima"}</li>`
          : `<li class="orientacao-carga">Carga horária da pedida indisponível</li>`,
        a.semCarga.length ? `<li class="orientacao-carga">Carga horária indisponível para ${a.semCarga.map(esc).join(", ")}; a soma não a inclui.</li>` : "",
        a.semConteudo ? `<li class="alerta">✗ nenhuma cursada marcada como conteúdo</li>` : "",
        a.velhas.length ? `<li class="alerta">⚠ mais de 5 anos: ${a.velhas.map((v) => esc(v.code)).join(", ")}</li>` : "",
        a.imprecisas.length ? `<li class="alerta">Precisão insuficiente: só o ano é conhecido; pode passar de 5 anos (${a.imprecisas.map((v) => esc(v.code)).join(", ")}).</li>` : "",
        a.semData.length ? `<li class="alerta">Data de aprovação não confirmada: ${a.semData.map((v) => esc(v.code) + (fonteDe(v.code) === "declarado" ? " (aprovação registrada por você, sem semestre)" : "")).join(", ")}</li>` : "",
        a.cs.some((c) => baseDoPrazo(c.code)) ? `<li class="nota-estimativa">${esc(NOTA_RA09)}</li>` : "",
        a.repetidas.length ? `<li class="alerta">⚠ já usada em outro pedido/dispensa: ${a.repetidas.map(esc).join(", ")}</li>` : "",
        S.M.pedidosComConflito.has(e) ? `<li class="alerta">Créditos fora da soma até resolver o uso em duplicidade.</li>` : "",
        a.pedidaFeita ? `<li class="alerta">⚠ a pedida já está aprovada/prevista</li>` : "",
        `<li>usa ${fmt(a.cr)} cr de livre escolha</li>`,
      ].join("");
      return `<tr class="eq-${(e.status || "a pedir").replace(/\W+/g, "-")}">
        <td>${cursCell}</td><td class="seta">→</td><td>${descr(e.pedida)}</td>
        <td><ul class="checks">${checks}</ul></td>
        <td><select class="campo campo-sm" data-eqstatus="${k}" aria-label="Situação do pedido ${k + 1}">${EQ_STATUS.map((x) => `<option ${x === (e.status || "a pedir") ? "selected" : ""}>${x}</option>`).join("")}</select>
          <input class="campo campo-sm" data-eqobs="${k}" aria-label="Observação do pedido ${k + 1}" value="${esc(e.obs || "")}" placeholder="processo, data, motivo…"></td>
        <td><button type="button" class="x" data-eqdel="${k}" title="Remover pedido" aria-label="Remover o pedido ${k + 1}">${icone("fechar", 16)}</button></td></tr>`;
    }).join("");

    const cursadasOpc = neCodes.map((c) => { const u = usosDe(c); return `<option value="${esc(c)}">${esc(c)} — ${esc((boaDe(c) || S.M.info(c) || {}).name || "")}${u.length ? ` (${esc(u.map((x) => x.txt).join("; "))})` : ""}</option>`; }).join("");
    const pedidasOpc = S.M.catalogo.filter((o) => !concluido(statusDe(o.code)) && o.category != 5)
      .map((o) => `<option value="${esc(o.code)}">${esc(o.code)} — ${esc(o.name)} (${GRUPOS_OPT[o.category] || ""}, ${o.workload || "?"} h${ativa(o.code) ? ", ativa" : ""})</option>`).join("");
    const aceOpc = S.M.catalogo.filter((o) => o.category == 5).map((o) => `<option value="${esc(o.code)}">${esc(o.code)} — ${esc(o.name)} (${o.horas} h)</option>`).join("");

    // ----- livre escolha: de onde vem e para onde vai -----
    let somaUsada = 0;
    const linhasLivre = neCodes.map((c) => {
      const cr = crDe(c);
      const u = usosDe(c);
      const usada = S.M.consumidas.has(c);
      if (usada) somaUsada += cr;
      const base = baseDoPrazo(c);
      const idade = !base ? "—" : base.ano != null
        ? `${fmt(Math.floor(base.min * 2) / 2)} a ${fmt(Math.floor(base.max * 2) / 2)} anos${base.min > 5 ? " ⚠" : base.max > 5 ? " (pode passar de 5)" : ""}`
        : `${fmt(Math.floor(base.max * 2) / 2)} anos${base.max > 5 ? " ⚠" : ""}`;
      return `<tr class="${u.length ? "" : "livre"}"><td>${descr(c)}</td><td>${idade}</td>
        <td>${u.length ? u.map((x) => `<span class="chip ${x.tipo === "dispensa" ? "" : "chip-plan"}">${esc(x.txt)}</span>`).join(" ") : `<button type="button" class="chip chip-btn" data-eqcand="${esc(c)}">livre — usar num pedido</button>`}</td></tr>`;
    }).join("");

    const linhasExt = ext.map((a, k) => `<tr>
        <td><input class="campo campo-sm" data-ext="${k}" data-campo="nome" aria-label="Nome da atividade ${k + 1}" value="${esc(a.nome || "")}" placeholder="Atividade"></td>
        <td><input class="campo campo-sm" list="ace-list" data-ext="${k}" data-campo="code" aria-label="Código ACE da atividade ${k + 1}" value="${esc(a.code || "")}" placeholder="Código ACE"></td>
        <td><input class="campo campo-sm num" type="number" min="0" data-ext="${k}" data-campo="horas" aria-label="Horas da atividade ${k + 1}" value="${esc(a.horas || 0)}"></td>
        <td><input class="campo campo-sm" data-ext="${k}" data-campo="periodo" aria-label="Período da atividade ${k + 1}" value="${esc(a.periodo || "")}" placeholder="2027/1"></td>
        <td><span class="situ situ-${(a.status || "planejada").replace(/\W+/g, "-")}">${esc(a.status || "planejada")}</span>
          <select class="campo campo-sm" data-ext="${k}" data-campo="status" aria-label="Situação da atividade ${k + 1}">${EXT_STATUS.map((x) => `<option ${x === (a.status || "planejada") ? "selected" : ""}>${x}</option>`).join("")}</select></td>
        <td><button type="button" class="x" data-extdel="${k}" title="Remover" aria-label="Remover a atividade ${k + 1}">${icone("fechar", 16)}</button></td></tr>`).join("");
    const T5 = tot[5];

    return `<div class="pedidos">
      ${temEdicoes() ? `<p class="aviso-edicao">Há edições só neste navegador. <button type="button" class="btn btn-sm" id="exportar">${icone("baixar", 14)} Exportar perfil.js</button></p>` : ""}
      ${avisoReuso()}
      ${contas}
      <section class="sec">
        <h2>Pedidos de dispensa / equivalência</h2>
        <p class="dica">Um pedido pode juntar várias cursadas para uma eletiva. Marque qual cursada traz o <b>conteúdo</b> e quais entram <b>só pelas horas</b>. O app soma a C.H. só como orientação e avisa sobre o prazo de 5 anos (Res. CEG 01/2017).</p>
        <div class="tabela-rolagem" role="region" tabindex="0" aria-label="Pedidos de dispensa ou equivalência (tabela)"><table class="tabela"><thead><tr><th>Cursada(s)</th><th></th><th>Eletiva pedida</th><th>Checagens</th><th>Situação</th><th></th></tr></thead>
        <tbody>${linhasEq || `<tr><td colspan="6" class="vazio">Nenhum pedido.</td></tr>`}</tbody></table></div>
        <div class="add">
          <input class="campo" list="eq-cursadas" id="eq-c" aria-label="Cursadas do pedido" placeholder="Cursada(s): ex. EET100 + EEL170">
          <span class="seta">→</span>
          <input class="campo" list="eq-pedidas" id="eq-p" aria-label="Eletiva pedida" placeholder="Eletiva pedida (código)">
          <button type="button" class="btn btn-sm" id="eq-add">Adicionar pedido</button>
          <datalist id="eq-cursadas">${cursadasOpc}</datalist><datalist id="eq-pedidas">${pedidasOpc}</datalist>
        </div>
        <p class="dica">A primeira cursada entra como "conteúdo" e as demais como "só horas"; dá para trocar depois.</p>
      </section>
      <section class="sec">
        <h2>Livre escolha ${S.M.boa ? `<small>cursadas não explicitadas no BOA${S.M.boa.emissao ? ` de ${esc(S.M.boa.emissao)}` : ""}</small>` : ""}</h2>
        ${htmlNumerosLivre(tot)}
        <p class="dica">Exigido ${fmt(livreExig)} cr · já consumidos por deferimento ${fmt(somaUsada)} cr · reservados por pedidos pendentes ${fmt(reservado)} cr.</p>
        <div class="tabela-rolagem" role="region" tabindex="0" aria-label="Livre escolha: cursadas e uso (tabela)"><table class="tabela"><thead><tr><th>Disciplina</th><th>Cursada há</th><th>Uso</th></tr></thead><tbody>${linhasLivre}</tbody></table></div>
        ${neCodes.some((c) => baseDoPrazo(c)) ? notaHtml(NOTA_RA09) : ""}
      </section>
      <section class="sec">
        <h2>Extensão / ACE <small>${fmt(T5.ok)} h confirmadas${T5.aConfirmar ? ` · ${textoAConfirmar(T5)}` : ""}${T5.plan ? ` · ${fmt(T5.plan)} h em andamento/planejadas` : ""} · exigido ${fmt(T5.total)} h</small></h2>
        <div class="barra"><span class="b-ok" style="width:${Math.min(100, (T5.ok / T5.total) * 100)}%;background:var(--cat5)"></span><span class="b-plan" style="width:${Math.min(100 - Math.min(100, (T5.ok / T5.total) * 100), (T5.plan / T5.total) * 100)}%;background:color-mix(in srgb, var(--cat5) 30%, transparent)"></span></div>
        ${T5.aConfirmar ? `<p class="ace-duplicidade alerta">Possível duplicidade em ${esc([...resumo.codigosDuvidosos].join(", "))}.
          ${fmt(T5.aConfirmar)} h a confirmar. Confira no SIGA ou com a coordenação.</p>` : ""}
        <div class="tabela-rolagem" role="region" tabindex="0" aria-label="Atividades de extensão e ACE (tabela)"><table class="tabela"><thead><tr><th>Atividade</th><th>Código ACE</th><th>Horas</th><th>Período</th><th>Situação</th><th></th></tr></thead>
        <tbody>${linhasExt || `<tr><td colspan="6" class="vazio">Nenhuma atividade.</td></tr>`}</tbody></table></div>
        <datalist id="ace-list">${aceOpc}</datalist>
        <button type="button" class="btn btn-sm" id="ext-add">${icone("mais", 16)} Atividade</button>
      </section>
    </div>`;
  }
  G.vistas.registra("pedidos", { rotulo: "Equivalências e Extensão / ACE", noFoco: false, render: renderPedidos });
  G.acoes.naCadeia("painel:click", 40, (ev, t) => {
    // equivalências / extensão
    const ne = (S.M.boa && S.M.boa.naoExplicitadas) || null;
    const validaCursada = (c) => {
      if (ne && !ne.some((d) => d.code === c)) { alert(`${c} não está entre as disciplinas cursadas e não explicitadas do seu BOA.`); return false; }
      if (!S.M.info(c)) { alert(`Código ${c} não encontrado.`); return false; }
      return true;
    };
    if (t.closest("#eq-add")) {
      const cods = ($("#eq-c").value || "").toUpperCase().match(/[A-Z]{3}[A-Z0-9]{3}/g) || [];
      const q = (($("#eq-p").value || "").toUpperCase().match(/[A-Z]{3}[A-Z0-9]{3}/) || [""])[0];
      if (!cods.length || !q) return alert("Informe a(s) cursada(s) e a eletiva pedida.");
      if (!cods.every(validaCursada)) return;
      if (!S.M.info(q)) return alert(`Código ${q} não encontrado.`);
      const cursadas = [...new Set(cods)].map((c, j) => ({ code: c, papel: j === 0 ? "conteudo" : "horas" }));
      return setLista("equivalencias", clone(getEq()).concat([{ cursadas, pedida: q, status: "a pedir" }]));
    }
    const ac = t.closest("[data-eqaddc]");
    if (ac) {
      const k = +ac.dataset.eqaddc, inp = document.querySelector(`[data-eqnovo="${k}"]`);
      const c = ((inp.value || "").toUpperCase().match(/[A-Z]{3}[A-Z0-9]{3}/) || [""])[0];
      if (!c || !validaCursada(c)) return;
      const arr = clone(getEq()); const cs = cursadasDe(arr[k]);
      if (!cs.some((x) => x.code === c)) cs.push({ code: c, papel: "horas" });
      arr[k].cursadas = cs; delete arr[k].cursada;
      return setLista("equivalencias", arr);
    }
    const rc = t.closest("[data-eqrmc]");
    if (rc) {
      const [k, j] = rc.dataset.eqrmc.split(":").map(Number);
      const arr = clone(getEq()); const cs = cursadasDe(arr[k]); cs.splice(j, 1);
      arr[k].cursadas = cs; delete arr[k].cursada;
      return setLista("equivalencias", arr);
    }
    const ec = t.closest("[data-eqcand]");
    if (ec) {
      const inp = $("#eq-c"); const atual = (inp.value || "").trim();
      inp.value = atual && !atual.includes(ec.dataset.eqcand) ? `${atual} + ${ec.dataset.eqcand}` : ec.dataset.eqcand;
      inp.scrollIntoView({ block: "center" }); return;
    }
    const ed = t.closest("[data-eqdel]");
    if (ed) { const arr = clone(getEq()); arr.splice(+ed.dataset.eqdel, 1); return setLista("equivalencias", arr); }
    if (t.closest("#ext-add")) return setLista("extensao", clone(getExt()).concat([{ nome: "", horas: 0, status: "a pedir" }]));
    const xd = t.closest("[data-extdel]");
    if (xd) { const arr = clone(getExt()); arr.splice(+xd.dataset.extdel, 1); return setLista("extensao", arr); }
    return SEGUE;
  });
  G.acoes.naCadeia("painel:change", 20, (ev, t) => {
    if (t.dataset.eqpapel) {
      const [k, j] = t.dataset.eqpapel.split(":").map(Number);
      const arr = clone(getEq()); const cs = cursadasDe(arr[k]); cs[j].papel = t.value;
      arr[k].cursadas = cs; delete arr[k].cursada;
      return setLista("equivalencias", arr);
    }
    if (t.dataset.eqstatus != null || t.dataset.eqobs != null) {
      const arr = clone(getEq()), k = +(t.dataset.eqstatus ?? t.dataset.eqobs);
      if (t.dataset.eqstatus != null) arr[k].status = t.value; else arr[k].obs = t.value;
      setLista("equivalencias", arr);
    }
    if (t.dataset.ext != null) {
      const arr = clone(getExt()), k = +t.dataset.ext;
      arr[k][t.dataset.campo] = t.dataset.campo === "horas" ? Math.max(0, Number(t.value) || 0) : t.value;
      if (t.dataset.campo === "code" && !arr[k].nome) { const i = S.M.info(t.value); if (i) { arr[k].nome = i.name; if (!arr[k].horas) arr[k].horas = i.horas || 0; } }
      setLista("extensao", arr);
    }
  });
  Object.assign(G, { avisoReuso });
})();

// ====================================================================================================================
//  Cola de "A ECI por trás da Grade" (js/eci.js): contexto e aba · fica em js/app.js
// ====================================================================================================================
(() => {
  "use strict";
  const G = window.Grade, S = G.estado;
  const { esc, anuncia, carregaScript, carregaPdfJs } = G;

  // ---------- "A ECI por trás da Grade": só leitura do currículo, sem tocar no perfil ----------
  function contextoECI() {
    const info = (code) => { const i = S.M.info(code); return i && { code: i.code, name: i.name, semester: i.semester, req: i.req.slice(), coreq: i.coreq.slice() }; };
    const curriculo = {}, catalogo = {};
    S.M.grade.forEach((c) => { if (c.code) curriculo[c.code] = { category: c.category }; });
    S.M.catalogo.forEach((o) => { catalogo[o.code] = { category: o.category || 2 }; });
    return { info, esc, icone: window.icone, carregaScript, carregaPdfJs, curriculo, catalogo, anuncia, codigos: Object.keys(S.M.curr) };
  }
  G.vistas.registra("eci", { rotulo: "A ECI por trás da Grade", noFoco: false,
    render: () => window.ECI.renderSecao(contextoECI()), montado: (painel) => window.ECI.montado(painel, contextoECI()) });
  Object.assign(G, { contextoECI });
})();
