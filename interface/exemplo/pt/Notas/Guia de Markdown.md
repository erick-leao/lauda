# Guia de Markdown

Digite `#` e um espaço para criar um título. Use `-` para listas e `>` para citações. Funciona no modo visual também.

## Texto

**Negrito**, *itálico*, ~~riscado~~ e `código`.

> Uma citação ganha espaço para respirar.

> [!NOTE]
> Um aviso começa com `> [!NOTE]`. Também existem TIP, IMPORTANT, WARNING e CAUTION.

## Links entre arquivos

- Pelo caminho: [Dia 1](../Viagens/Roteiro/Dia%201.md)
- Para uma parte do documento: [onde comer em Lisboa](../Viagens/Viagem%20a%20Lisboa.md#onde-comer)
- Pelo nome, sem caminho: [[Lista de leitura]]

## Diagrama

```mermaid
sequenceDiagram
  participant V as Visual
  participant A as Arquivo .md
  participant C as Código
  V->>A: Edita o texto
  A->>C: Mostra o Markdown
  C->>A: Edita o Markdown
  A->>V: Mostra formatado
```

## Bloco de código

```js
// Cumprimenta quem abriu o caderno
function ola(nome, vezes = 1) {
  const texto = "Olá, " + nome;
  return texto.repeat(vezes);
}
```

---

Pressione Ctrl K para buscar em todos os documentos.
