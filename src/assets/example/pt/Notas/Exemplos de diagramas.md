# Exemplos de diagramas

Clique em um desenho para expandir, aproximar e arrastar a tela. Clique em Editar para puxar ligações com o mouse, mover objetos e trocar o tipo do diagrama.

## Fluxograma com grupos

```mermaid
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
```

Passe o mouse no Estoque: ele tem uma dica e abre outro documento. A ligação para Enviar sai do grupo inteiro, não de um objeto.

## Mapa mental

```mermaid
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
```

## Estados

```mermaid
stateDiagram-v2
  direction LR
  [*] --> Rascunho
  Rascunho --> Revisão : enviar
  Revisão --> Rascunho : corrigir
  Revisão --> Publicado : aprovar
  Publicado --> [*]
```

## Entidades

```mermaid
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
```

## Classes

```mermaid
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
```

## Cronograma

```mermaid
gantt
  dateFormat YYYY-MM-DD
  axisFormat %d/%m
  section Desenho
  Interface :a, 2027-01-04, 8d
  Revisão :b, after a, 4d
  section Aplicativo
  Editor :c, after b, 12d
  Testes :d, after c, 6d
```

## Pizza

```mermaid
pie showData
  "Texto" : 55
  "Imagens" : 25
  "Diagramas" : 20
```
