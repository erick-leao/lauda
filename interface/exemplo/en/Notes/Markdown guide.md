# Markdown guide

Type `#` and a space to create a heading. Use `-` for lists and `>` for quotes. It works in the visual mode too.

## Text

**Bold**, *italic*, ~~strikethrough~~ and `code`.

> A quote gets room to breathe.

> [!NOTE]
> A callout starts with `> [!NOTE]`. There are also TIP, IMPORTANT, WARNING and CAUTION.

## Links between files

- By path: [Day 1](../Trips/Itinerary/Day%201.md)
- To a part of a document: [where to eat in Lisbon](../Trips/Trip%20to%20Lisbon.md#where-to-eat)
- By name, without a path: [[Reading list]]

## Diagram

```mermaid
sequenceDiagram
  participant V as Visual
  participant A as .md file
  participant C as Code
  V->>A: Edits the text
  A->>C: Shows the Markdown
  C->>A: Edits the Markdown
  A->>V: Shows it formatted
```

## Code block

```js
// Greets whoever opened the notebook
function hello(name, times = 1) {
  const text = "Hello, " + name;
  return text.repeat(times);
}
```

---

Press Ctrl K to search all documents.
