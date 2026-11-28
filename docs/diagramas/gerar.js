// Gera os diagramas da arquitetura a partir de um único conjunto de relações:
//   - os SVGs (com as marcas locais e ícones de arquivo) em docs/diagramas/;
//   - os blocos Mermaid de docs/ARQUITETURA.md, entre os marcadores <!-- mermaid:ID --> e <!-- /mermaid:ID -->.
// Cada vista tem título, fronteira (grupos), nós, relações direcionadas e um estado (v2.1.0 ou planejado).
// O conteúdo e as relações são os mesmos em todos os estilos; o estilo só muda o desenho.
//
// Uso, sem dependências:
//   node docs/diagramas/gerar.js                      estilo atual, em docs/diagramas/ e em ARQUITETURA.md
//   node docs/diagramas/gerar.js --estilo=b           estilo B, em docs/diagramas/ e em ARQUITETURA.md
//   node docs/diagramas/gerar.js --estilo=c --saida=<pasta>   só os SVGs, na pasta indicada
// Estilos: a (refinado), b (limpo, C4 plano) e c (minimalista, monocromático com um destaque).
const fs = require('node:fs');
const path = require('node:path');

const opcoes = {};
for (const arg of process.argv.slice(2)) {
  const m = /^--(estilo|saida)=(.+)$/.exec(arg);
  if (!m) throw new Error(`Opção desconhecida: ${arg}. Use --estilo=a|b|c e --saida=<pasta>.`);
  opcoes[m[1]] = m[2];
}

// Tipos de nó: pessoa, sistema (a Grade), externo (serviço de terceiros), privado (dados da pessoa),
// planejado (ainda não existe), aviso e selo (uma garantia). Sem tipo: uma parte da Grade.
// Relação: [origem, destino, rótulo opcional, 'nota' opcional, rota opcional]. Uma nota liga um aviso ou uma
// garantia ao elemento a que se refere, sem seta. A rota ({ lados: [saída, chegada], canal }) e o campo `novo` da
// vista (posições ajustadas) só valem nos estilos a, b e c; o desenho atual não muda.
const vistas = [
  {
    id: 'atual', arquivo: 'arquitetura-atual.svg', direcao: 'LR',
    w: 1640, h: 900, titulo: 'FLUXO DE DADOS DA GRADE ECI', estado: 'ESTADO: v2.1.0',
    descricao: 'Dados públicos e o perfil local alimentam o modelo, que calcula o que cada tela mostra. Configurações cuida do perfil e dos dados, o perfil pode ser exportado e as experiências da ECI usam dados fictícios. A importação acontece no dispositivo e as estimativas levam nota: a Grade orienta, não confirma.',
    grupos: [
      { x: 20, y: 90, w: 290, h: 790, rot: 'ORIGENS DOS DADOS' },
      { x: 360, y: 90, w: 320, h: 790, rot: 'PROCESSAMENTO' },
      { x: 720, y: 90, w: 250, h: 790, rot: 'ARQUIVOS' },
      { x: 1010, y: 90, w: 610, h: 790, rot: 'GRADE INTERATIVA (no seu navegador)', destaque: true },
    ],
    nos: [
      { id: 'siga', x: 45, y: 130, w: 240, h: 100, icon: 'ufrj', t: ['SIGA', 'Currículo público'], tipo: 'externo' },
      { id: 'notion', x: 45, y: 260, w: 240, h: 100, icon: 'notion', t: ['Notion', 'Horários e guia de ECI'], tipo: 'externo' },
      { id: 'pdf', x: 45, y: 570, w: 240, h: 100, icon: 'pdf', t: ['PDFs do aluno', 'Histórico e BOA'], tipo: 'privado' },
      { id: 'aluno', x: 45, y: 400, w: 240, h: 110, icon: 'user', t: ['Você', 'planos, pedidos,', 'tags'], tipo: 'pessoa' },
      { id: 'extr', x: 380, y: 190, w: 280, h: 110, icon: 'cog', t: ['Extração', '1× por semestre', '(à mão, com validador)'] },
      { id: 'imp', x: 380, y: 565, w: 280, h: 110, icon: 'scripts', t: ['Importador', 'siga.js e gerar_perfil.py', 'Mesmas regras'] },
      { id: 'csp', x: 380, y: 740, w: 280, h: 90, icon: 'shield-check', t: ['Importação no dispositivo', 'Cabeçalhos pessoais descartados'], tipo: 'selo' },
      { id: 'db', x: 740, y: 120, w: 210, h: 64, icon: 'js', t: ['database.js', 'Currículo'] },
      { id: 'opt', x: 740, y: 196, w: 210, h: 64, icon: 'js', t: ['optativas.js', 'Eletivas'] },
      { id: 'hor', x: 740, y: 272, w: 210, h: 64, icon: 'js', t: ['horarios.js', 'Turmas'] },
      { id: 'guia', x: 740, y: 348, w: 210, h: 64, icon: 'js', t: ['guia.js', 'Dificuldade'] },
      { id: 'perfil', x: 740, y: 450, w: 210, h: 110, icon: 'hard-drive', t: ['Seu perfil', 'localStorage', 'ou perfil.js'], tipo: 'privado' },
      { id: 'demo', x: 740, y: 740, w: 210, h: 70, icon: 'js', t: ['demo-pdf.js', 'PDFs fictícios e paridade'] },
      { id: 'modelo', x: 1035, y: 150, w: 300, h: 260, icon: 'layers', t: ['Modelo', 'status · créditos', 'requisitos · fase'] },
      { id: 'faixa', x: 1035, y: 450, w: 300, h: 90, icon: 'scroll-text', t: ['Aviso e notas de estimativa', 'A Grade orienta, não confirma'], tipo: 'aviso' },
      { id: 'cfg', x: 1035, y: 575, w: 300, h: 66, icon: 'gear', t: ['Configurações', 'Perfil e dados, tema e atalhos'], peq: true },
      { id: 'exp', x: 1035, y: 660, w: 300, h: 66, icon: 'download', t: ['Exportar', 'perfil.js'], peq: true },
      { id: 'eci', x: 1035, y: 750, w: 300, h: 80, icon: 'book-open-check', t: ['A ECI por trás da Grade', 'Dados fictícios'], peq: true },
      { id: 'g1', x: 1395, y: 120, w: 205, h: 60, icon: 'palette', t: ['Grade', 'Tags e Trilha'], peq: true },
      { id: 'g2', x: 1395, y: 192, w: 205, h: 60, icon: 'list-tree', t: ['Linha do tempo'], peq: true },
      { id: 'g3', x: 1395, y: 264, w: 205, h: 60, icon: 'calendar-days', t: ['Cronograma'], peq: true },
      { id: 'g5', x: 1395, y: 336, w: 205, h: 60, icon: 'book-open-check', t: ['Optativas'], peq: true },
      { id: 'g4', x: 1395, y: 408, w: 205, h: 60, icon: 'scroll-text', t: ['Equivalências', 'Extensão/ACE'], peq: true },
      { id: 'g6', x: 1395, y: 480, w: 205, h: 60, icon: 'trophy', t: ['Conquistas', 'no Foco'], peq: true },
    ],
    rels: [['siga', 'extr'], ['notion', 'extr'], ['pdf', 'imp'], ['aluno', 'perfil'], ['imp', 'csp', '', 'nota'],
      ['extr', 'db'], ['extr', 'opt'], ['extr', 'hor'], ['extr', 'guia'], ['imp', 'perfil'],
      ['db', 'modelo'], ['opt', 'modelo'], ['hor', 'modelo'], ['guia', 'modelo'], ['perfil', 'modelo'],
      ['perfil', 'cfg'], ['perfil', 'exp'], ['demo', 'eci'],
      ['modelo', 'g1'], ['modelo', 'g2'], ['modelo', 'g3'], ['modelo', 'g5'], ['modelo', 'g4'], ['modelo', 'g6'],
      ['modelo', 'faixa', 'estimativas', 'nota']],
  },
  {
    id: 'contexto', arquivo: 'c4-contexto.svg', direcao: 'TB',
    w: 1500, h: 620, titulo: 'C4 · NÍVEL 1 · CONTEXTO', estado: 'ESTADO: v2.1.0',
    descricao: 'O aluno usa a Grade ECI no próprio navegador e baixa os PDFs no SIGA. O GitHub hospeda o site e recebe relatos em Issues públicas. Quem mantém confere o SIGA e o Notion e publica versões revisadas no GitHub.',
    grupos: [
      { x: 440, y: 245, w: 580, h: 210, rot: 'NO NAVEGADOR DO ALUNO (os dados ficam aqui)', destaque: true },
    ],
    nos: [
      { id: 'siga', x: 330, y: 90, w: 300, h: 100, icon: 'ufrj', t: ['SIGA', 'Currículo, Histórico e BOA'], tipo: 'externo' },
      { id: 'notion', x: 870, y: 90, w: 300, h: 100, icon: 'notion', t: ['Notion · Grades de ECI', 'Horários e guia dos alunos'], tipo: 'externo' },
      { id: 'aluno', x: 20, y: 300, w: 280, h: 110, icon: 'user', t: ['Aluno de ECI', 'planeja o curso'], tipo: 'pessoa' },
      { id: 'grade', x: 470, y: 280, w: 520, h: 140, icon: 'layers', t: ['Grade ECI (v2.1.0)', 'Site estático: sem servidor próprio.', 'PDFs e perfil só neste navegador'], tipo: 'sistema' },
      { id: 'mant', x: 1200, y: 300, w: 280, h: 110, icon: 'users', t: ['Quem mantém', 'confere as fontes'], tipo: 'pessoa' },
      { id: 'gh', x: 470, y: 490, w: 520, h: 100, icon: 'git-branch', t: ['GitHub', 'Pages, repositório e Issues públicas'], tipo: 'externo' },
    ],
    rels: [
      ['aluno', 'siga', 'baixa Histórico e BOA (PDF)', '', { lados: ['T', 'L'] }],
      ['aluno', 'grade', 'importa, planeja e consulta'],
      ['aluno', 'gh', 'relata erros em Issues', '', { lados: ['B', 'L'] }],
      ['gh', 'grade', 'serve os arquivos estáticos'],
      ['mant', 'notion', 'confere horários e guia'],
      ['mant', 'siga', 'confere o currículo', '', { lados: ['T', 'B'], canal: 214 }],
      ['mant', 'gh', 'publica versões revisadas', '', { lados: ['B', 'R'] }],
    ],
    novo: { siga: { x: 520 }, notion: { x: 1190 }, mant: { x: 1187 } },
  },
  {
    id: 'conteineres', arquivo: 'c4-conteineres.svg', direcao: 'LR',
    w: 1500, h: 600, titulo: 'C4 · NÍVEL 2 · CONTÊINERES', estado: 'ESTADO: v2.1.0',
    descricao: 'A aplicação JavaScript roda no navegador e guarda o perfil no armazenamento local. O GitHub Pages entrega os arquivos estáticos. O perfil exportado fica no computador e o importador de terminal é opcional.',
    grupos: [
      { x: 360, y: 100, w: 520, h: 340, rot: 'NO NAVEGADOR DO ALUNO', destaque: true },
      { x: 960, y: 100, w: 520, h: 430, rot: 'NO COMPUTADOR DO ALUNO (fora do navegador)' },
    ],
    nos: [
      { id: 'aluno', x: 20, y: 460, w: 260, h: 100, icon: 'user', t: ['Aluno de ECI'], tipo: 'pessoa' },
      { id: 'pages', x: 20, y: 120, w: 280, h: 130, icon: 'globe', t: ['GitHub Pages', 'Serve o app e os dados', 'de referência (js/*.js)'], tipo: 'externo' },
      { id: 'app', x: 390, y: 140, w: 460, h: 130, icon: 'layers', t: ['Aplicação Grade', 'HTML, CSS e JavaScript.', 'Importa PDFs com pdf.js'], tipo: 'sistema' },
      { id: 'storage', x: 390, y: 330, w: 460, h: 90, icon: 'hard-drive', t: ['Armazenamento local', 'localStorage, por origem'], tipo: 'privado' },
      { id: 'arq', x: 990, y: 140, w: 460, h: 110, icon: 'js', t: ['Arquivo exportado', 'perfil.js ou .json, sob seu controle'], tipo: 'privado' },
      { id: 'cli', x: 990, y: 400, w: 460, h: 110, icon: 'py', t: ['Importador de terminal', 'Python (pypdf) ou Node. Opcional', 'Mesmas regras do navegador'] },
    ],
    rels: [
      ['aluno', 'app', 'usa'],
      ['pages', 'app', 'entrega os arquivos'],
      ['app', 'storage', 'grava e lê o perfil'],
      ['app', 'arq', 'exporta'],
      ['arq', 'app', 'carrega'],
      ['aluno', 'cli', 'opcional: PDFs no terminal'],
      ['cli', 'arq', 'gera'],
    ],
    novo: { pages: { w: 250 } },
  },
  {
    id: 'componentes', arquivo: 'c4-componentes.svg', direcao: 'LR',
    w: 1500, h: 790, titulo: 'C4 · NÍVEL 3 · COMPONENTES DA APLICAÇÃO', estado: 'ESTADO: v2.1.0',
    descricao: 'A interface aciona a importação, pede ao modelo os cálculos e grava preferências na persistência. O modelo consulta os dados de referência e o perfil. As experiências didáticas usam dados fictícios e não leem nem gravam o perfil.',
    grupos: [
      { x: 290, y: 90, w: 1190, h: 670, rot: 'APLICAÇÃO GRADE (JavaScript no navegador)', destaque: true },
    ],
    nos: [
      { id: 'aluno', x: 20, y: 300, w: 230, h: 110, icon: 'user', t: ['Aluno de ECI'], tipo: 'pessoa' },
      { id: 'interface', x: 330, y: 290, w: 330, h: 140, icon: 'list-tree', t: ['Interface', 'Telas, Configurações,', 'aviso e notas (js/app.js)'] },
      { id: 'tema', x: 740, y: 110, w: 310, h: 90, icon: 'palette', t: ['Tema e aparência', 'js/tema.js'] },
      { id: 'importacao', x: 740, y: 220, w: 310, h: 110, icon: 'scripts', t: ['Importação do SIGA', 'js/siga.js e pdf.js:', 'leitura e prévia'] },
      { id: 'modelo', x: 740, y: 440, w: 310, h: 120, icon: 'calendar-days', t: ['Modelo e regras', 'progresso.js e conquistas.js', 'créditos, requisitos e selos'] },
      { id: 'eci', x: 740, y: 620, w: 310, h: 110, icon: 'book-open-check', t: ['A ECI por trás da Grade', 'js/eci.js e demo-pdf.js', 'Só dados fictícios'] },
      { id: 'persist', x: 1130, y: 295, w: 320, h: 130, icon: 'hard-drive', t: ['Persistência local', 'localStorage, exportar e', 'carregar perfil'], tipo: 'privado' },
      { id: 'dados', x: 1130, y: 500, w: 320, h: 130, icon: 'js', t: ['Dados de referência', 'database, optativas,', 'horários e guia'] },
    ],
    rels: [
      ['aluno', 'interface', 'usa'],
      ['interface', 'tema', 'aplica'],
      ['interface', 'importacao', 'aciona'],
      ['interface', 'modelo', 'pede os cálculos'],
      ['interface', 'eci', 'abre as experiências'],
      ['interface', 'persist', 'preferências e exportação'],
      ['importacao', 'persist', 'grava o perfil confirmado'],
      ['modelo', 'persist', 'lê o perfil'],
      ['modelo', 'dados', 'consulta'],
    ],
    novo: {
      interface: { x: 320, w: 250 }, tema: { x: 700, w: 300 }, importacao: { x: 700, w: 300 }, modelo: { x: 700, w: 300 },
      eci: { x: 700, w: 300 }, persist: { x: 1150, w: 300 }, dados: { x: 1150, w: 300 },
    },
  },
  {
    id: 'manutencao', arquivo: 'fluxo-manutencao.svg', direcao: 'LR',
    w: 1500, h: 600, titulo: 'FLUXO DE MANUTENÇÃO', estado: 'ESTADO: v2.1.0 (manual)',
    descricao: 'Uma mudança vira um commit candidato, é testada pelo kit, pela paridade, pelo validador e pelas verificações de acessibilidade, é revisada por outra pessoa e só então o mesmo hash é publicado no GitHub Pages.',
    grupos: [
      { x: 20, y: 90, w: 300, h: 470, rot: 'CONTRIBUIÇÃO' },
      { x: 390, y: 90, w: 470, h: 470, rot: 'VERIFICAÇÃO DO CANDIDATO (por hash)', destaque: true },
      { x: 930, y: 90, w: 550, h: 470, rot: 'REVISÃO E PUBLICAÇÃO' },
    ],
    nos: [
      { id: 'colab', x: 50, y: 150, w: 240, h: 110, icon: 'users', t: ['Alunos e quem mantém', 'Issue, branch e', 'Pull Request'], tipo: 'pessoa' },
      { id: 'issues', x: 50, y: 400, w: 240, h: 110, icon: 'scroll-text', t: ['Issues públicas', 'relatos com dados', 'fictícios'], tipo: 'externo' },
      { id: 'cand', x: 420, y: 140, w: 410, h: 80, icon: 'git-branch', t: ['Commit candidato', 'hash completo'] },
      { id: 'kit', x: 420, y: 250, w: 410, h: 70, icon: 'py', t: ['Kit de interface', 'seis pares motor × abertura'], peq: true },
      { id: 'par', x: 420, y: 335, w: 410, h: 70, icon: 'py', t: ['Paridade JS × Python', 'e oráculos escritos à mão'], peq: true },
      { id: 'val', x: 420, y: 420, w: 410, h: 55, icon: 'book-open-check', t: ['Validador dos dados (RF-17)'], peq: true },
      { id: 'acc', x: 420, y: 490, w: 410, h: 55, icon: 'shield-check', t: ['axe, contraste, teclado, CSP'], peq: true },
      { id: 'rev', x: 960, y: 230, w: 230, h: 130, icon: 'users', t: ['Revisão', 'por outra pessoa', 'e aprovação do hash'], tipo: 'pessoa' },
      { id: 'pages', x: 1230, y: 150, w: 220, h: 110, icon: 'globe', t: ['GitHub Pages', 'o mesmo hash'], tipo: 'externo' },
      { id: 'rel', x: 1230, y: 330, w: 220, h: 110, icon: 'git-branch', t: ['Tag da versão', 'e release com notas'], tipo: 'externo' },
    ],
    rels: [
      ['colab', 'cand', 'envia a mudança'],
      ...['kit', 'par', 'val', 'acc'].map((id) => ['cand', id, '', '', { lados: ['L', 'L'], canal: 404, tronco: true }]),
      ['kit', 'rev'], ['par', 'rev'], ['val', 'rev'], ['acc', 'rev'],
      ['rev', 'pages', 'publica'],
      ['pages', 'rel', 'registra'],
      ['issues', 'colab', 'relatos'],
    ],
  },
  {
    id: 'automacao', arquivo: 'plano-notion.svg', direcao: 'LR',
    w: 1500, h: 660, titulo: 'AUTOMAÇÃO COM O NOTION', estado: 'PLANEJADO · FORA DA v2.1.0', planejado: true,
    descricao: 'Plano ainda não implementado. Primeiro um piloto com exportação CSV; depois leitura pela API, com conexão criada no espaço dos autores. Um conversor gera os arquivos, a validação falha fechada e a rotina propõe um Pull Request que uma pessoa revisa. Nada é publicado sem revisão.',
    grupos: [
      { x: 20, y: 90, w: 320, h: 540, rot: 'FONTES', plan: true },
      { x: 390, y: 90, w: 380, h: 540, rot: 'LEITORES', plan: true },
      { x: 820, y: 90, w: 330, h: 540, rot: 'GITHUB ACTIONS (semanal e manual)', plan: true },
      { x: 1200, y: 90, w: 280, h: 540, rot: 'REVISÃO E PUBLICAÇÃO', plan: true },
    ],
    nos: [
      { id: 'notion', x: 50, y: 230, w: 260, h: 110, icon: 'notion', t: ['Notion', 'Turmas e Disciplinas', 'só linhas aprovadas'], tipo: 'planejado' },
      { id: 'siga', x: 50, y: 470, w: 260, h: 110, icon: 'ufrj', t: ['SIGA', 'Currículo público'], tipo: 'planejado' },
      { id: 'csv', x: 420, y: 130, w: 320, h: 100, icon: 'js', t: ['1º passo: CSV', 'exportado do Notion (piloto)'], tipo: 'planejado' },
      { id: 'api', x: 420, y: 270, w: 320, h: 100, icon: 'cog', t: ['Depois: API de leitura', 'conexão nos autores,', 'versão fixada'], tipo: 'planejado' },
      { id: 'cur', x: 420, y: 470, w: 320, h: 110, icon: 'py', t: ['Atualizador do currículo', 'RF-16'], tipo: 'planejado' },
      { id: 'conv', x: 850, y: 170, w: 270, h: 120, icon: 'py', t: ['Conversor', 'gera horarios.js e guia.js', 'saída determinística'], tipo: 'planejado' },
      { id: 'val', x: 850, y: 350, w: 270, h: 140, icon: 'book-open-check', t: ['Validação', 'RF-17, diff e queda em massa.', 'Falha fechada: preserva', 'o último conjunto bom'], tipo: 'planejado' },
      { id: 'pr', x: 1230, y: 140, w: 220, h: 110, icon: 'git-branch', t: ['Pull Request', 'nunca commit direto'], tipo: 'planejado' },
      { id: 'rev', x: 1230, y: 290, w: 220, h: 110, icon: 'users', t: ['Revisão humana', 'e aprovação'], tipo: 'planejado' },
      { id: 'pages', x: 1230, y: 440, w: 220, h: 110, icon: 'globe', t: ['GitHub Pages', 'publica o hash aprovado'], tipo: 'planejado' },
    ],
    rels: [
      ['notion', 'csv'], ['notion', 'api'], ['csv', 'conv', 'primeiro'], ['api', 'conv', 'depois'],
      ['siga', 'cur'], ['cur', 'val'], ['conv', 'val'],
      ['val', 'pr', 'só se passar'], ['pr', 'rev'], ['rev', 'pages', 'merge'],
    ],
  },
];

// ---------------------------------------------------------------------------------------------------------------
// Estilos. `atual` reproduz o desenho que já estava versionado; a, b e c são as alternativas.
// Cada estilo define o CSS, as cores dos ícones de arquivo e os recursos extras do desenho:
//   portas: espalha as pontas das setas que chegam ao mesmo lado de um nó;
//   esquerda: liga pelo lado quando o destino está à esquerda (em vez de dar a volta por cima);
//   legenda: faixa de legenda embaixo; etiquetas: nome do tipo no alto do nó (pista além da cor);
//   marcas: 'normal', 'cracha' (fundo branco atrás da marca) ou 'cinza' (marca em tons de cinza).
const ESTILOS = {
  atual: {
    fundo: '#fcfdff', raio: 12, raioGrupo: 20, portas: false, esquerda: false, legenda: false, etiquetas: false, marcas: 'normal',
    arquivos: { pdf: '#bd2527', js: ['#f4cd47', '#2b2100'], py: '#235f9c', scripts: '#5145a0' },
    seta: '#7186a2',
    css: [
      'text{font-family:system-ui,Segoe UI,Arial,sans-serif;fill:#142238}',
      '.titulo{font-size:28px;font-weight:750}.coluna{font-size:13px;font-weight:700;letter-spacing:.8px;fill:#384d69}',
      '.estado{font-size:14px;font-weight:700;letter-spacing:.6px;fill:#384d69}.estado.plan{fill:#8a4b00}',
      '.rotulo{font-size:15px;font-weight:700}.rotulo.compacto{font-size:14px}.descricao{font-size:12px;fill:#465973}',
      '.rel{font-size:12px;fill:#2a4666;paint-order:stroke;stroke:#fcfdff;stroke-width:5px;stroke-linejoin:round}',
      '.grupo{fill:#f0f4fa;stroke:#cbd7e6}.destaque{fill:#edf0ff;stroke:#c7cbef}.grupo.plan{stroke:#d3a766;stroke-dasharray:8 5;fill:#fffaf1}',
      '.no{fill:#fff;stroke:#cbd7e6}.local{fill:#edfaf3;stroke:#a0cfb4}.privado{fill:#fff8e9;stroke:#dbbd86}',
      '.pessoa{fill:#eef6ff;stroke:#9fc0e6}.sistema{fill:#e6ecff;stroke:#8da4e6;stroke-width:2}.externo{fill:#f3f4f6;stroke:#b6bec9}',
      '.aviso{fill:#fff3e2;stroke:#e0b06a}.planejado{stroke:#d3a766;stroke-dasharray:8 5;fill:#fffdf8}',
      '.icone{fill:none;stroke:#2a4666;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}',
      '.setas{fill:none;stroke:#7186a2;stroke-width:1.6;marker-end:url(#seta)}',
    ],
    cssNotas: '.notas{fill:none;stroke:#7186a2;stroke-width:1.6;stroke-dasharray:5 5}',
  },
  // A · refinado: o mesmo desenho, com texto mais escuro, setas visíveis, pontas espalhadas e legenda.
  a: {
    nome: 'A · refinado', fundo: '#fcfdff', raio: 12, raioGrupo: 18, portas: true, esquerda: true, legenda: true, etiquetas: false, marcas: 'normal',
    arquivos: { pdf: '#b4232a', js: ['#f2c84b', '#2b2100'], py: '#235f9c', scripts: '#4c3f9e' },
    seta: '#56708f',
    css: [
      'text{font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;fill:#0f1b2d}',
      '.titulo{font-size:27px;font-weight:750;letter-spacing:.2px}.coluna{font-size:13px;font-weight:700;letter-spacing:.9px;fill:#2c4260}',
      '.estado{font-size:14px;font-weight:700;letter-spacing:.6px;fill:#2c4260}.estado.plan{fill:#7a4200}',
      '.rotulo{font-size:15px;font-weight:700}.rotulo.compacto{font-size:14px}.descricao{font-size:12.5px;fill:#3a4d66}',
      '.rel{font-size:12.5px;font-weight:600;fill:#1f3d5e;paint-order:stroke;stroke:#fcfdff;stroke-width:6px;stroke-linejoin:round}',
      '.grupo{fill:#f1f5fa;stroke:#c3d0e1}.destaque{fill:#eef0ff;stroke:#aeb4ea;stroke-width:1.5}.grupo.plan{stroke:#c08a3e;stroke-dasharray:8 5;fill:#fffaf1}',
      '.no{fill:#fff;stroke:#b3c3d8;filter:url(#sombra)}.local{fill:#eaf8f0;stroke:#7fbf9b}.privado{fill:#fff7e6;stroke:#d2a65a}',
      '.pessoa{fill:#ebf4ff;stroke:#86b0e0}.sistema{fill:#e4eaff;stroke:#7d96e0;stroke-width:2}.externo{fill:#f2f3f5;stroke:#a7b0bc}',
      '.aviso{fill:#fff1dc;stroke:#d99a45}.planejado{stroke:#c08a3e;stroke-dasharray:8 5;fill:#fffdf8}',
      '.icone{fill:none;stroke:#23405f;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}',
      '.setas{fill:none;stroke:#56708f;stroke-width:1.7;marker-end:url(#seta)}',
      '.notas{fill:none;stroke:#56708f;stroke-width:1.7;stroke-dasharray:3 4}',
      '.legenda-fundo{fill:#fff;stroke:#d5deea}.legenda{font-size:12.5px;fill:#2c4260}.legenda-titulo{font-size:12px;font-weight:700;letter-spacing:.9px;fill:#2c4260}',
    ],
    defs: '<filter id="sombra" x="-4%" y="-6%" width="108%" height="118%"><feDropShadow dx="0" dy="1.5" stdDeviation="1.6" flood-color="#0f1b2d" flood-opacity=".09"/></filter>',
  },
  // B · limpo: C4 plano. Pessoa, sistema e serviço externo em blocos escuros com texto branco; o resto em tons claros.
  // Todas as cores de texto têm contraste de pelo menos 4,5:1 com o fundo em que ficam.
  b: {
    nome: 'B · limpo', fundo: '#ffffff', raio: 8, raioGrupo: 10, portas: true, esquerda: true, legenda: true, etiquetas: true, marcas: 'cracha',
    arquivos: { pdf: '#b4232a', js: ['#f2c84b', '#2b2100'], py: '#235f9c', scripts: '#4c3f9e' },
    seta: '#4b5563',
    escuros: ['pessoa', 'sistema', 'externo'],
    css: [
      'text{font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;fill:#111827}',
      '.titulo{font-size:26px;font-weight:700}.coluna{font-size:12.5px;font-weight:700;letter-spacing:1px;fill:#334155}',
      '.estado{font-size:13px;font-weight:700;letter-spacing:.6px;fill:#ffffff}.estado-fundo{fill:#1e5aa8}.estado-fundo.plan{fill:#8a4b00}',
      '.rotulo{font-size:15px;font-weight:700}.rotulo.compacto{font-size:14px}.descricao{font-size:12.5px;fill:#374151}',
      '.rel{font-size:12.5px;fill:#1f2937;paint-order:stroke;stroke:#ffffff;stroke-width:6px;stroke-linejoin:round}',
      '.grupo{fill:#f8fafc;stroke:#64748b;stroke-dasharray:6 4}.destaque{fill:#eff5ff;stroke:#1e5aa8;stroke-width:1.5}.grupo.plan{stroke:#8a4b00;fill:#fffaf0}',
      '.no{fill:#e8f1fc;stroke:#2f6db5;stroke-width:1.3}.privado{fill:#fdf3d8;stroke:#92600a}.aviso{fill:#fdeee3;stroke:#b4470f}.local{fill:#e6f4ea;stroke:#1e7a3c}',
      '.pessoa{fill:#0b3f73;stroke:#0b3f73}.sistema{fill:#1e5aa8;stroke:#123f7a;stroke-width:2}.externo{fill:#4b5563;stroke:#374151}',
      '.planejado{fill:#ffffff;stroke:#8a4b00;stroke-dasharray:7 4}',
      '.escuro text{fill:#ffffff}.escuro .icone{stroke:#ffffff}',
      '.etiqueta{font-size:9.5px;font-weight:700;letter-spacing:.8px;fill:#ffffff}.etiqueta-fundo{fill:#334155}',
      '.etiqueta-fundo.pessoa,.etiqueta-fundo.sistema,.etiqueta-fundo.externo{fill:#ffffff}.escuro .etiqueta{fill:#111827}',
      '.etiqueta-fundo.privado{fill:#7a4f06}.etiqueta-fundo.aviso{fill:#9a3a0c}.etiqueta-fundo.local{fill:#1e6b36}',
      '.cracha{fill:#ffffff}',
      '.icone{fill:none;stroke:#1f3b63;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}',
      '.setas{fill:none;stroke:#4b5563;stroke-width:1.5;marker-end:url(#seta)}',
      '.notas{fill:none;stroke:#4b5563;stroke-width:1.5;stroke-dasharray:3 4}',
      '.legenda-fundo{fill:#f8fafc;stroke:#cbd5e1}.legenda{font-size:12.5px;fill:#1f2937}.legenda-titulo{font-size:12px;font-weight:700;letter-spacing:1px;fill:#334155}',
    ],
  },
  // C · minimalista: preto e cinza, com um único destaque (azul) na fronteira principal e no sistema.
  // O tipo de cada nó aparece pela forma e por uma etiqueta escrita, nunca só pela cor.
  c: {
    nome: 'C · minimalista', fundo: '#ffffff', raio: 4, raioGrupo: 6, portas: true, esquerda: true, legenda: true, etiquetas: true, marcas: 'cinza',
    arquivos: { pdf: '#262626', js: ['#262626', '#ffffff'], py: '#262626', scripts: '#262626' },
    seta: '#262626',
    css: [
      'text{font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;fill:#111111}',
      '.titulo{font-size:26px;font-weight:700;letter-spacing:.3px}.coluna{font-size:12.5px;font-weight:700;letter-spacing:1.2px;fill:#111111}',
      '.estado{font-size:13px;font-weight:700;letter-spacing:.8px;fill:#1d4ed8}.estado.plan{fill:#111111}',
      '.rotulo{font-size:15px;font-weight:700}.rotulo.compacto{font-size:14px}.descricao{font-size:12.5px;fill:#404040}',
      '.rel{font-size:12.5px;font-style:italic;fill:#262626;paint-order:stroke;stroke:#ffffff;stroke-width:6px;stroke-linejoin:round}',
      '.grupo{fill:none;stroke:#8c8c8c;stroke-width:1}.destaque{stroke:#1d4ed8;stroke-width:2.5}.grupo.plan{stroke:#404040;stroke-dasharray:8 5}',
      '.no{fill:#ffffff;stroke:#262626;stroke-width:1.3}.externo{fill:#f2f2f2;stroke:#595959}',
      '.pessoa{stroke-width:1.6}.sistema{stroke:#1d4ed8;stroke-width:3}.privado{stroke-width:1.3}',
      '.aviso{stroke-width:2.2;stroke-dasharray:1.5 3.5;stroke-linecap:round}.local{stroke-width:1.3}.planejado{stroke-dasharray:8 5}',
      '.duplo{fill:none;stroke:#262626;stroke-width:1}.hachura{fill:url(#hachura);stroke:none}',
      '.etiqueta{font-size:9.5px;font-weight:700;letter-spacing:.9px;fill:#111111}.etiqueta-fundo{fill:#ffffff;stroke:#262626;stroke-width:1}',
      '.etiqueta-fundo.sistema{stroke:#1d4ed8}',
      '.icone{fill:none;stroke:#262626;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}',
      '.setas{fill:none;stroke:#262626;stroke-width:1.4;marker-end:url(#seta)}',
      '.notas{fill:none;stroke:#262626;stroke-width:1.4;stroke-dasharray:2 4;stroke-linecap:round}',
      '.legenda-fundo{fill:#ffffff;stroke:#8c8c8c}.legenda{font-size:12.5px;fill:#111111}.legenda-titulo{font-size:12px;font-weight:700;letter-spacing:1.2px;fill:#111111}',
    ],
    defs: '<pattern id="hachura" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#ffffff"/><path d="M0 0v6" stroke="#262626" stroke-width="1.6"/></pattern>'
      + '<filter id="cinza"><feColorMatrix type="saturate" values="0"/></filter>',
  },
};

const chaveEstilo = opcoes.estilo ? opcoes.estilo.toLowerCase() : 'atual';
if (!['a', 'b', 'c'].includes(chaveEstilo) && chaveEstilo !== 'atual') throw new Error(`Estilo desconhecido: ${opcoes.estilo}. Use a, b ou c.`);
const E = ESTILOS[chaveEstilo];

const arquivo = (sigla, cor, tinta = '#fff') =>
  `<path fill="#fff" stroke="${cor}" d="M6 2h8l5 5v15H6z"/><path stroke="${cor}" d="M14 2v6h5"/>
   <rect x="2" y="11" width="20" height="8" rx="2" fill="${cor}" stroke="none"/>
   <text x="12" y="17" style="fill:${tinta}" stroke="none" font-family="Arial, sans-serif" font-size="6" font-weight="700" text-anchor="middle">${sigla}</text>`;

const cores = E.arquivos;
const icones = {
  pdf: arquivo('PDF', cores.pdf),
  js: arquivo('JS', cores.js[0], cores.js[1]),
  py: arquivo('PY', cores.py),
  scripts: arquivo('&lt;/&gt;', cores.scripts),
  user: '<circle cx="12" cy="7" r="3"/><path d="M5 21v-2a7 7 0 0 1 14 0v2z"/>',
  cog: '<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2" fill="white"/><circle cx="15" cy="12" r="2" fill="white"/><circle cx="10" cy="18" r="2" fill="white"/>',
  gear: '<path d="M10 3h4l1 3 3 1 3 3-2 3v3l-3 2-2 3h-4l-2-3-3-2v-3l-2-3 3-3 3-1z"/><circle cx="12" cy="12" r="3"/>',
  'hard-drive': '<rect x="3" y="8" width="18" height="12" rx="2"/><path d="m3 10 3-6h12l3 6M3 15h18m-13 2h1"/>',
  layers: '<path d="m3 8 9-5 9 5-9 5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
  palette: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16m6-16v16M3 10h18"/>',
  'list-tree': '<path d="M6 4v16m0-13h13m-13 5h10m-10 5h13"/><circle cx="6" cy="7" r="1.5" fill="white"/><circle cx="6" cy="12" r="1.5" fill="white"/><circle cx="6" cy="17" r="1.5" fill="white"/>',
  'calendar-days': '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4m8-4v4m-8 7h2m4 0h2m-8 3h2"/>',
  'scroll-text': '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 8h8m-8 4h8m-8 4h4"/>',
  download: '<path d="M12 3v12m-4-4 4 4 4-4M4 15v5h16v-5"/>',
  'shield-check': '<path d="M12 3 5 6v5c0 5 3 8 7 10 4-2 7-5 7-10V6zM9 12l2 2 4-4"/>',
  'book-open-check': '<path d="M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1v14m3-9 1 1 3-3"/>',
  'git-branch': '<circle cx="6" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M6 7v10m12-10c0 7-12 4-12 10"/>',
  globe: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 8h20m-16 4h5m-5 4h8"/>',
  users: '<circle cx="9" cy="7" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2zM16 4a3 3 0 0 1 0 6m1 3a5 5 0 0 1 4 5v2h-3"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4m8-4h3a3 3 0 0 1-3 4M12 13v4m-4 3h8m-6 0 1-3h2l1 3"/>',
};

const marcas = {
  // Use a composição horizontal completa da UFRJ, com a proporção do original.
  ufrj: { largura: 96, arquivo: 'ufrj.svg', nome: 'UFRJ' },
  notion: { largura: 33, arquivo: 'notion.svg', nome: 'Notion' },
};
for (const marca of Object.values(marcas)) {
  const dados = fs.readFileSync(path.join(__dirname, marca.arquivo)).toString('base64');
  marca.url = `data:image/svg+xml;base64,${dados}`;
}

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const texto = (x, y, s, classe, extra = '') => `<text x="${x}" y="${y}" class="${classe}"${extra}>${esc(s)}</text>`;
const arred = (v) => Math.round(v * 10) / 10;

const CLASSES = { externo: ' externo', pessoa: ' pessoa', sistema: ' sistema', privado: ' privado', selo: ' local', aviso: ' aviso', planejado: ' planejado' };
const NOMES_TIPO = {
  parte: 'Parte da Grade', pessoa: 'Pessoa', sistema: 'A Grade (sistema)', externo: 'Serviço externo',
  privado: 'Dados pessoais', aviso: 'Aviso', selo: 'Garantia', planejado: 'Planejado',
};
const ETIQUETAS = { pessoa: 'PESSOA', sistema: 'SISTEMA', externo: 'EXTERNO', privado: 'DADOS PESSOAIS', aviso: 'AVISO', selo: 'GARANTIA', planejado: 'PLANEJADO' };
// Largura aproximada de um texto em caixa alta de 9,5 px com espaçamento; basta para dimensionar a etiqueta.
const larguraEtiqueta = (s) => Math.round(s.length * 7.1 + 14);

// Forma de um nó: o retângulo e, no estilo C, os detalhes que substituem a cor (borda dupla, faixa hachurada).
function forma(tipo, x, y, w, h) {
  const cor = CLASSES[tipo] || '';
  const rx = chaveEstilo === 'c' && tipo === 'pessoa' ? Math.min(28, h / 2) : E.raio;
  const partes = [`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" class="no${cor}"/>`];
  if (chaveEstilo === 'c' && tipo === 'selo') partes.push(`<rect x="${x + 4}" y="${y + 4}" width="${w - 8}" height="${h - 8}" rx="${Math.max(1, E.raio - 2)}" class="duplo"/>`);
  if (chaveEstilo === 'c' && tipo === 'privado') partes.push(`<rect x="${x + 2}" y="${y + 6}" width="9" height="${h - 12}" class="hachura"/>`);
  return partes.join('');
}

function desenharNo(n, vista) {
  const centro = n.y + n.h / 2;
  const marca = marcas[n.icon];
  const tam = marca ? marca.largura : n.peq ? 25 : 32;
  const x = n.x + 16;
  const filtro = marca && E.marcas === 'cinza' ? ' filter="url(#cinza)"' : '';
  const cracha = marca && E.marcas === 'cracha' && E.escuros.includes(n.tipo)
    ? `<rect x="${x - 6}" y="${centro - 30}" width="${tam + 12}" height="60" rx="6" class="cracha"/>` : '';
  const imagem = marca
    ? `${cracha}<image href="${marca.url}" x="${x}" y="${centro - 26}" width="${tam}" height="52" aria-label="${marca.nome}"${filtro}/>`
    : `<g transform="translate(${x} ${centro - tam / 2}) scale(${tam / 24})" class="icone">${icones[n.icon]}</g>`;
  const y = centro + 5 - (n.t.length - 1) * 9;
  const rotulos = n.t.map((s, i) => texto(x + tam + 14, y + i * 19, s, i ? 'descricao' : n.peq ? 'rotulo compacto' : 'rotulo'));
  if (chaveEstilo === 'atual') {
    const cor = CLASSES[n.tipo] || '';
    return [`<g id="${n.id}">`, `<rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="12" class="no${cor}"/>`,
      imagem, ...rotulos, '</g>'].join('\n');
  }
  const escuro = E.escuros && E.escuros.includes(n.tipo) ? ' escuro' : '';
  const partes = [`<g id="${n.id}" class="tipo-${n.tipo || 'parte'}${escuro}">`, forma(n.tipo, n.x, n.y, n.w, n.h), imagem, ...rotulos];
  // A etiqueta escreve o tipo no alto do nó. Numa vista toda planejada, o estado já diz isso.
  if (E.etiquetas && n.tipo && !(vista.planejado && n.tipo === 'planejado')) {
    const s = ETIQUETAS[n.tipo];
    const lw = larguraEtiqueta(s);
    const ex = n.x + n.w - lw - 12;
    partes.push(`<rect x="${ex}" y="${n.y - 8}" width="${lw}" height="16" rx="8" class="etiqueta-fundo${CLASSES[n.tipo] || ''}"/>`,
      texto(ex + lw / 2, n.y + 3.5, s, 'etiqueta', ' text-anchor="middle"'));
  }
  partes.push('</g>');
  return partes.join('\n');
}

// Lados de uma relação: R (direita), L (esquerda), T (topo) e B (base).
function lados(a, b, rota) {
  if (rota && rota.lados) return rota.lados;
  if (b.x >= a.x + a.w) return ['R', 'L'];
  // Destino à esquerda e na mesma faixa de altura: liga pelos lados, sem dar a volta.
  if (E.esquerda && b.x + b.w <= a.x && Math.abs(a.y + a.h / 2 - (b.y + b.h / 2)) < (a.h + b.h) / 2) return ['L', 'R'];
  return b.y >= a.y + a.h ? ['B', 'T'] : ['T', 'B'];
}

// Ponto de um lado do nó, com deslocamento ao longo do lado. `chegada` recua 3 px para a ponta da seta.
function ponto(n, lado, desl, chegada) {
  const r = chegada ? 3 : 0;
  if (lado === 'R') return [n.x + n.w + r, n.y + n.h / 2 + desl];
  if (lado === 'L') return [n.x - r, n.y + n.h / 2 + desl];
  if (lado === 'B') return [n.x + n.w / 2 + desl, n.y + n.h + r];
  return [n.x + n.w / 2 + desl, n.y - r];
}

// Geometria de uma relação: curva e ponto do rótulo. `desl` afasta relações de sentido oposto entre os mesmos nós.
function geometria(a, b, desl = 0) {
  if (b.x >= a.x + a.w) {
    const x = a.x + a.w, y1 = a.y + a.h / 2 + desl, y2 = b.y + b.h / 2 + desl, meio = (x + b.x) / 2;
    return { d: `M${x} ${y1} C${meio} ${y1} ${meio} ${y2} ${b.x - 3} ${y2}`, lx: meio, ly: (y1 + y2) / 2 };
  }
  const x1 = a.x + a.w / 2 + desl, x2 = b.x + b.w / 2 + desl;
  const abaixo = b.y >= a.y + a.h;
  const y1 = abaixo ? a.y + a.h : a.y, y2 = abaixo ? b.y - 3 : b.y + b.h + 3;
  const meio = (y1 + y2) / 2;
  return { d: `M${x1} ${y1} C${x1} ${meio} ${x2} ${meio} ${x2} ${y2}`, lx: (x1 + x2) / 2, ly: meio, reta: Math.abs(x1 - x2) < 10 };
}

// Rota em ângulos retos com cantos arredondados: em L, quando um lado é vertical e o outro horizontal, ou por um
// canal (uma altura ou uma coluna livre), quando os dois lados têm a mesma direção.
function ortogonal(p1, p2, la, lb, canal) {
  const vert = (l) => l === 'T' || l === 'B';
  let pts;
  if (vert(la) && !vert(lb)) pts = [p1, [p1[0], p2[1]], p2];
  else if (!vert(la) && vert(lb)) pts = [p1, [p2[0], p1[1]], p2];
  else if (vert(la)) pts = [p1, [p1[0], canal], [p2[0], canal], p2];
  else pts = [p1, [canal, p1[1]], [canal, p2[1]], p2];
  const partes = [`M${arred(p1[0])} ${arred(p1[1])}`];
  for (let k = 1; k < pts.length - 1; k++) {
    const [ax, ay] = pts[k - 1], [cx, cy] = pts[k], [bx, by] = pts[k + 1];
    const r = Math.min(12, Math.hypot(cx - ax, cy - ay) / 2, Math.hypot(bx - cx, by - cy) / 2);
    const u = (x0, y0, x1, y1) => { const l = Math.hypot(x1 - x0, y1 - y0) || 1; return [(x1 - x0) / l, (y1 - y0) / l]; };
    const [ux, uy] = u(ax, ay, cx, cy), [vx, vy] = u(cx, cy, bx, by);
    partes.push(`L${arred(cx - ux * r)} ${arred(cy - uy * r)}`, `Q${arred(cx)} ${arred(cy)} ${arred(cx + vx * r)} ${arred(cy + vy * r)}`);
  }
  partes.push(`L${arred(p2[0])} ${arred(p2[1])}`);
  // O rótulo fica no meio do trecho mais longo.
  let maior = 0, lx = 0, ly = 0, reta = false;
  for (let k = 1; k < pts.length; k++) {
    const [ax, ay] = pts[k - 1], [bx, by] = pts[k];
    const l = Math.hypot(bx - ax, by - ay);
    if (l > maior) { maior = l; lx = (ax + bx) / 2; ly = (ay + by) / 2; reta = ax === bx; }
  }
  return { d: partes.join(' '), lx, ly, reta };
}

// Nos estilos novos, as pontas que chegam ao mesmo lado de um nó se espalham, na ordem da outra ponta,
// para que as setas não se sobreponham.
function geometriasComPortas(d, nos) {
  const usos = new Map();
  const pontas = d.rels.map(([a, b, , , rota], i) => {
    const [la, lb] = lados(nos.get(a), nos.get(b), rota);
    const reg = (id, lado, outro, extremo, tronco) => {
      const k = `${id}:${lado}`;
      if (!usos.has(k)) usos.set(k, []);
      usos.get(k).push({ i, outro, extremo, tronco });
    };
    // Um tronco sai de um único ponto e se divide depois: as relações dele ocupam uma só ponta.
    reg(a, la, nos.get(b), 0, rota && rota.tronco);
    reg(b, lb, nos.get(a), 1, false);
    return { la, lb, desl: [0, 0] };
  });
  for (const [k, lista] of usos) {
    const [id, lado] = k.split(':');
    const n = nos.get(id);
    const vertical = lado === 'R' || lado === 'L';
    const extensao = vertical ? n.h : n.w;
    const coord = (o) => (vertical ? o.y + o.h / 2 : o.x + o.w / 2);
    const vagas = [];
    for (const p of lista) {
      const tronco = p.tronco && vagas.find((v) => v.tronco);
      if (tronco) { tronco.membros.push(p); tronco.coord = Math.min(tronco.coord, coord(p.outro)); } else vagas.push({ tronco: p.tronco, membros: [p], coord: coord(p.outro), i: p.i });
    }
    if (vagas.length < 2) continue;
    vagas.sort((p, q) => p.coord - q.coord || p.i - q.i);
    const passo = Math.min(26, (extensao * 0.7) / (vagas.length - 1));
    vagas.forEach((v, j) => {
      for (const p of v.membros) pontas[p.i].desl[p.extremo] = (j - (vagas.length - 1) / 2) * passo;
    });
  }
  return pontas.map(({ la, lb, desl }, i) => {
    const [a, b, , , rota] = d.rels[i];
    const [x1, y1] = ponto(nos.get(a), la, desl[0], false);
    const [x2, y2] = ponto(nos.get(b), lb, desl[1], true);
    if (rota) return ortogonal([x1, y1], [x2, y2], la, lb, rota.canal);
    const horizontal = la === 'R' || la === 'L';
    const d1 = horizontal
      ? `M${arred(x1)} ${arred(y1)} C${arred((x1 + x2) / 2)} ${arred(y1)} ${arred((x1 + x2) / 2)} ${arred(y2)} ${arred(x2)} ${arred(y2)}`
      : `M${arred(x1)} ${arred(y1)} C${arred(x1)} ${arred((y1 + y2) / 2)} ${arred(x2)} ${arred((y1 + y2) / 2)} ${arred(x2)} ${arred(y2)}`;
    return { d: d1, lx: (x1 + x2) / 2, ly: (y1 + y2) / 2, reta: !horizontal && Math.abs(x1 - x2) < 10 };
  });
}

// Legenda: os tipos de nó presentes na vista, as fronteiras e os dois tipos de ligação. Os itens quebram em linhas
// quando não cabem na largura; a altura da legenda depende só da vista, e não do estilo.
function legenda(d) {
  const y0 = d.h + 8;
  const tipos = ['parte', 'pessoa', 'sistema', 'externo', 'privado', 'aviso', 'selo', 'planejado']
    .filter((t) => d.nos.some((n) => (n.tipo || 'parte') === t));
  const itens = tipos.map((t) => ({ rotulo: NOMES_TIPO[t], amostra: (x, y) => forma(t === 'parte' ? undefined : t, x, y, 44, 24) }));
  if (d.grupos.some((g) => g.destaque)) {
    itens.push({ rotulo: 'Fronteira em destaque', amostra: (x, y) => `<rect x="${x}" y="${y}" width="44" height="24" rx="${Math.min(E.raioGrupo, 8)}" class="grupo destaque"/>` });
  }
  itens.push({ rotulo: 'relação ou fluxo', amostra: (x, y) => `<path d="M${x} ${y + 12}h41" class="setas"/>` });
  if (d.rels.some((r) => r[3] === 'nota')) itens.push({ rotulo: 'nota ligada ao elemento', amostra: (x, y) => `<path d="M${x} ${y + 12}h44" class="notas"/>` });
  const partes = [];
  let x = 150, linha = 0;
  for (const it of itens) {
    const largura = 44 + 10 + Math.round(it.rotulo.length * 7.4);
    if (x + largura > d.w - 36) { x = 150; linha += 1; }
    const y = y0 + 16 + linha * 34;
    partes.push(it.amostra(x, y), texto(x + 54, y + 17, it.rotulo, 'legenda'));
    x += largura + 28;
  }
  const altura = 32 + (linha + 1) * 34 - 10;
  return {
    altura: altura + 16,
    linhas: [
      '<g class="legenda-bloco">',
      `<rect x="20" y="${y0}" width="${d.w - 40}" height="${altura}" rx="${Math.min(E.raioGrupo, 8)}" class="legenda-fundo"/>`,
      texto(40, y0 + 33, 'LEGENDA', 'legenda-titulo'),
      ...partes,
      '</g>',
    ],
  };
}

function desenhar(d) {
  const nos = new Map(d.nos.map((n) => [n.id, n]));
  const deslocamento = (i) => {
    const [a, b] = d.rels[i];
    const j = d.rels.findIndex(([c, e]) => c === b && e === a);
    return j < 0 ? 0 : i < j ? -14 : 14;
  };
  const geos = E.portas ? geometriasComPortas(d, nos) : d.rels.map(([a, b], i) => geometria(nos.get(a), nos.get(b), deslocamento(i)));
  const grupos = d.grupos.flatMap((g) => [
    `<rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" rx="${E.raioGrupo}" class="grupo${g.destaque ? ' destaque' : ''}${g.plan ? ' plan' : ''}"/>`,
    texto(g.x + 22, g.y - 13, g.rot, 'coluna'),
  ]);
  // Numa ligação vertical quase reta, o rótulo fica ao lado da linha, e não em cima dela.
  const aoLado = (r, g) => g.reta && (r[3] === 'nota' || chaveEstilo !== 'atual');
  const rotulos = d.rels.map((r, i) => (!r[2] ? null : aoLado(r, geos[i])
    ? texto(Math.round(geos[i].lx) + 8, Math.round(geos[i].ly) + 4, r[2], 'rel')
    : texto(Math.round(geos[i].lx), Math.round(geos[i].ly) - 6, r[2], 'rel', ' text-anchor="middle"'))).filter(Boolean);
  const setas = geos.filter((_, i) => d.rels[i][3] !== 'nota').map((g) => `<path d="${g.d}"/>`);
  const notas = geos.filter((_, i) => d.rels[i][3] === 'nota').map((g) => `<path d="${g.d}"/>`);
  const atual = chaveEstilo === 'atual';
  const leg = E.legenda ? legenda(d) : null;
  const altura = d.h + (leg ? leg.altura : 0);
  const css = [...E.css, ...(atual && notas.length ? [E.cssNotas] : [])];
  const estado = atual || chaveEstilo !== 'b'
    ? [texto(d.w - 22, 47, d.estado, `estado${d.planejado ? ' plan' : ''}`, ' text-anchor="end"')]
    : (() => {
      const lw = Math.round(d.estado.length * 8.6 + 24);
      return [`<rect x="${d.w - 22 - lw}" y="26" width="${lw}" height="30" rx="15" class="estado-fundo${d.planejado ? ' plan' : ''}"/>`,
        texto(d.w - 22 - lw / 2, 46, d.estado, 'estado', ' text-anchor="middle"')];
    })();
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    atual
      ? '<!-- Gerado por docs/diagramas/gerar.js. Atribuição das marcas em docs/ARQUITETURA.md. -->'
      : `<!-- Gerado por docs/diagramas/gerar.js, estilo ${E.nome}. Atribuição das marcas em docs/ARQUITETURA.md. -->`,
    `<svg xmlns="http://www.w3.org/2000/svg" width="${d.w}" height="${altura}" viewBox="0 0 ${d.w} ${altura}" role="img" aria-labelledby="titulo" aria-describedby="descricao">`,
    `<title id="titulo">${esc(d.titulo)} (${esc(d.estado)})</title>`,
    `<desc id="descricao">${esc(d.descricao)}</desc>`,
    '<style>',
    ...css,
    '</style>',
    `<defs><marker id="seta" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0 0 7 3.5 0 7z" fill="${E.seta}"/></marker>${E.defs || ''}</defs>`,
    `<rect width="${d.w}" height="${altura}" fill="${E.fundo}"/>`,
    texto(22, 47, d.titulo, 'titulo'),
    ...estado,
    ...grupos,
    '<g class="setas">',
    ...setas,
    '</g>',
    ...(notas.length ? ['<g class="notas">', ...notas, '</g>'] : []),
    ...d.nos.map((n) => desenharNo(n, d)),
    ...(rotulos.length ? ['<g class="rotulos">', ...rotulos, '</g>'] : []),
    ...(leg ? leg.linhas : []),
    '</svg>',
    '',
  ].join('\n');
}

// Mermaid a partir das mesmas relações: um nó pertence ao grupo cujo retângulo contém o seu centro.
const mermaidTexto = (t) => t.map((s) => s.replace(/"/g, "'")).join('<br/>');
function mermaid(d) {
  const dentro = (g, n) => n.x + n.w / 2 >= g.x && n.x + n.w / 2 <= g.x + g.w && n.y + n.h / 2 >= g.y && n.y + n.h / 2 <= g.y + g.h;
  const grupoDe = new Map();
  d.grupos.forEach((g, i) => d.nos.forEach((n) => { if (!grupoDe.has(n.id) && dentro(g, n)) grupoDe.set(n.id, i); }));
  const no = (n, recuo) => `${recuo}${n.id}["${mermaidTexto(n.t)}"]`;
  const linhas = [`flowchart ${d.direcao}`];
  d.grupos.forEach((g, i) => {
    const membros = d.nos.filter((n) => grupoDe.get(n.id) === i);
    if (!membros.length) return;
    linhas.push(`  subgraph G${i}["${g.rot.replace(/"/g, "'")}"]`, ...membros.map((n) => no(n, '    ')), '  end');
  });
  d.nos.filter((n) => !grupoDe.has(n.id)).forEach((n) => linhas.push(no(n, '  ')));
  d.rels.forEach(([a, b, r, tipo]) => {
    const liga = tipo === 'nota' ? '-.-' : '-->';
    linhas.push(r ? `  ${a} ${liga}|"${r}"| ${b}` : `  ${a} ${liga} ${b}`);
  });
  return linhas.join('\n');
}

// Nos estilos novos, aplica as posições ajustadas de cada vista.
if (chaveEstilo !== 'atual') {
  for (const v of vistas) for (const n of v.nos) Object.assign(n, (v.novo || {})[n.id]);
}

const pasta = opcoes.saida ? path.resolve(opcoes.saida) : __dirname;
fs.mkdirSync(pasta, { recursive: true });
for (const v of vistas) {
  const nos = new Set(v.nos.map((n) => n.id));
  for (const [a, b] of v.rels) if (!nos.has(a) || !nos.has(b)) throw new Error(`${v.id}: relação ${a} → ${b} sem nó`);
  const soltos = v.nos.filter((n) => !v.rels.some(([a, b]) => a === n.id || b === n.id));
  if (soltos.length) throw new Error(`${v.id}: nó sem relação: ${soltos.map((n) => n.id).join(', ')}`);
  fs.writeFileSync(path.join(pasta, v.arquivo), desenhar(v));
}

// Atualiza os blocos Mermaid de ARQUITETURA.md (só entre os marcadores). Com --saida, o documento não muda.
const doc = path.join(__dirname, '..', 'ARQUITETURA.md');
if (!opcoes.saida && fs.existsSync(doc)) {
  let md = fs.readFileSync(doc, 'utf8');
  for (const v of vistas) {
    const re = new RegExp(`(<!-- mermaid:${v.id} -->)[\\s\\S]*?(<!-- /mermaid:${v.id} -->)`);
    if (re.test(md)) md = md.replace(re, (_, ini, fim) => `${ini}\n\`\`\`mermaid\n${mermaid(v)}\n\`\`\`\n${fim}`);
  }
  fs.writeFileSync(doc, md);
}
