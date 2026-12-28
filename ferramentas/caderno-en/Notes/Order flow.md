# Order flow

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
```
