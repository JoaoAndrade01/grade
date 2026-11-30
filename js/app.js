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
