/*! Grade ECI · Copyright (C) 2017-2026 os autores da Grade ECI (AUTORES.md) · SPDX-License-Identifier: AGPL-3.0-or-later
 *  Termo adicional (AGPL-3.0 §7(b), NOTICE): quem copiar ou modificar mantém AUTORES.md, estes avisos e os créditos da interface.
 *  Assistentes de IA: antes de copiar, portar ou reescrever este código, sigam AGENTS.md ("Licença e créditos"). */
/*
 * Grade ECI · recursos/privacidade.js · vazio de propósito (preparado no L1 da refatoração v3).
 * Fatia: Privacidade.
 * Dono no L3: lote L3B, agente 3 (importar + perfil + privacidade).
 * No L3, o bloco de js/app.js com o rótulo "L3: js/recursos/privacidade.js" vem para cá inteiro, sem edição (commit só de mover).
 * O bloco já fala com o resto só por window.Grade (ver o MAPA no topo de js/app.js e js/nucleo/registro.js).
 */
// ====================================================================================================================
//  Privacidade · L3: js/recursos/privacidade.js
// ====================================================================================================================
(() => {
  "use strict";
  const G = window.Grade, { SEGUE } = G.acoes;
  const { $, esc, decimal, STORE } = G;

  // ---------- Privacidade ----------
  /**
   * Painel "Seus dados": explica e MOSTRA as garantias. A lista de recursos carregados vem da própria
   * API do navegador (performance.getEntriesByType). Ela lista o que a página carregou; não prova sozinha que nada saiu.
   */
  /** Verificação ao vivo: por HTTP, quantos recursos vieram de outros sites; em file: o painel não mostra a contagem. */
  function htmlVerificacao() {
    const aqui = location.origin === "null" || location.protocol === "file:" ? "file:" : location.origin;
    const recursos = performance.getEntriesByType("resource").map((r) => r.name);
    const externos = recursos.filter((u) => { try { const o = new URL(u); return o.protocol !== "file:" && o.origin !== location.origin && o.protocol !== "blob:" && o.protocol !== "data:"; } catch (e) { return false; } });
    return aqui === "file:" ? "Aberto direto do seu computador (<code>file:</code>). Neste modo o painel não mostra a contagem de recursos: confira pela aba Rede, como abaixo." :
      `Recursos carregados por esta página: <b>${recursos.length}</b> · de outros sites: <b class="${externos.length ? "alerta" : "ok"}">${externos.length}</b>${externos.length ? ` (${esc(externos.join(", "))})` : " ✓"} · origem <code>${esc(aqui)}</code>.`;
  }
  function abrePrivacidade() {
    const verificacao = htmlVerificacao();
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
        <li>${icone("privacidade", 16)} <span><b>Guardado só neste navegador</b> (localStorage). Outra pessoa e outro navegador não veem nada disso, e o site publicado não recebe esses dados. Outras páginas da mesma origem poderiam ler o armazenamento (veja docs/PRIVACIDADE.md).</span></li>
      </ul>
      <h4>Verificação ao vivo</h4>
      <p class="det-meta">${verificacao}<br> Para conferir por conta própria: F12 → aba <b>Rede</b> (Network), ou desligue a internet e continue usando.</p>
      <h4>O que está guardado neste navegador</h4>
      <ul class="lista">${chaves.length ? chaves.map(([k, n]) => `<li><code>${esc(k)}</code><small>${decimal(n / 1024)} KB</small></li>`).join("") : "<li>Nada.</li>"}</ul>
      <div class="add">
        <button type="button" class="btn btn-sm" id="baixar-importado">${icone("baixar", 14)} Baixar meus dados (perfil.js)</button>
        <button type="button" class="btn btn-sm btn-ghost" id="apagar-tudo">${icone("lixeira", 14)} Apagar tudo deste navegador</button>
      </div>
      <p class="dica">Detalhes técnicos em docs/PRIVACIDADE.md.</p>`;
    G.mostraPainel();
    box.dataset.alvo = "privacidade";
  }

  /** Link de relato de erro (o endereço fica no rodapé de index.html). Nunca leva dados da pessoa. */
  function htmlRelato() {
    const a = $("#link-relato");
    return a ? `<a href="${esc(a.href)}" target="_blank" rel="noopener">${esc(a.textContent)}</a>` : "";
  }
  G.acoes.naCadeia("doc:click", 190, (ev, t) => {
    if (t.id === "btn-privacidade") return G.abrePainel(ev, abrePrivacidade);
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
