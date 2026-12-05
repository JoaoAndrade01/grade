# Instruções para agentes de IA

Regras públicas do projeto. O processo de contribuição está em [CONTRIBUTING.md](CONTRIBUTING.md).

## O projeto

A Grade ECI é um site estático (HTML, CSS e JavaScript, sem servidor próprio nem build) para alunos de
Engenharia de Computação e Informação da UFRJ planejarem o curso. Os dados acadêmicos ficam só no navegador.
Visão em [docs/VISAO.md](docs/VISAO.md); arquitetura em [docs/ARQUITETURA.md](docs/ARQUITETURA.md).

## Regras

- **Só dados fictícios.** Nunca leia, copie nem cole PDFs do SIGA, `perfil/perfil.js` ou qualquer dado
  pessoal. Para testar, use `testes/fixtures`. Não afrouxe a CSP nem adicione recursos de outros domínios.
- **Testes e paridade.** Para corrigir defeitos ou alterar o importador, siga os passos de teste (vermelho → verde) e de paridade
  JS × Python do [CONTRIBUTING.md](CONTRIBUTING.md). Comandos em [testes/README.md](testes/README.md).
- **Decisões** ficam em [docs/DECISOES.md](docs/DECISOES.md). Antes de mudar um comportamento, confira lá e em
  [docs/REQUISITOS.md](docs/REQUISITOS.md) e [docs/REGRAS-ACADEMICAS.md](docs/REGRAS-ACADEMICAS.md). Mudança de
  requisito registra uma decisão nova.
- **A Grade orienta, não confirma.** Estimativa e marcação manual aparecem como tais, nunca como dado oficial.
- **Idioma:** português do Brasil, frases curtas, datas AAAA-MM-DD. Commits em português.
- **Dados salvos são contrato.** Uma chave do armazenamento do navegador ou do `perfil.js` nunca muda de nome ou de
  formato sem migração, teste de ida e volta com a versão publicada e decisão registrada (PC-27). Todo script,
  estilo e worker, inclusive os carregados por código, leva `?v=<versão>`.
- **Seja pequeno.** Mudanças focadas, sem refatorar fora do pedido. Declare o uso de IA no Pull Request.

## Onde mexer

Mapa de donos: cada mudança mora num lugar só. Detalhes em [docs/ARQUITETURA.md](docs/ARQUITETURA.md#nível-3--componentes-da-aplicação).

| Para mudar… | Arquivo | Teste |
| --- | --- | --- |
| Uma regra acadêmica (créditos, requisitos, pedidos, filtros, choques) | `js/progresso.js`, `js/conquistas.js`, `js/regras/*.js` (UMD, sem DOM) | `node testes/progresso.js`, `node testes/regras-*.js` |
| Uma aba | `js/vistas/<aba>.js` | `testes/fluxos.py` |
| Detalhes, importar, perfil, marcações, Configurações, paleta, Trilha, Foco, "Mover para…" (`mover.js`), arrastar no quadro (`quadro.js`) | `js/recursos/<recurso>.js` | `testes/fluxos.py` |
| Estado, modelo, topo e barra, rotas `#/…`, despacho de cliques | `js/nucleo/*.js` (só um agente por vez) | `testes/fluxos.py` |
| Leitura dos PDFs do SIGA | `js/siga.js` e `ferramentas/gerar_perfil.py` juntos | paridade e `testes/importador.py` |
| Aparência | `static/css/<parte>.css` (a ordem dos `<link>` no `index.html` é a cascata) | matriz |

Regras do código: sem build e sem `type="module"` (o app abre por `file://`); scripts com `defer` e o espaço de nomes
`window.Grade`; no topo de um arquivo só se desestruturam nomes de `js/nucleo`, e nomes de outros arquivos são chamados
como `G.nome(...)` na hora da chamada. Funções com complexidade até 10 ([métricas](docs/MANUTENCAO.md#métricas)).
