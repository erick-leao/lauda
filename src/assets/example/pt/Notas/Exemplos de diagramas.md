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

## Arquitetura em níveis (C4)

```mermaid
C4Context
  Person(cliente, "Cliente", "Compra pelo celular")
  System(loja, "Loja", "Mostra os produtos e recebe os pedidos", $link="#loja-contêineres")
  System_Ext(pagamento, "Pagamento", "Cobra o cartão")
  Rel(cliente, loja, "Compra")
  Rel(loja, pagamento, "Cobra", "HTTPS")
```

O C4 mostra um sistema de longe e depois cada parte por dentro. Expanda o desenho e clique na Loja para entrar nela; no alto fica o caminho de volta. Ao editar, o link de um objeto cria o diagrama do próximo nível.

### Loja: contêineres

```mermaid
C4Container
  Person(cliente, "Cliente", "Compra pelo celular")
  System_Boundary(loja, "Loja") {
    Container(site, "Site", "Vue", "Mostra os produtos")
    Container(pedidos, "Pedidos", "Node", "Confere e guarda cada compra", $link="#pedidos-componentes")
    ContainerDb(dados, "Dados", "PostgreSQL", "Produtos e pedidos")
  }
  System_Ext(pagamento, "Pagamento", "Cobra o cartão")
  Rel(cliente, site, "Compra")
  Rel(site, pedidos, "Envia")
  Rel(pedidos, dados, "Guarda")
  Rel(pedidos, pagamento, "Cobra", "HTTPS")
```

### Pedidos: componentes

```mermaid
C4Component
  Container_Boundary(pedidos, "Pedidos") {
    Component(carrinho, "Carrinho", "Express", "Soma os itens")
    Component(cobranca, "Cobrança", "Express", "Fala com o pagamento")
  }
  ContainerDb(dados, "Dados", "PostgreSQL", "Produtos e pedidos")
  Rel(carrinho, cobranca, "Pede")
  Rel(carrinho, dados, "Guarda")
```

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
