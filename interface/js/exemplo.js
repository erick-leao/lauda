const DOCS = [
{ p: 'Início.md', m: `# Início

Este caderno é uma pasta com vários arquivos \`.md\` ligados entre si. Clique em qualquer link para abrir o documento, e use as setas no topo para voltar.

## Viagens

- [Viagem a Lisboa](Viagens/Viagem%20a%20Lisboa.md)
- [O que levar](Viagens/O%20que%20levar.md)
- Roteiro: [Dia 1](Viagens/Roteiro/Dia%201.md), [Dia 2](Viagens/Roteiro/Dia%202.md) e [Dia 3](Viagens/Roteiro/Dia%203.md)

## Notas

- [[Lista de leitura]]
- [[Pão de fermentação natural]]
- [[Guia de Markdown]]
- [[Exemplos de diagramas]]
- [[Mais do Markdown]]
` },
{ p: 'Notas/Guia de Markdown.md', m: `# Guia de Markdown

Digite \`#\` e um espaço para criar um título. Use \`-\` para listas e \`>\` para citações. Funciona no modo visual também.

## Texto

**Negrito**, *itálico*, ~~riscado~~ e \`código\`.

> Uma citação ganha espaço para respirar.

> [!NOTE]
> Um aviso começa com \`> [!NOTE]\`. Também existem TIP, IMPORTANT, WARNING e CAUTION.

## Links entre arquivos

- Pelo caminho: [Dia 1](../Viagens/Roteiro/Dia%201.md)
- Para uma parte do documento: [onde comer em Lisboa](../Viagens/Viagem%20a%20Lisboa.md#onde-comer)
- Pelo nome, sem caminho: [[Lista de leitura]]

## Diagrama

\`\`\`mermaid
sequenceDiagram
  participant V as Visual
  participant A as Arquivo .md
  participant C as Código
  V->>A: Edita o texto
  A->>C: Mostra o Markdown
  C->>A: Edita o Markdown
  A->>V: Mostra formatado
\`\`\`

## Bloco de código

\`\`\`js
// Cumprimenta quem abriu o caderno
function ola(nome, vezes = 1) {
  const texto = "Olá, " + nome;
  return texto.repeat(vezes);
}
\`\`\`

---

Pressione ${TC('K')} para buscar em todos os documentos.
` },
{ p: 'Notas/Mais do Markdown.md', m: `# Mais do Markdown

Tudo aqui está no botão de três pontos da barra. Clique em qualquer parte para editar.

## Avisos

> [!TIP]
> Clique em um aviso e escolha outro tipo no menu para trocar.

> [!WARNING]
> Quem lê em um programa mais simples vê uma citação comum.

## Texto

Um <mark>trecho em destaque</mark>, H<sub>2</sub>O, 10 m<sup>2</sup> e um atalho: <kbd>${MAC ? '⌘' : 'Ctrl'}</kbd> + <kbd>K</kbd>. A nota de rodapé[^1] fica no fim do documento.

## Fórmulas

A área do círculo é $A = \\pi r^2$. Em uma linha só dela:

$$
x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}
$$

## Seção recolhível

<details>
<summary>Ver a lista completa</summary>

- Abre e fecha com um clique na seta
- Aceita listas, imagens e tabelas

</details>

---

A linha acima divide a página. A de baixo começa outra folha na impressão.

<div style="page-break-after: always"></div>

<!-- Revisar este trecho antes de enviar -->

[^1]: Clique no número para vir até aqui, e na seta para voltar.
` },
{ p: 'Notas/Exemplos de diagramas.md', m: `# Exemplos de diagramas

Clique em um desenho para expandir. Dentro dele dá para aproximar, arrastar a tela, puxar ligações com o mouse e trocar o tipo do diagrama.

## Fluxograma com grupos

\`\`\`mermaid
flowchart LR
  A([Pedido chega]) e1@--> B
  subgraph loja [Loja]
    B{Tem no estoque?} -->|Sim| C[Separar itens]
    B -->|Não| D[/Avisar o cliente/]
  end
  subgraph deposito [Depósito]
    E[(Estoque)]
    F@{ shape: docs, label: "Notas fiscais" }
  end
  C e2@--> E
  deposito e3@==> G([Enviar])
  D -.-> G
  e1@{ animation: slow }
  e3@{ animation: fast }
  click E href "Guia%20de%20Markdown.md" "Abre o guia"
  click D callback "Uma mensagem com a nova data"
\`\`\`

Passe o mouse no Estoque: ele tem uma dica e abre outro documento. A ligação para Enviar sai do grupo inteiro, não de um objeto.

## Mapa mental

\`\`\`mermaid
mindmap
  root((Editor))
    Escrever
      Visual
      Código
    Navegar
      Pastas
      Links
      Busca
    Diagramas
      Zoom
      Ligações
\`\`\`

## Estados

\`\`\`mermaid
stateDiagram-v2
  direction LR
  [*] --> Rascunho
  Rascunho --> Revisão : enviar
  Revisão --> Rascunho : corrigir
  Revisão --> Publicado : aprovar
  Publicado --> [*]
\`\`\`

## Entidades

\`\`\`mermaid
erDiagram
  direction LR
  CADERNO {
    int id PK
    string nome
  }
  DOCUMENTO {
    int id PK
    string titulo
    date editado
  }
  IMAGEM {
    int id PK
    string arquivo
  }
  CADERNO ||--o{ DOCUMENTO : guarda
  DOCUMENTO ||--o{ IMAGEM : mostra
\`\`\`

## Classes

\`\`\`mermaid
classDiagram
  direction LR
  class Bloco {
    +texto
    +mover()
  }
  class Tabela {
    +linhas
    +colunas
  }
  class Diagrama {
    +tipo
    +expandir()
  }
  Bloco <|-- Tabela
  Bloco <|-- Diagrama
\`\`\`

## Cronograma

\`\`\`mermaid
gantt
  dateFormat YYYY-MM-DD
  axisFormat %d/%m
  section Desenho
  Interface :a, 2027-01-04, 8d
  Revisão :b, after a, 4d
  section Aplicativo
  Editor :c, after b, 12d
  Testes :d, after c, 6d
\`\`\`

## Pizza

\`\`\`mermaid
pie showData
  "Texto" : 55
  "Imagens" : 25
  "Diagramas" : 20
\`\`\`
` },
{ p: 'Notas/Lista de leitura.md', m: `# Lista de leitura

## Lendo agora

**Livro do Desassossego**, de Fernando Pessoa. Combina com [Lisboa](../Viagens/Viagem%20a%20Lisboa.md).

## Próximos

1. *Memórias Póstumas de Brás Cubas*, Machado de Assis
2. *A Hora da Estrela*, Clarice Lispector
3. *Ensaio sobre a Cegueira*, José Saramago
` },
{ p: 'Notas/Pão de fermentação natural.md', m: `# Pão de fermentação natural

## Ingredientes

| Item | Quantidade |
| --- | ---: |
| Farinha de trigo | 500 g |
| Água | 350 g |
| Levain ativo | 100 g |
| Sal | 10 g |

## Modo de fazer

1. Misture a farinha e a água e espere 40 minutos.
2. Junte o levain e o sal.
3. Dobre a massa a cada meia hora, quatro vezes.
4. Modele e deixe na geladeira até o dia seguinte.
5. Asse em panela de ferro bem quente.
` },
{ p: 'Viagens/Viagem a Lisboa.md', m: `# Viagem a Lisboa

Três dias a pé, com tempo para *não* seguir o plano. A ideia é ficar em **Alfama** e subir cedo, antes de as ruas encherem.

![O elétrico 28 com o castelo ao fundo](imagens/eletrico-28.svg)

## Roteiro

| Dia | Manhã | Tarde |
| --- | --- | --- |
| [Dia 1](Roteiro/Dia%201.md) | Alfama e Castelo de São Jorge | Miradouro da Graça |
| [Dia 2](Roteiro/Dia%202.md) | Mosteiro dos Jerônimos | Torre de Belém |
| [Dia 3](Roteiro/Dia%203.md) | Sintra | Volta pelo Cais do Sodré |

## E se chover?

\`\`\`mermaid
flowchart LR
  A([Acordar]) --> B{Está chovendo?}
  B -->|Sim| C[Museu do Azulejo]
  B -->|Não| D[Miradouro da Graça]
  C --> E[Almoço em Alfama]
  D --> E
  E --> F([Voltar ao hotel])
\`\`\`

> [!TIP]
> O Museu do Azulejo abre às 10h e fica vazio na primeira hora.

## Antes de sair

- [x] Reservar hospedagem
- [x] Conferir o passaporte
- [ ] Arrumar a mala com a lista de [o que levar](O%20que%20levar.md)
- [ ] Escolher um livro da [lista de leitura](../Notas/Lista%20de%20leitura.md)

## Onde comer

- Pastéis de Belém, logo que abrir
- Mercado de Campo de Ourique
- Uma tasca sem cardápio na porta

> Quem não viu Lisboa não viu coisa boa.
` },
{ p: 'Viagens/O que levar.md', m: `# O que levar

Lista para a [viagem a Lisboa](Viagem%20a%20Lisboa.md). Passe o mouse na tabela para inserir ou remover linhas e colunas.

| Item | Quantidade | Onde está |
| --- | --- | --- |
| Adaptador de tomada | 2 | Gaveta do escritório |
| Capa de chuva leve | 1 | Armário |
| Garrafa de água | 1 | Cozinha |
| Sapato para ladeira | 1 par | Falta comprar |

## Documentos

- [x] Passaporte
- [ ] Seguro viagem
` },
{ p: 'Viagens/Roteiro/Dia 1.md', m: `# Dia 1: Alfama

Volta para [Viagem a Lisboa](../Viagem%20a%20Lisboa.md).

1. Castelo de São Jorge logo cedo
2. Descida a pé pelas ruas de Alfama
3. Miradouro da Graça no fim da tarde

> Levar um sapato que aguente ladeira e calçada molhada.

Próximo: [Dia 2](Dia%202.md)
` },
{ p: 'Viagens/Roteiro/Dia 2.md', m: `# Dia 2: Belém

Anterior: [Dia 1](Dia%201.md)

1. Mosteiro dos Jerônimos
2. Pastéis de Belém
3. Torre de Belém, andando pela margem do rio

Próximo: [Dia 3](Dia%203.md)
` },
{ p: 'Viagens/Roteiro/Dia 2/Ingressos.md', m: `# Ingressos

Compras para o [Dia 2](../Dia%202.md).

- [x] Mosteiro dos Jerônimos, 10h
- [ ] Torre de Belém, 14h30
` },
{ p: 'Viagens/Roteiro/Dia 3.md', m: `# Dia 3: Sintra

Anterior: [Dia 2](Dia%202.md)

1. Trem para Sintra
2. Palácio da Pena
3. Volta pelo Cais do Sodré

Ainda falta escrever o plano para o [Dia 4](Dia%204.md).
` }];
