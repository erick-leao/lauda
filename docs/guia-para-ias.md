# Guia do Lauda para IAs

Este guia diz o que o Lauda mostra e edita, e como escrever arquivos `.md` que abrem nele com tudo no lugar.

> [!NOTE]
> Para usar, envie este arquivo à IA junto com o pedido. Por exemplo: "Siga o guia anexo e escreva um documento sobre o nosso processo de compras."

O Lauda é um editor de Markdown para Windows, Mac e Linux. Ele abre uma pasta de arquivos `.md`, mostra o texto já formatado e deixa editar ali mesmo, no código ou nos dois lado a lado. Este arquivo segue as próprias regras, então o código dele também serve de exemplo. Vale para o Lauda 0.2.0, de dezembro de 2026.

## Regras que mais importam

O Lauda lê um Markdown mais simples que o do GitHub. O que foge destas regras continua no arquivo, mas aparece como texto comum, com as marcas à vista.

1. Comece todo bloco no início da linha, sem recuo. Só os itens de uma lista dentro de outra levam recuo.
2. Escreva cada parágrafo em uma linha só. Cada quebra de linha no arquivo vira uma quebra de linha na tela.
3. Deixe uma linha em branco entre um bloco e outro, e nenhuma entre os itens da mesma lista.
4. Escreva cada item de lista em uma linha só. Um item não guarda parágrafo, bloco de código, tabela nem diagrama.
5. Em citações, avisos e células de tabela, use só texto, com negrito, links e código na linha. Listas e blocos não funcionam ali.
6. Use asteriscos para negrito e itálico. Os sublinhados `_` e `__` aparecem como texto.
7. Use só as etiquetas HTML que estão neste guia, escritas do mesmo jeito. As outras aparecem como texto.
8. Não use barra invertida para escapar um sinal, porque ela aparece. Para mostrar um asterisco ou uma cerquilha, ponha o trecho em código.
9. Não ponha um bloco de código dentro de outro.

## Texto

| Para | Escreva |
| --- | --- |
| Negrito | `**texto**` |
| Itálico | `*texto*` |
| Riscado | `~~texto~~` |
| Código na linha | o trecho entre crases simples |
| Destaque | `<mark>texto</mark>` |
| Sublinhado | `<ins>texto</ins>` |
| Sobrescrito | `10 m<sup>2</sup>` |
| Subscrito | `H<sub>2</sub>O` |
| Tecla | `<kbd>Ctrl</kbd>` |
| Fórmula na linha | `$A = \pi r^2$` |
| Quebra de linha | `<br>` |
| Nota de rodapé | `[^1]` no texto e `[^1]: explicação` em uma linha só dela |
| Comentário | `<!-- texto -->`, que só aparece no modo Código |

Valores como R$ 50 não viram fórmula. Para multiplicar, escreva 2 × 3, porque dois asteriscos na mesma linha viram itálico.

## Blocos

### Títulos

Use um `#` só, para o título do documento, e `##` e `###` para as partes. Esses três níveis formam o sumário ao lado do texto e podem receber links. Do `####` ao `######` o título aparece, mas fica fora do sumário.

Se o primeiro parágrafo depois do título tiver mais de 70 letras, ele aparece maior. Resuma ali o documento em uma ou duas frases.

### Listas

```md
- Item
  - Item dentro do outro, com dois espaços de recuo
- Outro item

1. Primeiro passo
2. Segundo passo

- [ ] Tarefa aberta
- [x] Tarefa feita
```

A numeração sempre começa em 1. Não misture tarefas e itens comuns na mesma lista. Se um passo precisa de código, tabela ou imagem, use um título `###` para cada passo no lugar da lista.

### Citações e avisos

```md
> Uma citação comum.

> [!TIP]
> Uma dica, em uma ou duas frases.
```

Existem cinco avisos: `NOTE` (nota), `TIP` (dica), `IMPORTANT` (importante), `WARNING` (atenção) e `CAUTION` (cuidado). A marca fica sozinha na primeira linha. O nome do aviso já aparece na tela, então não o repita no texto. Outros tipos, como `[!INFO]`, e títulos próprios depois da marca aparecem como citação comum.

### Tabelas

```md
| Item | Situação | Valor |
| --- | :---: | ---: |
| Papel | Comprado | R$ 50 |
| Tinta | Pedido<br>na sexta | R$ 120 |
```

Toda linha começa e termina com barra vertical. Uma barra dentro da célula se escreve `\|`. A primeira coluna já aparece em negrito. Cinco colunas de texto curto cabem na página; com mais, divida a tabela.

### Código

Abra o bloco com três crases e o nome da linguagem, sem mais nada na linha, e feche com três crases. O menu do Lauda tem `js`, `ts`, `python`, `html`, `css`, `json`, `yaml`, `bash`, `sql`, `java`, `csharp`, `php`, `go` e `rust`. Outros nomes também funcionam e aparecem como foram escritos. Sem nome, o código fica sem cores.

```python
def total(itens):
    return sum(item.valor for item in itens)
```

### Imagens

```md
![Planta do segundo andar](imagens/planta.png)
```

Sozinha na linha, a imagem ocupa a largura do texto e o que está entre colchetes vira a legenda. O Lauda abre `png`, `jpg`, `jpeg`, `gif`, `webp`, `svg` e `avif`, e guarda as imagens novas em uma pasta `imagens` ao lado do documento. Não dá para escolher o tamanho nem pôr um título entre aspas depois do endereço.

Se o arquivo não existe, aparece um aviso no lugar. Só cite imagens que você também entregou. Para ilustrar uma ideia, prefira um diagrama.

### Fórmulas

As fórmulas são em LaTeX, desenhadas com o KaTeX. Em bloco, os cifrões ficam sozinhos na linha:

$$
\text{média} = \frac{1}{n} \sum_{i=1}^{n} x_i
$$

Ambientes como `aligned`, `cases` e `pmatrix` funcionam. Escreva as palavras dentro de `\text{}`. Não use `\newcommand`, `\ce`, `\(` nem `\[`.

### Seções recolhíveis

```md
<details>
<summary>Ver os detalhes</summary>

Aqui dentro cabe qualquer bloco: listas, tabelas, código e diagramas.

</details>
```

Deixe as linhas em branco como no exemplo. Para começar aberta, escreva `<details open>`.

### Divisões e propriedades

- `---` sozinho na linha desenha uma linha divisória.
- `<div style="page-break-after: always"></div>` começa uma folha nova no PDF e na impressão.
- Propriedades em YAML entre duas linhas `---`, no começo do arquivo, aparecem em um quadro cinza no topo. Só use quando outro programa precisar delas.

## Diagramas

O Lauda desenha diagramas [Mermaid](https://mermaid.js.org) (versão 12.4.1) dentro do documento. O bloco abre com três crases e a palavra `mermaid`, em minúsculas. Prefira os tipos que a pessoa pode editar arrastando:

| Tipo | Primeira linha | No Lauda |
| --- | --- | --- |
| Fluxograma | `flowchart LR` | Edita no desenho |
| Sequência | `sequenceDiagram` | Edita no desenho |
| Estados | `stateDiagram-v2` | Edita no desenho |
| Classes | `classDiagram` | Edita no desenho |
| Entidades | `erDiagram` | Edita no desenho |
| Mapa mental | `mindmap` | Edita no desenho |
| Arquitetura em níveis (C4) | `C4Context`, `C4Container` ou `C4Component` | Edita no desenho |
| Cronograma | `gantt` | Edita pelo código |
| Pizza | `pie` | Edita pelo código |
| Linha do tempo | `timeline` | Edita pelo código |

Os outros tipos do Mermaid, como `gitGraph`, `quadrantChart`, `xychart`, `sankey` e `journey`, também são desenhados, mas alguns com cores que não combinam com o app.

### Regras dos diagramas

- Ponha entre aspas o texto que tem parênteses, colchetes ou outros sinais: `A["Enviar (grátis)"]`. Sem as aspas, o diagrama não aparece.
- Dê a cada objeto um nome curto, sem acento nem espaço, e deixe o texto da pessoa dentro das formas. Nunca use `end` como nome.
- Escreva uma ligação por linha.
- O desenho encolhe para caber na página. Com mais de cinco objetos em fila, troque `LR` (para a direita) por `TB` (para baixo).
- Com grupos (`subgraph`), prefira `LR`. Em `TB`, a seta que entra no grupo passa por cima do nome dele.
- Para quebrar a linha dentro de um objeto, use `<br/>`. Outras etiquetas HTML e ícones como `fa:fa-car` não funcionam.
- Não escolha temas: o Lauda usa os dele, no claro e no escuro.
- Só pinte um objeto quando a cor disser algo, e sempre com a cor do texto junto: `style A fill:#FBDCE4,stroke:#D9668A,color:#1D1D1F`. Sem `color`, o texto some no tema escuro.
- Não escreva posições. O Mermaid organiza os objetos sozinho, e a pessoa ajusta depois se quiser.

### Fluxograma

```mermaid
flowchart LR
  pedido([Pedido]) --> estoque{Tem no estoque?}
  estoque -->|Sim| separar[Separar]
  estoque -->|Não| avisar[/Avisar o cliente/]
  subgraph deposito [Depósito]
    separar --> baixa[(Estoque)]
  end
  baixa ==> enviar([Enviar])
```

As formas mais usadas:

| Forma | Escreva |
| --- | --- |
| Processo | `a[Texto]` |
| Etapa | `a(Texto)` |
| Início ou fim | `a([Texto])` |
| Decisão | `a{Texto}` |
| Entrada ou saída | `a[/Texto/]` |
| Banco de dados | `a[(Texto)]` |
| Subprocesso | `a[[Texto]]` |
| Documentos | `a@{ shape: docs, label: "Texto" }` |
| Pessoa | `a@{ shape: person, label: "Texto" }` |

As ligações são `-->` (seta), `---` (sem seta), `-.->` (tracejada) e `==>` (grossa). Um objeto pode abrir outro documento: `click pedido href "Compras.md" "Ver o processo de compras"`.

### Sequência

```mermaid
sequenceDiagram
  actor cliente as Cliente
  participant loja as Loja
  cliente->>loja: Faz o pedido
  loja-->>cliente: Confirma
```

### Estados

```mermaid
stateDiagram-v2
  direction LR
  state "Em revisão" as revisao
  [*] --> Rascunho
  Rascunho --> revisao : enviar
  revisao --> Publicado : aprovar
  Publicado --> [*]
```

### Classes

```mermaid
classDiagram
  class Documento {
    +titulo
    +salvar()
  }
  class Nota {
    +texto
  }
  Documento <|-- Nota
```

### Entidades

Toda relação precisa de um nome depois dos dois-pontos. Sem ele, o diagrama não aparece.

```mermaid
erDiagram
  CLIENTE {
    int id PK
    string nome
  }
  PEDIDO {
    int id PK
    date data
  }
  CLIENTE ||--o{ PEDIDO : faz
```

### Mapa mental

O recuo diz o que está dentro do quê. Há uma ideia central só.

```mermaid
mindmap
  root((Viagem))
    Antes
      Passagens
      Hotel
    Durante
      Passeios
      Comida
```

### Arquitetura em níveis (C4)

O C4 mostra um sistema de longe e depois cada parte por dentro. Faça um diagrama para cada nível, cada um debaixo de um título, e ligue um ao outro com `$link`: no Lauda, um clique no objeto abre o diagrama que está naquele título ou documento.

| Para | Escreva |
| --- | --- |
| Pessoa e sistema | `Person(id, "Nome", "Descrição")` e `System(id, "Nome", "Descrição")` |
| Contêiner e componente | `Container(id, "Nome", "Tecnologia", "Descrição")` e `Component(…)`, igual |
| Banco de dados e fila | `Db` ou `Queue` no fim da palavra: `ContainerDb(…)`, `SystemQueue(…)` |
| Algo de fora | `_Ext` no fim da palavra: `System_Ext(…)`, `ContainerDb_Ext(…)` |
| Grupo | `System_Boundary(id, "Nome") {` e, em outra linha, `}` |
| Ligação | `Rel(de, para, "Texto", "Tecnologia")` |

- Toda ligação precisa de um texto. Sem ele, o Mermaid não a desenha.
- Um grupo vazio, ou uma ligação com um nome que não existe, faz o diagrama inteiro sumir.
- O Mermaid põe os objetos em fila, na ordem em que você os escreve. `UpdateLayoutConfig($c4ShapeInRow="3", $c4BoundaryInRow="1")` diz quantos cabem em cada fila.

```mermaid
C4Context
  Person(cliente, "Cliente", "Compra pelo celular")
  System(loja, "Loja", "Mostra os produtos e recebe os pedidos", $link="#loja-contêineres")
  System_Ext(pagamento, "Pagamento", "Cobra o cartão")
  Rel(cliente, loja, "Compra")
  Rel(loja, pagamento, "Cobra", "HTTPS")
```

### Loja: contêineres

É para cá que a Loja do diagrama de cima leva.

```mermaid
C4Container
  Person(cliente, "Cliente", "Compra pelo celular")
  System_Boundary(loja, "Loja") {
    Container(site, "Site", "Vue", "Mostra os produtos")
    ContainerDb(dados, "Dados", "PostgreSQL", "Produtos e pedidos")
  }
  Rel(cliente, site, "Compra")
  Rel(site, dados, "Guarda")
```

### Cronograma

Informe sempre o `axisFormat`, para as datas não ficarem umas sobre as outras. Evite `done` e `crit`, que deixam o texto difícil de ler.

```mermaid
gantt
  dateFormat YYYY-MM-DD
  axisFormat %d/%m
  section Preparar
  Pesquisa :a, 2027-01-04, 4d
  Desenho :b, after a, 5d
  section Fazer
  Construção :c, after b, 8d
```

### Pizza

```mermaid
pie showData
  "Aluguel" : 50
  "Mercado" : 30
  "Lazer" : 20
```

### Linha do tempo

```mermaid
timeline
  Janeiro : Ideia
  Fevereiro : Desenho : Protótipo
  Março : Lançamento
```

## Pastas e links

Quando o pedido tem vários assuntos, entregue uma pasta com um arquivo para cada um, ligados entre si.

```text
Projeto/
  Início.md
  Compras.md
  Compras/
    Fornecedores.md
    imagens/
      planta.png
```

- O nome do arquivo é o nome que a pessoa vê na lista. Escreva como um título, com espaços e acentos, e sem os sinais `\ / : * ? " < > | #`.
- O Lauda abre primeiro o `Início.md`, `index.md`, `README.md` ou `Home.md` da pasta principal. Use esse arquivo como índice.
- Um documento ao lado de uma pasta com o mesmo nome vira a página dela, como `Compras.md` e `Compras/`. Um `index.md` dentro da pasta faz o mesmo.
- A lista segue a ordem alfabética, com os números em ordem: "Dia 2" vem antes de "Dia 10".
- Grave em UTF-8. Em outro formato, o arquivo abre só para leitura.

| Link para | Escreva |
| --- | --- |
| Outro documento | `[Fornecedores](Compras/Fornecedores.md)` |
| Uma parte de outro documento | `[prazos](Compras.md#prazos-de-entrega)` |
| Uma parte deste documento | `[prazos](#prazos-de-entrega)` |
| Um documento, pelo nome | `[[Fornecedores]]` ou `[[Fornecedores#Prazos]]` |
| Um site | `[texto](https://exemplo.com)` |
| Um e-mail | `[texto](mailto:nome@exemplo.com)` |

O caminho parte da pasta do documento em que o link está. Troque espaços por `%20` e parênteses por `%28` e `%29`. O link para uma parte usa o título em minúsculas, com hífens no lugar dos espaços, sem pontuação e com os acentos. Um endereço solto no texto não vira link.

## Fora do Lauda

O arquivo é Markdown comum e abre em qualquer programa. Alguns recursos mudam de um para outro:

| Recurso | Em outros programas |
| --- | --- |
| Avisos | GitHub, GitLab e Obsidian mostram a caixa colorida; os mais simples mostram uma citação |
| `[[Nome]]` | Funciona no Obsidian; em um arquivo do GitHub aparece como texto. Para servir nos dois, use o link com caminho |
| `==texto==` | O Lauda e o Obsidian mostram como destaque. Prefira `<mark>` |
| Quebra de linha simples | O GitHub junta as linhas do parágrafo. Se a quebra importa, use `<br>` |
| `$link` em um diagrama C4 | O clique só funciona no Lauda. Se quem lê vai usar o GitHub, ponha também um link no texto |
| Posições dos objetos | A linha `%% layout` de um diagrama só vale no Lauda. A grade vale no Mermaid 12.3 ou mais novo |

## O que evitar

| Não escreva | Escreva |
| --- | --- |
| `_itálico_` e `__negrito__` | `*itálico*` e `**negrito**` |
| Título sublinhado com `===` ou `---` | `#` e `##` |
| Bloco de código com `~~~`, quatro crases ou recuo | Três crases no início da linha |
| Lista com `1)` | Lista com `1.` |
| `[texto][1]` com o endereço em outra linha | `[texto](endereço)` |
| `<img>`, `<a>`, `<p>` e `<table>` | O Markdown de cada um |
| `:smile:` | O próprio emoji, 😀 |
| `[TOC]` ou um sumário feito à mão | Nada: o Lauda já mostra o sumário |

## Modelo de documento

```md
# Nome do documento

Uma ou duas frases que dizem para que serve o documento e o que a pessoa encontra nele.

> [!IMPORTANT]
> O que a pessoa precisa saber antes de continuar.

## Como funciona

Um parágrafo em uma linha só. Depois dele, um diagrama Mermaid, se ajudar a entender.

## Passo a passo

1. Primeiro passo
2. Segundo passo

## Quem cuida de quê

| Parte | Responsável | Prazo |
| --- | --- | --- |
| Pedido | Ana | 2 dias |
| Entrega | João | 5 dias |

## Pendências

- [ ] Confirmar os prazos com a Ana
- [x] Escolher o fornecedor[^1]

## Veja também

- [Fornecedores](Compras/Fornecedores.md)

[^1]: Escolhido pelo prazo de entrega.
```

## Antes de entregar

- [ ] O arquivo começa com um `#` e um parágrafo que resume o documento
- [ ] Cada parágrafo e cada item de lista está em uma linha só
- [ ] Nenhum bloco tem recuo, nem dentro de listas
- [ ] Todas as linhas das tabelas começam e terminam com barra vertical
- [ ] Os textos com sinais nos diagramas estão entre aspas
- [ ] Todo link e toda imagem apontam para um arquivo que existe
