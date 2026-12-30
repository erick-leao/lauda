# Lauda for VS Code

*Português logo abaixo.*

Edit Markdown already formatted, side by side with the code, and draw Mermaid diagrams with the mouse. The files, the tabs, Git and saving stay with VS Code.

![Lauda in a VS Code tab: the files on the left, the Markdown code in the middle and the formatted text on the right](https://raw.githubusercontent.com/erick-leao/lauda/main/docs/en/vscode.webp)

This is the first version. Keep your files in Git, or keep a copy of them. Found a problem? Open an [issue](https://github.com/erick-leao/lauda/issues).

## How to use it

Open a `.md` file and click the Lauda icon at the top right of the tab, or right-click the file and choose **Open in Lauda**. The `</>` icon goes back to the text editor.

- **Visual, Code or Split:** edit the formatted text, the Markdown, or both at once.
- **Diagrams:** click one to expand it, then **Edit** to move, connect and create objects on the drawing itself. The result is plain Mermaid code in your file. In C4 diagrams, each object can lead to the diagram that shows it from the inside.
- **Outline:** headings, links to other documents and the documents that link to this one.
- **Tables, images, tasks, callouts, footnotes and formulas.** A pasted image is saved in your folder.

![A flowchart open for editing in a VS Code tab](https://raw.githubusercontent.com/erick-leao/lauda/main/docs/en/vscode-diagrama.webp)

Saving and undoing are those of VS Code: `Ctrl+S` or `Cmd+S`, auto save if you turned it on, and the same undo as the text editor. Lauda changes only the part of the file you edited.

To open every `.md` straight in Lauda, put this in your settings:

```json
"workbench.editorAssociations": { "*.md": "lauda.editor" }
```

When you rename or move a document, VS Code can fix the links in the other files. To have it ask you each time, set `markdown.updateLinksOnFileMove.enabled` to `prompt`.

Lauda follows the language and the light or dark theme of VS Code. To choose the language, use the `lauda.language` setting.

## Privacy

Lauda sends nothing to the internet. It only downloads images that a document itself points to on the web, to show them in the text.

---

# Lauda para o VS Code

Edite Markdown já formatado, lado a lado com o código, e desenhe diagramas Mermaid com o mouse. Os arquivos, as abas, o Git e o salvar continuam com o VS Code.

![O Lauda numa aba do VS Code: os arquivos à esquerda, o código Markdown no meio e o texto formatado à direita](https://raw.githubusercontent.com/erick-leao/lauda/main/docs/pt/vscode.webp)

Esta é a primeira versão. Mantenha os arquivos no Git ou guarde uma cópia. Achou um problema? Abra uma [issue](https://github.com/erick-leao/lauda/issues).

## Como usar

Abra um arquivo `.md` e clique no ícone do Lauda, no alto da aba, à direita, ou clique com o botão direito no arquivo e escolha **Abrir no Lauda**. O ícone `</>` volta para o editor de texto.

- **Visual, Código ou Dividido:** edite o texto formatado, o Markdown ou os dois ao mesmo tempo.
- **Diagramas:** clique em um para expandir e depois em **Editar** para mover, ligar e criar objetos no próprio desenho. O resultado é código Mermaid comum no seu arquivo. Nos diagramas C4, cada objeto pode levar ao diagrama que o mostra por dentro.
- **Sumário:** os títulos, os links para outros documentos e os documentos que apontam para este.
- **Tabelas, imagens, tarefas, avisos, notas de rodapé e fórmulas.** Uma imagem colada fica guardada na sua pasta.

Salvar e desfazer são os do VS Code: `Ctrl+S` ou `Cmd+S`, o salvamento automático, se estiver ligado, e o mesmo desfazer do editor de texto. O Lauda muda no arquivo só o trecho editado.

Para abrir todo `.md` direto no Lauda, ponha nos ajustes:

```json
"workbench.editorAssociations": { "*.md": "lauda.editor" }
```

Quando você renomeia ou move um documento, o VS Code pode acertar os links dos outros arquivos. Para ele perguntar a cada vez, ponha `prompt` em `markdown.updateLinksOnFileMove.enabled`.

O Lauda segue o idioma e o tema claro ou escuro do VS Code. Para escolher o idioma, use o ajuste `lauda.language`.

## Privacidade

O Lauda não envia nada para a internet. Só baixa as imagens que o próprio documento aponta na web, para mostrar no texto.

## License

Copyright © 2026 [Erick Leão](https://github.com/erick-leao). [GPL 3.0](https://github.com/erick-leao/lauda/blob/main/LICENSE). Source code: [github.com/erick-leao/lauda](https://github.com/erick-leao/lauda).
