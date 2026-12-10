# Grade ECI

**Planeje o curso de Engenharia de Computação e Informação da UFRJ num só lugar:** o que você já cumpriu, o que falta
em cada grupo de créditos, os próximos períodos com requisitos e horários de referência, os pedidos de equivalência e
as horas de extensão. Você monta o plano dos períodos e a Grade estima o primeiro semestre em que ele cobre a sua
formatura (só quando o plano cobre tudo; se não cobre, mostra o que falta): uma meta clara e o controle do próprio
caminho.

**[Abrir a Grade](https://joaoandrade01.github.io/grade/)** · sem cadastro · sem instalar nada · os seus dados ficam
no seu navegador

### ▶ [Veja o que dá para fazer, em vídeos curtos](https://joaoandrade01.github.io/grade/funcionalidades.html)

[![Oito clipes curtos mostram a Grade: pintar no Clássico, importar do SIGA, Linha do tempo e Foco, Trilha, Conquistas, Cronograma, equivalências e ACE, Configurações](static/funcionalidades/04-trilha.png)](https://joaoandrade01.github.io/grade/funcionalidades.html)

> **A Grade orienta, não confirma.** Ela não substitui o SIGA, o BOA nem a coordenação. Estimativas e marcações
> manuais aparecem como tais, com uma nota.

![Fluxo dos seus dados na Grade ECI. À esquerda, as origens: o SIGA (currículo público) e o Notion (horários e guia) chegam ao site como arquivos JavaScript a cada semestre, e os seus PDFs do Histórico e do BOA ficam no seu aparelho. No meio, a Grade ECI, no seu navegador: o importador lê os PDFs ali mesmo, o modelo e regras calcula créditos, requisitos e previsão, e as telas mostram o resultado. À direita, as saídas: o perfil fica salvo neste navegador e, se você quiser, uma cópia vai para o seu computador como perfil.js. Seus PDFs, seu perfil e seus planos não saem do seu aparelho.](docs/diagramas/readme-fluxo.svg)

[Como abrir](#como-abrir) · [O que dá para fazer](#o-que-dá-para-fazer) · [Privacidade](#privacidade) ·
[Limites](#limites) · [Participar](#participar) · [Documentação](#documentação) · [Créditos](#créditos-e-licença)

## Como abrir

- **No navegador:** [joaoandrade01.github.io/grade](https://joaoandrade01.github.io/grade/).
- **No seu computador:** baixe o repositório e dê dois cliques em `index.html`. Funciona por `file://`, sem instalar
  nada e sem internet.

A Grade tem dois modos, trocados pelo seletor **Clássico | Planejador** no topo:

1. **Clássico**, o modo da primeira visita, é só para pintar: a grade inteira numa tela e a paleta embaixo, com
   **Cursada**, **Cursando** e **Planejada**. Funciona sem perfil.
2. **Planejador** tem as abas, os cálculos e as Configurações. É lá que você cria um perfil ou importa o seu do SIGA.

## O que dá para fazer

| Onde | Para quê |
| --- | --- |
| **Grade** | Ver a grade por período e pintar as disciplinas. Segure uma disciplina para ver a **Trilha**: os requisitos dela e o que ela libera. O cadeado protege as cursadas. No Planejador, as marcações podem virar aprovações registradas por você |
| **Importar do SIGA** | Baixar o Histórico e o BOA em PDF, escolher os arquivos, conferir a prévia e usar o perfil. Os PDFs são lidos no navegador |
| **Linha do tempo** | Seus períodos reais, com notas, equivalências, progresso por grupo e avisos de requisito e de oferta |
| **Optativas** | Catálogo com filtros e o guia dos colegas |
| **Cronograma** | Grade semanal dos períodos planejados, com choques, horários de referência e sugestões |
| **Equivalências e Extensão / ACE** | Pedidos de dispensa com carga horária como orientação e prazo de 5 anos, créditos de livre escolha e horas de extensão |
| **Foco 🎯** | Esconde o que já foi concluído e mostra a aba **Conquistas**: a fase do curso, o próximo marco, a previsão de formatura e as conquistas |
| **Configurações** | Tema, Aparência (Ícone + texto, Só ícones, Minimalista), modo e atalhos; **Perfil e dados** (criar, baixar, carregar e descartar o perfil); Privacidade; Referências; Sobre |
| **A ECI por trás da Grade** | Experiências curtas, com dados fictícios, que mostram como disciplinas do curso aparecem no próprio site |

As principais funções aparecem em clipes curtos, com dados fictícios, na página de
[funcionalidades](https://joaoandrade01.github.io/grade/funcionalidades.html) ([`funcionalidades.html`](funcionalidades.html)).
Os critérios de cada função, por história de uso, estão em [`docs/REQUISITOS.md`](docs/REQUISITOS.md). O que mudou na
versão atual está em [`docs/MUDANCAS.md`](docs/MUDANCAS.md).

## Privacidade

- Seus PDFs, seu perfil e seus planos ficam **neste navegador** e **não são enviados pelo app**.
- A Grade não adiciona rastreadores, análise de uso nem cookies.
- O arquivo que você exporta é uma cópia sua e pode conter dados acadêmicos e o nome que informou.
- Para apagar tudo: **Configurações → Privacidade → Apagar tudo deste navegador**.

O que fica em cada lugar, e como verificar, está em [`docs/PRIVACIDADE.md`](docs/PRIVACIDADE.md).

## Limites

A Grade usa as regras da UFRJ e o currículo do SIGA, mas **não confirma** exceções, prazos nem a forma como a
coordenação aplica cada regra. Em caso de dúvida, confira no SIGA ou com a coordenação. A lista está em
[`docs/REGRAS-ACADEMICAS.md`](docs/REGRAS-ACADEMICAS.md#o-que-a-grade-não-confirma).

Limitações conhecidas:

- Os horários e o guia vêm de uma página mantida por alunos e não confirmam a oferta oficial.
- Se o SIGA mudar o layout dos PDFs, a importação pode falhar ou omitir linhas.
- A previsão de formatura só aparece quando o seu plano cobre créditos, obrigatórias e ACE. É uma estimativa a partir
  do plano, e o prazo máximo de integralização não é calculado.
- A navegação por teclado nos links foi verificada em Chromium e Firefox. Safari no Mac, iPhone real e leitor de tela
  estão pendentes, assim como "segurar" para ver a Trilha no iPhone real.

A lista completa está em [`docs/MUDANCAS.md`](docs/MUDANCAS.md#limitações-conhecidas).

## Próximos passos

Aviso de dado desatualizado, automação da atualização dos horários e do guia com o Notion, atualização do currículo a
partir do SIGA e novas experiências de "A ECI por trás da Grade". A ordem e os critérios estão em
[`docs/MANUTENCAO.md`](docs/MANUTENCAO.md#backlog-e-dívida).

## Participar

Alunos de ECI usam a Grade e podem contribuir. Quem mantém revisa as fontes e coordena as atualizações a cada semestre.
A tabela de partes interessadas está em [`docs/VISAO.md`](docs/VISAO.md#partes-interessadas).

- **Achou um erro?** Use o link **Achou um erro? Crie uma nova issue**, no rodapé da Grade.
- **Quer ajudar?** Dá para relatar erros, propor uma experiência nova ou ajudar a manter os dados. Veja o
  [`CONTRIBUTING.md`](CONTRIBUTING.md).
- **Use só dados fictícios.** Não anexe PDFs do SIGA, capturas com nome ou matrícula, nem o seu perfil.

### Uso de IA

Este projeto foi feito com apoio de ferramentas de IA para escrever e revisar código e documentos. Cada mudança é
revisada por uma pessoa e verificada por testes com dados fictícios, e os commits trazem a atribuição
(`Co-Authored-By`). As regras para quem contribui com IA estão em [`CONTRIBUTING.md`](CONTRIBUTING.md#contribuir-com-ia) e
[`AGENTS.md`](AGENTS.md).

## Como a Grade é feita

É um site estático: HTML, CSS e JavaScript, sem servidor próprio nem build. Tudo roda no seu navegador. O porquê do
projeto está em [`docs/VISAO.md`](docs/VISAO.md). O desenho, com os diagramas C4, o fluxo de dados e o fluxo de
manutenção, está em [`docs/ARQUITETURA.md`](docs/ARQUITETURA.md).

## Documentação

**Para quem usa**

| Documento | Conteúdo |
| --- | --- |
| [`funcionalidades.html`](funcionalidades.html) | As principais funções em clipes curtos, com dados fictícios ([no site](https://joaoandrade01.github.io/grade/funcionalidades.html)) |
| [`docs/VISAO.md`](docs/VISAO.md) | Por que a Grade existe, para quem, condições para publicar |
| [`docs/REGRAS-ACADEMICAS.md`](docs/REGRAS-ACADEMICAS.md) | Regras, fontes, glossário e o que a Grade não confirma |
| [`docs/PRIVACIDADE.md`](docs/PRIVACIDADE.md) | O que acontece com os seus dados |
| [`docs/MUDANCAS.md`](docs/MUDANCAS.md) | O que mudou em cada versão |

**Para quem contribui**

| Documento | Conteúdo |
| --- | --- |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | Como contribuir, testes e uso de IA |
| [`docs/REQUISITOS.md`](docs/REQUISITOS.md) | Histórias, requisitos e casos de teste |
| [`docs/DECISOES.md`](docs/DECISOES.md) | Decisões e seus motivos |
| [`docs/ARQUITETURA.md`](docs/ARQUITETURA.md) | Como a Grade é feita (modelo C4) |
| [`docs/DESIGN.md`](docs/DESIGN.md) | Identidade visual, critérios de UX e acessibilidade |
| [`docs/PERFIL.md`](docs/PERFIL.md) | Formato do arquivo de perfil |
| [`docs/IMPORTADOR.md`](docs/IMPORTADOR.md) | Como os PDFs do SIGA viram um perfil |
| [`testes/README.md`](testes/README.md) | Como rodar os testes |

**Para quem mantém**

| Documento | Conteúdo |
| --- | --- |
| [`docs/PLANO-DE-TESTE.md`](docs/PLANO-DE-TESTE.md) | Como verificamos uma versão |
| [`docs/PUBLICAR.md`](docs/PUBLICAR.md) | Publicar no GitHub Pages |
| [`docs/MANUTENCAO.md`](docs/MANUTENCAO.md) | Rotina semestral, backlog, métricas e reversão |

## Créditos e licença

- **Autores, linha do tempo e fontes: [AUTORES.md](AUTORES.md).** Faltou alguém ou quer pôr o seu @ do GitHub? Veja
  como acrescentar lá.
- Projeto original: grade interativa de **Carlos Marciano** ([`cemarciano/Interactive-Flowchart`](https://github.com/cemarciano/Interactive-Flowchart), 2017),
  continuada pelo **Grêmio ECI** em [`gremio-eci/grade`](https://github.com/gremio-eci/grade) (2020–2021), com Bruno Dantas de Paiva
  e Paulo Cabral Sanz. Esta Grade é um fork do trabalho deles.
- Logo: Grêmio de ECI. Autoria da arte: a preencher (ver [AUTORES.md](AUTORES.md)).
- Currículo e catálogo: SIGA/UFRJ ([currículo oficial da ECI](https://www.siga.ufrj.br/sira/repositorio-curriculo/distribuicoes/A46B41C8-92A4-F79C-7383-BE627D84214E.html)).
- Horários e guia dos alunos: página "Grades de ECI (Editável)" no Notion, de **Karine e Yuri**, com comentários de
  alunos de ECI ([página 1](https://app.notion.com/p/Grades-de-ECI-66aa2e8ffa928304a7f68120847127af), [página 2](https://app.notion.com/p/Grades-de-ECI-1-3a7a2e8ffa92804b84ecf2075be0c307)).
- pdf.js: Mozilla, Apache-2.0 (`js/vendor/LICENSE-pdfjs.txt`). Ícones da interface: Lucide, ISC, com partes MIT do
  Feather (`js/vendor/LICENSE-lucide.txt`). As fontes das marcas dos
  diagramas estão na [arquitetura](docs/ARQUITETURA.md).

Licença: AGPL-3.0 ou posterior (ver [`LICENSE`](LICENSE)), com um **termo adicional** (seção 7(b)) no [`NOTICE`](NOTICE):
quem redistribuir ou modificar deve manter o `AUTORES.md`, os cabeçalhos de autoria dos arquivos e os créditos da
interface. Assistentes de IA: vejam [Licença e créditos](AGENTS.md#licença-e-créditos--para-assistentes-de-ia).
