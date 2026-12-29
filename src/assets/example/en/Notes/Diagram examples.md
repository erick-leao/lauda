# Diagram examples

Click a drawing to expand it, zoom in and drag the canvas. Click Edit to pull connections with the mouse, move objects and change the diagram type.

## Flowchart with groups

```mermaid
flowchart LR
  A([Order arrives]) e1@--> B
  subgraph store [Store]
    B{In stock?} -->|Yes| C[Pick the items]
    B -->|No| D[/Tell the customer/]
  end
  subgraph warehouse [Warehouse]
    E[(Stock)]
    F@{ shape: docs, label: "Invoices" }
  end
  C e2@--> E
  warehouse e3@==> G([Ship])
  D -.-> G
  e1@{ animation: slow }
  e3@{ animation: fast }
  click E href "Markdown%20guide.md" "Opens the guide"
  click D callback "A message with the new date"
```

Hover Stock: it has a tooltip and opens another document. The connection to Ship leaves from the whole group, not from one object.

## Mind map

```mermaid
mindmap
  root((Editor))
    Write
      Visual
      Code
    Browse
      Folders
      Links
      Search
    Diagrams
      Zoom
      Connections
```

## States

```mermaid
stateDiagram-v2
  direction LR
  [*] --> Draft
  Draft --> Review : submit
  Review --> Draft : correct
  Review --> Published : approve
  Published --> [*]
```

## Entities

```mermaid
erDiagram
  direction LR
  NOTEBOOK {
    int id PK
    string name
  }
  DOCUMENT {
    int id PK
    string title
    date edited
  }
  IMAGE {
    int id PK
    string file
  }
  NOTEBOOK ||--o{ DOCUMENT : keeps
  DOCUMENT ||--o{ IMAGE : shows
```

## Classes

```mermaid
classDiagram
  direction LR
  class Block {
    +text
    +move()
  }
  class Table {
    +rows
    +columns
  }
  class Diagram {
    +type
    +expand()
  }
  Block <|-- Table
  Block <|-- Diagram
```

## Gantt

```mermaid
gantt
  dateFormat YYYY-MM-DD
  axisFormat %b %d
  section Design
  Interface :a, 2027-01-04, 8d
  Review :b, after a, 4d
  section App
  Editor :c, after b, 12d
  Tests :d, after c, 6d
```

## Pie

```mermaid
pie showData
  "Text" : 55
  "Images" : 25
  "Diagrams" : 20
```
