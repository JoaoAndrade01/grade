# Arquitetura da Grade ECI

**Pergunta que este documento responde:** como a Grade é feita: de onde vêm os dados, como são transformados e o que
o app entrega, e como o código muda com segurança.

> Resumo: o app é um site **estático** (HTML, CSS e JavaScript, sem servidor próprio nem build). Os dados do curso
> ficam em arquivos `js/*.js` versionados. Os dados pessoais de cada aluno ficam **só no navegador** dele, ou num
> `perfil/perfil.js` local que não vai para o Git ([PRIVACIDADE.md](PRIVACIDADE.md)).

As vistas abaixo seguem o **modelo C4** em três níveis: **contexto**, **contêineres** e **componentes**. Cada vista tem
título, fronteira, relações com sentido e um estado explícito: **v2.1.0** (o que existe) ou **planejado** (o que
ainda não existe). Testes, paridade e publicação aparecem no **fluxo de manutenção**, não dentro do app. Cada
diagrama é gerado por [`diagramas/gerar.js`](diagramas/gerar.js) a partir das mesmas relações: o SVG e o texto
Mermaid de cada vista descrevem o mesmo desenho.

---

## 1. Modelo C4 · estado v2.1.0

### Nível 1 · Contexto

O aluno usa a Grade no próprio navegador. O SIGA fornece o currículo e os PDFs do aluno. O GitHub hospeda o site e recebe
relatos em Issues públicas. Quem mantém confere o SIGA e o Notion e publica versões revisadas.

![C4 nível 1: contexto da Grade ECI com o aluno, o SIGA, o Notion, o GitHub e quem mantém](diagramas/c4-contexto.svg)

<!-- mermaid:contexto -->
```mermaid
flowchart TB
  subgraph G0["NO NAVEGADOR DO ALUNO (os dados ficam aqui)"]
    grade["Grade ECI (v2.1.0)<br/>Site estático: sem servidor próprio.<br/>PDFs e perfil só neste navegador"]
  end
  siga["SIGA<br/>Currículo, Histórico e BOA"]
  notion["Notion · Grades de ECI<br/>Horários e guia dos alunos"]
  aluno["Aluno de ECI<br/>planeja o curso"]
  mant["Quem mantém<br/>confere as fontes"]
  gh["GitHub<br/>Pages, repositório e Issues públicas"]
  aluno -->|"baixa Histórico e BOA (PDF)"| siga
  aluno -->|"importa, planeja e consulta"| grade
  aluno -->|"relata erros em Issues"| gh
  gh -->|"serve os arquivos estáticos"| grade
  mant -->|"confere horários e guia"| notion
  mant -->|"confere o currículo"| siga
  mant -->|"publica versões revisadas"| gh
```
<!-- /mermaid:contexto -->

### Nível 2 · Contêineres

Um contêiner é um limite de execução ou de armazenamento. A aplicação JavaScript roda no navegador e guarda o perfil
no armazenamento local. O GitHub Pages entrega os arquivos estáticos (inclusive os dados de referência). O arquivo
exportado fica no computador, sob controle da pessoa, e o importador de terminal é opcional.

![C4 nível 2: contêineres da Grade ECI no navegador e no computador do aluno](diagramas/c4-conteineres.svg)

<!-- mermaid:conteineres -->
```mermaid
flowchart LR
  subgraph G0["NO NAVEGADOR DO ALUNO"]
    app["Aplicação Grade<br/>HTML, CSS e JavaScript.<br/>Importa PDFs com pdf.js"]
    storage["Armazenamento local<br/>localStorage, por origem"]
  end
  subgraph G1["NO COMPUTADOR DO ALUNO (fora do navegador)"]
    arq["Arquivo exportado<br/>perfil.js ou .json, sob seu controle"]
    cli["Importador de terminal<br/>Python (pypdf) ou Node. Opcional<br/>Mesmas regras do navegador"]
  end
  aluno["Aluno de ECI"]
  pages["GitHub Pages<br/>Serve o app e os dados<br/>de referência (js/*.js)"]
  aluno -->|"usa"| app
  pages -->|"entrega os arquivos"| app
  app -->|"grava e lê o perfil"| storage
  app -->|"exporta"| arq
  arq -->|"carrega"| app
  aluno -->|"opcional: PDFs no terminal"| cli
  cli -->|"gera"| arq
```
<!-- /mermaid:conteineres -->

### Nível 3 · Componentes da aplicação

> **Estado: refatoração v3** (branch `refatoracao/v3`, entra na próxima versão). A v2.1.1 publicada ainda tem a
> interface inteira em `js/app.js` e `static/app.css`.

![C4 nível 3: componentes da aplicação Grade](diagramas/c4-componentes.svg)

<!-- mermaid:componentes -->
```mermaid
flowchart LR
  subgraph G0["APLICAÇÃO GRADE (JavaScript no navegador, window.Grade)"]
    nucleo["Núcleo e rotas<br/>js/nucleo: casca, rotas #/,<br/>estado, modelo, registro<br/>js/iniciar.js"]
    tema["Tema e aparência<br/>js/tema.js"]
    vistas["Vistas (uma por aba)<br/>js/vistas: Grade, Linha do tempo,<br/>Optativas, Cronograma, Pedidos"]
    recursos["Recursos<br/>js/recursos: Detalhes, Importar,<br/>Perfil, Marcações, Configurações"]
    eci["A ECI por trás da Grade<br/>js/eci.js e demo-pdf.js<br/>Só dados fictícios"]
    importacao["Importação do SIGA<br/>js/siga.js e pdf.js:<br/>leitura e prévia"]
    regras["Regras puras (UMD)<br/>progresso, conquistas, js/regras<br/>testadas no Node"]
    persist["Persistência local<br/>localStorage, exportar e<br/>carregar perfil"]
    dados["Dados de referência<br/>database, optativas,<br/>horários e guia"]
  end
  aluno["Aluno de ECI"]
  aluno -->|"usa"| nucleo
  nucleo -->|"aplica"| tema
  nucleo -->|"desenha a aba da rota"| vistas
  nucleo -->|"liga os cliques"| recursos
  nucleo -->|"abre as experiências"| eci
  recursos -->|"aciona"| importacao
  vistas -->|"pede os cálculos"| regras
  recursos -->|"perfil e preferências"| persist
  importacao -->|"grava o perfil confirmado"| persist
  regras -->|"consulta"| dados
```
<!-- /mermaid:componentes -->

| Componente | Arquivos | O que faz | Regras e casos |
| --- | --- | --- | --- |
| Núcleo e rotas | `js/nucleo/util.js`, `constantes.js`, `estado.js` (`Grade.estado`, `localStorage`), `modelo.js` (`montaModelo`, `statusDe`, `totais`, `avisos`), `registro.js` (vistas e ações), `pecas.js` (cartão), `casca.js` (topo, barra e legenda), `rotas.js` (`#/…`), `js/iniciar.js` (último script; expõe `window.GradeInterativa`), `js/app.js` (só a cola da aba "A ECI por trás da Grade") | Estado, modelo, desenho da casca, despacho de cliques na ordem registrada e endereço por hash | [RF-23](REQUISITOS.md#rf-23--rotas-por-hash-h1-h4), [PC-21](DECISOES.md#pc-21--rotas-por-hash) |
| Vistas | `js/vistas/grade.js`, `linha-do-tempo.js`, `optativas.js`, `cronograma.js`, `pedidos.js`, `conquistas.js` | Uma por aba: `Grade.vistas.registra(id, { rota, render, acoes })` | [DESIGN.md](DESIGN.md), [REQUISITOS.md](REQUISITOS.md) |
| Recursos | `js/recursos/detalhes.js`, `importar.js`, `perfil-edicao.js`, `marcacoes.js`, `configuracoes.js`, `privacidade.js`, `paleta.js`, `destaque.js`, `foco.js`, `periodos.js`, `atalhos.js`, `referencias.js`, `dialogos.js`, `progresso-legenda.js` | Painel de Detalhes, prévia do importador, perfil, marcações, Configurações, paleta, Trilha, Foco e diálogos | [RF-08](REQUISITOS.md#rf-08--aviso-de-que-a-grade-não-é-oficial-versão-e-relato-d-06), [RF-14](REQUISITOS.md#rf-14--marcação-manual-aparência-tags-e-referências-h1-h3-h10) |
| Estilos | `static/css/*.css` (um `<link>` por arquivo, na ordem da cascata original) | Aparência de cada parte | [DESIGN.md](DESIGN.md) |
| Tema e aparência | `js/tema.js` (no `<head>`, antes da primeira pintura) | Tema claro ou escuro e a Aparência (Ícone + texto, Só ícones, Minimalista), com a migração da preferência antiga | [DESIGN.md](DESIGN.md) |
| Importação do SIGA | `js/siga.js`, `js/vendor/` (pdf.js), `ferramentas/gerar_perfil.py` | Lê Histórico e BOA, monta o perfil, prévia | [IMPORTADOR.md](IMPORTADOR.md), [RF-06](REQUISITOS.md#rf-06--importação-do-siga-ra-05-ra-06-ra-17-ra-19-ra-21) |
| Regras puras (UMD) | `js/progresso.js` (`montaRegistros`, `classificaDeclaradas`, `registroCumpre`, `statusDosRegistros`), `js/conquistas.js` (`fase`, `avaliaSelos`, `previsaoFormatura`), `js/regras/equivalencias.js` (pedidos, PC-20), `planejamento.js` (períodos), `optativas.js` (filtros e guia), `horarios-choques.js` (choques) | Registros por código e por fonte, status, créditos, requisitos, pedidos, filtros, choques, fase e conquistas | [REGRAS-ACADEMICAS.md](REGRAS-ACADEMICAS.md), [REQUISITOS.md](REQUISITOS.md) |
| Persistência local | `js/nucleo/estado.js` (`localStorage`, prefixo `gradeECI.v2.`), `js/recursos/perfil-edicao.js` (exportar e carregar) | Guarda e recupera o perfil e as preferências | [PERFIL.md](PERFIL.md), [PRIVACIDADE.md](PRIVACIDADE.md) |
| Dados de referência | `js/database.js`, `js/optativas.js`, `js/horarios.js`, `js/guia.js` | Currículo, catálogo, turmas e guia | [Dicionário das fontes](#dicionário-das-fontes), [RF-17](REQUISITOS.md#rf-17--validação-dos-dados-de-referência-h14) |
| A ECI por trás da Grade | `js/eci.js`, `js/demo-pdf.js` | Experiências com PDFs fictícios; **não** leem nem gravam o perfil | [RF-13](REQUISITOS.md#rf-13--a-eci-por-trás-da-grade-h12) |

Ordem de carga no `index.html` (sem build e sem `type="module"`, para abrir por `file://`): `js/tema.js` aplica tema e
aparência antes da primeira pintura. Depois, com `defer` e nesta ordem: o núcleo (`js/nucleo/*`, que só define funções),
ícones e dados do curso, `js/eci.js`, as regras puras (`js/progresso.js`, `js/regras/*`, `js/conquistas.js`), os recursos,
as vistas, `js/app.js` e, por último, `js/iniciar.js`, que monta o modelo, liga os eventos e desenha. Os blocos se ligam pelo espaço de nomes `window.Grade`: no topo de cada arquivo só se
desestruturam nomes do núcleo; nomes de outros blocos são chamados como `G.nome(...)` na hora da chamada.

**Fronteira do cálculo.** As regras puras não leem DOM, armazenamento, `Grade.estado` nem `G`: recebem dados explícitos
(currículo, catálogo, períodos, edições, pedidos, aprovações registradas por você) e devolvem resultados. Funcionam no
navegador (`window.PROGRESSO`, `window.CONQUISTAS`, `window.Grade.regras.*`) e no Node, onde `testes/progresso.js` e
`testes/regras-*.js` testam as regras sem navegador. A prévia do importador usa a mesma montagem dos registros que o
modelo. O núcleo junta esse resultado com as preferências da tela (marcações, tags, filtros) e as vistas desenham. Na
abertura direta por `file://`, o app procura o
perfil local opcional antes de montar a grade. `js/siga.js` e o pdf.js são carregados ao ler PDFs. `js/demo-pdf.js` só é
carregado ao abrir uma experiência que usa os PDFs fictícios.

O site abre no **modo Clássico**, só para pintar: a grade inteira numa tela e a paleta. No topo do Clássico ficam só o
seletor "Clássico | Planejador" e o botão de tema, sempre visíveis ([PC-15](DECISOES.md#pc-15--clássico-só-para-pintar)).
O **Planejador** tem as abas, Configurações, Importar, Criar perfil, Foco e Registrar marcações. Os dois modos usam os
mesmos dados. Em **Configurações** dá para trocar o modo, ocultar o seletor no Planejador, escolher a Aparência e o tom
das mensagens do Foco e fixar atalhos. No Planejador, o 🎯 **Foco** esconde o que já foi concluído e mostra a aba
**Conquistas**, com a fase do curso, a previsão de formatura e as conquistas
([PC-19](DECISOES.md#pc-19--aba-conquistas-no-foco)).

### Camadas da interface

```mermaid
flowchart TB
  subgraph CAM1["Camada 1 · Clássico (padrão): só para pintar"]
    TOPO["Topo: seletor Clássico | Planejador e tema, sempre visíveis"]
    GRADE["Grade inteira numa tela, com cor e nome"]
    FERR["Paleta flutuante: tags, Limpar, Editar tags e cadeado"]
  end
  subgraph CAM2["Camada 2 · Planejador: visão rápida"]
    BARRA["Barra na Grade e na Linha do tempo: concluída · prevista · cursando · planejada · não planejada"]
  end
  subgraph CAM3["Camada 3 · Planejador: detalhes"]
    TL["Linha do tempo: períodos reais, progresso por grupo, legenda"]
    OP["Optativas: catálogo, ativas/inativas, liberadas, horário"]
    CR["Cronograma: grade semanal, choques, sugestões, 'para formar'"]
    EQ["Equivalências e Extensão/ACE: pedidos, contas, livre escolha"]
    DET["Painel lateral: guia, histórico, requisitos, tags, Privacidade, Referências"]
    ECI["A ECI por trás da Grade: experiências em tela cheia (js/eci.js)"]
    FOCO["Foco: o que falta e a aba Conquistas (fase, previsão e conquistas)"]
  end
  CFG["Configurações (no Planejador): Aparência, tom, tema, modo, atalhos, Perfil e dados, Conquistas"]
  CFG -.-> CAM2 & CAM3
  CAM1 --> CAM2 --> CAM3
```

---

## 2. Fluxo de dados · estado v2.1.0

![Fluxo de dados da Grade ECI](diagramas/arquitetura-atual.svg)

<!-- mermaid:atual -->
```mermaid
flowchart LR
  subgraph G0["ORIGENS DOS DADOS"]
    siga["SIGA<br/>Currículo público"]
    notion["Notion<br/>Horários e guia de ECI"]
    pdf["PDFs do aluno<br/>Histórico e BOA"]
    aluno["Você<br/>planos, pedidos,<br/>tags"]
  end
  subgraph G1["PROCESSAMENTO"]
    extr["Extração<br/>1× por semestre<br/>(à mão, com validador)"]
    imp["Importador<br/>siga.js e gerar_perfil.py<br/>Mesmas regras"]
    csp["Importação no dispositivo<br/>Cabeçalhos pessoais descartados"]
  end
  subgraph G2["ARQUIVOS"]
    db["database.js<br/>Currículo"]
    opt["optativas.js<br/>Eletivas"]
    hor["horarios.js<br/>Turmas"]
    guia["guia.js<br/>Dificuldade"]
    perfil["Seu perfil<br/>localStorage<br/>ou perfil.js"]
    demo["demo-pdf.js<br/>PDFs fictícios e paridade"]
  end
  subgraph G3["GRADE INTERATIVA (no seu navegador)"]
    modelo["Modelo<br/>status · créditos<br/>requisitos · fase"]
    faixa["Aviso e notas de estimativa<br/>A Grade orienta, não confirma"]
    cfg["Configurações<br/>Perfil e dados, tema e atalhos"]
    exp["Exportar<br/>perfil.js"]
    eci["A ECI por trás da Grade<br/>Dados fictícios"]
    g1["Grade<br/>Tags e Trilha"]
    g2["Linha do tempo"]
    g3["Cronograma"]
    g5["Optativas"]
    g4["Equivalências<br/>Extensão/ACE"]
    g6["Conquistas<br/>no Foco"]
  end
  siga --> extr
  notion --> extr
  pdf --> imp
  aluno --> perfil
  imp -.- csp
  extr --> db
  extr --> opt
  extr --> hor
  extr --> guia
  imp --> perfil
  db --> modelo
  opt --> modelo
  hor --> modelo
  guia --> modelo
  perfil --> modelo
  perfil --> cfg
  perfil --> exp
  demo --> eci
  modelo --> g1
  modelo --> g2
  modelo --> g3
  modelo --> g5
  modelo --> g4
  modelo --> g6
  modelo -.-|"estimativas"| faixa
```
<!-- /mermaid:atual -->

### Dicionário das fontes

| Arquivo | Conteúdo | Fonte | Como é atualizado | Público? |
| --- | --- | --- | --- | --- |
| `js/database.js` | Grade fixa por período, créditos, C.H., requisitos (índices) e a data de conferência (`consultado`) | SIGA · repositório de currículos (ECI 2012/1) | À mão, conferindo a página do currículo ([MANUTENCAO.md](MANUTENCAO.md)) | Sim |
| `js/optativas.js` | Catálogo de eletivas: condicionadas (2), Humanas (4), ACE (5), requisitos por código | SIGA · repositório de currículos | Gerado por script a partir do HTML salvo da página | Sim |
| `js/horarios.js` | Turmas de referência por paridade do semestre (`impar`/`par`) | Notion "Grades de ECI (Editável)" | Cópia manual, conferida pelo validador (RF-17) | Sim |
| `js/guia.js` | Dificuldade, presença e comentários | Notion "Grades de ECI (Editável)" | Cópia manual, conferida pelo validador | Sim |
| `js/siga.js` | Regras de leitura do Histórico e do BOA | — (código) | Ao mudar o layout dos PDFs do SIGA | Sim |
| `perfil/perfil.js` | Perfil pessoal (formato em [PERFIL.md](PERFIL.md)) | PDFs do SIGA + edições do aluno | "Importar do SIGA" ou `gerar_perfil.py`; edições pelo app + exportar | **Não** (`.gitignore`) |
| `js/demo-pdf.js` | PDFs **fictícios** e saída Python pré-computada para "A ECI por trás da Grade" | `ferramentas/gerar_demo_pdf.py` | Ao mudar as regras do importador | Sim (sem dado real) |
| `localStorage` | Perfil importado, tags, marcações, edições e preferências (lista em [PRIVACIDADE.md](PRIVACIDADE.md)) | Navegador | Automático | **Não** (fica no computador) |

### Contrato dos arquivos de referência

- `js/horarios.js` → `window.horarios[curso] = { fonte, consultado, impar: {CÓDIGO: ["ter 10-12", …]}, par: {…}, semCodigo: {impar: […], par: […]} }`
- `js/guia.js` → `window.guia[curso] = { fonte, consultado, niveis, observacoes, disciplinas: {CÓDIGO: {nivel, presenca, descricao, avaliacao, dicas}} }`
- Uma disciplina é **ativa** quando aparece em `impar` ou `par` de `js/horarios.js`. Os códigos e o formato são
  validados pelo kit ([RF-17](REQUISITOS.md#rf-17--validação-dos-dados-de-referência-h14)).

As marcas dos diagramas identificam as fontes dos dados e são incorporadas aos SVGs para consulta offline. A Grade é um
projeto da comunidade de ECI. Para publicação, consulte as orientações de uso das marcas de seus titulares.
[Identidade visual da UFRJ](https://ufrj.br/comunicacao/identidade-visual/) ·
[Diretrizes de marca do Notion](https://notion.notion.site/Notion-Trademark-Usage-Guidelines-9826313c686a4f6e9d8a48347162714b).
Arquivos de origem das marcas: [UFRJ no Wikimedia Commons](https://commons.wikimedia.org/wiki/File:UFRJ_logo.svg) ·
[Notion no Simple Icons](https://github.com/simple-icons/simple-icons/blob/develop/icons/notion.svg).

Para atualizar os diagramas, edite `docs/diagramas/gerar.js` e rode `node docs/diagramas/gerar.js`: ele regenera os SVGs
e os blocos Mermaid deste documento (só entre os marcadores `<!-- mermaid:… -->`).

---

## 3. Fluxo de manutenção · estado v2.1.0 (manual)

Como uma mudança chega ao site. Testes, paridade, validador e publicação ficam aqui, fora do app. O procedimento está em
[PUBLICAR.md](PUBLICAR.md), a lista de verificação em [PLANO-DE-TESTE.md](PLANO-DE-TESTE.md) e a rotina semestral em
[MANUTENCAO.md](MANUTENCAO.md).

![Fluxo de manutenção: candidato, verificação, revisão e publicação](diagramas/fluxo-manutencao.svg)

<!-- mermaid:manutencao -->
```mermaid
flowchart LR
  subgraph G0["CONTRIBUIÇÃO"]
    colab["Alunos e quem mantém<br/>Issue, branch e<br/>Pull Request"]
    issues["Issues públicas<br/>relatos com dados<br/>fictícios"]
  end
  subgraph G1["VERIFICAÇÃO DO CANDIDATO (por hash)"]
    cand["Commit candidato<br/>hash completo"]
    kit["Kit de interface<br/>seis pares motor × abertura"]
    par["Paridade JS × Python<br/>e oráculos escritos à mão"]
    val["Validador dos dados (RF-17)"]
    acc["axe, contraste, teclado, CSP"]
  end
  subgraph G2["REVISÃO E PUBLICAÇÃO"]
    rev["Revisão<br/>por outra pessoa<br/>e aprovação do hash"]
    pages["GitHub Pages<br/>o mesmo hash"]
    rel["Tag da versão<br/>e release com notas"]
  end
  colab -->|"envia a mudança"| cand
  cand --> kit
  cand --> par
  cand --> val
  cand --> acc
  kit --> rev
  par --> rev
  val --> rev
  acc --> rev
  rev -->|"publica"| pages
  pages -->|"registra"| rel
  issues -->|"relatos"| colab
```
<!-- /mermaid:manutencao -->

---

## 4. Automação com o Notion · **planejada**

> **Não faz parte da v2.1.0.** Hoje os dados do Notion são copiados à mão e conferidos pelo validador
> ([MANUTENCAO.md](MANUTENCAO.md)). Este plano depende de acordo com os autores da página.

**Objetivo:** quem mantém o guia do Notion o atualiza **só lá**, e a Grade propõe a atualização para revisão. Os dados
pessoais continuam fora de qualquer servidor.

![Planejado: automação com o Notion, CSV primeiro e Pull Request revisado](diagramas/plano-notion.svg)

<!-- mermaid:automacao -->
```mermaid
flowchart LR
  subgraph G0["FONTES"]
    notion["Notion<br/>Turmas e Disciplinas<br/>só linhas aprovadas"]
    siga["SIGA<br/>Currículo público"]
  end
  subgraph G1["LEITORES"]
    csv["1º passo: CSV<br/>exportado do Notion (piloto)"]
    api["Depois: API de leitura<br/>conexão nos autores,<br/>versão fixada"]
    cur["Atualizador do currículo<br/>RF-16"]
  end
  subgraph G2["GITHUB ACTIONS (semanal e manual)"]
    conv["Conversor<br/>gera horarios.js e guia.js<br/>saída determinística"]
    val["Validação<br/>RF-17, diff e queda em massa.<br/>Falha fechada: preserva<br/>o último conjunto bom"]
  end
  subgraph G3["REVISÃO E PUBLICAÇÃO"]
    pr["Pull Request<br/>nunca commit direto"]
    rev["Revisão humana<br/>e aprovação"]
    pages["GitHub Pages<br/>publica o hash aprovado"]
  end
  notion --> csv
  notion --> api
  csv -->|"primeiro"| conv
  api -->|"depois"| conv
  siga --> cur
  cur --> val
  conv --> val
  val -->|"só se passar"| pr
  pr --> rev
  rev -->|"merge"| pages
```
<!-- /mermaid:automacao -->

### Por que o app não lê o Notion direto do navegador

- A API do Notion exige um **token secreto**; colocá-lo num site público o exporia.
- A API não permite chamadas de outros domínios (CORS) sem um servidor intermediário.
- Um arquivo estático gerado é mais rápido, funciona offline e fica versionado (dá para ver o que mudou).

### Passos planejados

| Passo | Entrega | Detalhes |
| --- | --- | --- |
| 1. Bases estruturadas | Bases **Turmas** e **Disciplinas** com o código SIGA como chave, semestre exato, oferta, data e fonte por linha, e aprovação editorial | Combinado com os autores |
| 2. Piloto por CSV | Conversor determinístico com leitor de CSV | Gera `js/horarios.js` e `js/guia.js` no mesmo formato de hoje; saída ordenada para o diff mostrar só mudanças reais |
| 3. Leitura pela API | Segundo leitor do mesmo conversor | Conexão de leitura criada no espaço dos autores; versão da API fixada e reconferida na implementação |
| 4. Rotina | GitHub Actions semanal, com disparo manual | Roda o conversor e o validador; **propõe um Pull Request**, nunca um commit direto |
| 5. Revisão e publicação | Uma pessoa revisa o diff e integra; o Pages publica o hash aprovado | Um commit enviado por workflow com o token padrão não dispara o build do Pages por branch, o que reforça o PR |

**Falha fechada.** Entrada vazia, incompleta ou com queda em massa de linhas não gera Pull Request e preserva os dois
arquivos do último conjunto aprovado. Antes de automatizar remoções, deve existir a política para uma linha antes
aprovada que sumiu ou voltou a rascunho. Os critérios estão em
[RF-15](REQUISITOS.md#rf-15--sincronização-dos-dados-do-notion-h16--planejado), RNF-11 e RNF-13.

A atualização do currículo a partir do SIGA ([RF-16](REQUISITOS.md#rf-16--atualização-do-currículo-a-partir-do-siga-h14--planejado))
segue o mesmo desenho, com falha fechada e relatório de divergências.

---

## 5. Ponto de partida e histórico

A Grade é um fork de [`gremio-eci/grade`](https://github.com/gremio-eci/grade) (AGPL-3.0), que tinha uma única tela com
colunas por período e cliques para pintar disciplinas, estado em cookies e sem histórico real, horários, optativas,
equivalências ou importação. O app atual foi reescrito sem dependências, com estado em `localStorage` indexado por
**código** da disciplina. A página antiga foi retirada
([PUB-01](DECISOES.md#pub-01--retirada-da-página-legada)); o último estado com ela fica na tag `legado-classico` e no
repositório do Grêmio. O registro das mudanças está em [MUDANCAS.md](MUDANCAS.md).

## 6. Privacidade

Detalhes e como verificar: [PRIVACIDADE.md](PRIVACIDADE.md). A extração decodifica cada página em memória e descarta os
cabeçalhos pessoais (`js/siga.js`). Os PDFs são processados no navegador (pdf.js) ou localmente (Python). `perfil/perfil.js`,
PDFs e planilhas estão no `.gitignore`.
