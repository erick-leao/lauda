<p align="center"><img src="src-tauri/icons/icon.png" width="112" alt=""></p>
<h1 align="center">Lauda</h1>
<p align="center">A light, elegant Markdown editor for Windows, Mac and Linux. No installation needed.</p>
<p align="center"><b>English</b> · <a href="README.pt-BR.md">Português</a></p>

<img src="docs/en/geral.webp" alt="Lauda with a folder open: file list on the left, the formatted document in the middle, and the outline and links on the right">

## Download

| System | File |
| --- | --- |
| Windows 10 or 11 | [Lauda-windows.exe](https://github.com/erick-leao/lauda/releases/latest/download/Lauda-windows.exe) |
| Mac (macOS 13 or newer, Apple or Intel) | [Lauda-mac.dmg](https://github.com/erick-leao/lauda/releases/latest/download/Lauda-mac.dmg) |
| Linux, no installation | [Lauda-linux.AppImage](https://github.com/erick-leao/lauda/releases/latest/download/Lauda-linux.AppImage) |
| Ubuntu 22.04, Debian 12 or newer | [Lauda-linux.deb](https://github.com/erick-leao/lauda/releases/latest/download/Lauda-linux.deb) |

Lauda is still new. It is worth keeping a copy of your folder. See [what is new in each version](https://github.com/erick-leao/lauda/releases).

Lauda is not signed yet, so the system shows a warning the first time you open it:

- **Windows:** the browser may hold the download because the file is new. In the list of downloads, choose to keep it. When opening it, click **More info**, then **Run anyway**.
- **Mac:** drag Lauda to Applications and open it. After the warning, go to **System Settings**, **Privacy & Security**, and click **Open Anyway**.
- **Linux:** the AppImage must be allowed to run: `chmod +x Lauda-linux.AppImage`.

## What it looks like

<table>
<tr>
<td width="50%" valign="top"><img src="docs/en/tabela.webp" alt="Tables"><br><b>Tables</b><br>Hover a table to insert or remove rows and columns.</td>
<td width="50%" valign="top"><img src="docs/en/tarefas.webp" alt="Task lists"><br><b>Task lists</b><br>Click a box to check it, right in the text.</td>
</tr>
<tr>
<td width="50%" valign="top"><img src="docs/en/codigo.webp" alt="Code blocks"><br><b>Code blocks</b><br>Colors by language, and a button to copy.</td>
<td width="50%" valign="top"><img src="docs/en/imagem.webp" alt="Images"><br><b>Images</b><br>Paste or drop a picture and it is saved in your folder.</td>
</tr>
<tr>
<td width="50%" valign="top"><img src="docs/en/desenho.webp" alt="Mermaid diagrams"><br><b>Mermaid diagrams</b><br>Drawn inside the document. Click one to expand it.</td>
<td width="50%" valign="top"><img src="docs/en/formulas.webp" alt="Formulas and more"><br><b>Formulas and more</b><br>LaTeX, highlights, keys, footnotes, callouts and collapsible sections.</td>
</tr>
</table>

### Text and code side by side

Edit the formatted text, the Markdown code, or both at once.

<img src="docs/en/dividido.webp" alt="Text and code side by side">

### Diagrams edited on the drawing itself

Drag to connect, change shapes, group objects. The result is plain Mermaid code in your file.

<img src="docs/en/diagrama.webp" alt="Diagrams edited on the drawing itself">

In C4 diagrams, click an object to go into it. The path at the top brings you back.

<img src="docs/en/c4.webp" alt="The containers of a system in a C4 diagram, with the path that led there at the top">

### Dark theme

Light and dark, with three reading styles.

<img src="docs/en/escuro.webp" alt="Dark theme">

### Laudinho

The mascot that keeps you company while you write. You choose how he looks and where he stays, or turn him off.

<img src="docs/en/laudinho.webp" alt="Laudinho on top of the format bar, talking in a balloon">

## What it does

- Edits the text already formatted, straight in the code, or with both side by side.
- Opens a whole folder, with links between documents, search, outline and backlinks.
- Rename, move and delete from the list: drag a document to another folder and links and images keep working. What you delete goes to the Trash.
- A folder's name opens its page: `folder/index.md`, `folder/folder.md` or `folder.md` next to it.
- Saves by itself and changes only the part of the file you edited. If the file was changed by another program, it keeps both versions.
- Tables, images, task lists, callouts, footnotes, LaTeX formulas and collapsible sections.
- Mermaid diagrams edited on the drawing itself: drag to connect, change shapes, group.
- C4 diagrams to show a system in levels: click an object to see it from the inside, from the context to the containers, the components and the classes, and use the path at the top to come back.
- Exports to PDF with the look of the reading view: diagrams that stay sharp at any zoom, text you can copy, and page breaks where you put them. In the browser version, through the print window.
- Light and dark themes and three reading styles.
- In English and Portuguese. It follows the language of your computer, and you can change it on the home screen or in the settings.
- Settings in a single window, from the gear or with `Ctrl ,`: language, theme, reading, the animation of diagram lines, and Laudinho.
- Laudinho, the mascot, keeps you company on top of the format bar: he follows the mouse and the cursor, types along with you, and gets up to something when Lauda sits idle. Grab his hand to leave him anywhere on the screen. In the settings you choose the version, the size, the place and how much he moves and talks, or turn him off.
- Now and then, when you come back from a break, Laudinho takes off his hat and shows what is in it: an invitation to [support Lauda](docs/support.md). It happens every three months at most, goes away with the first key you type, and can be turned off in the settings.

Your documents stay in your folder, as plain `.md` files. Lauda sends nothing to the internet; it only downloads images that a document itself points to on the web, to show them in the text. See [Privacy](PRIVACY.md).

## In the browser, with Docker

Anyone can put Lauda on a server, or on their own computer, and use it in the browser:

```sh
docker run -d -p 8080:8080 --restart unless-stopped ghcr.io/erick-leao/lauda
```

Open <http://localhost:8080>, choose a ZIP with your files, edit, and download everything back in a ZIP. What Lauda does not show, such as other files, dates and empty folders, comes back as it was.

The server only delivers the page: there are no accounts, and your files never reach it. They stay in the browser you are using, even if you close the page, until you delete them there. A browser can clear what it stores, so download the ZIP when you finish.

It works over plain HTTP. To offer it on the internet, put it behind a proxy with HTTPS, such as Caddy or Traefik. To build the image from the source, clone the repository and run `docker compose up -d`.

## In VS Code

<img src="docs/en/vscode.webp" alt="Lauda in a VS Code tab: the files on the left, the Markdown code in the middle and the formatted text on the right">

Lauda also works as a VS Code extension. The files, the tabs, saving and undoing stay with VS Code, and Lauda brings the formatted text, the code side by side, the outline and the diagrams.

**[Install it from the Marketplace](https://marketplace.visualstudio.com/items?itemName=liontech.lauda)**, or search for `liontech.lauda` in the Extensions view. Then open a `.md` file and click the Lauda icon at the top right of the tab. See the [extension page](vscode/README.md) for the settings.

Without the Marketplace, download [`Lauda-vscode.vsix`](https://github.com/erick-leao/lauda/releases/latest/download/Lauda-vscode.vsix) from the latest release. In the Extensions view, click **···**, choose **Install from VSIX…** and pick the file. A double click does not work: on Windows it opens the installer of Visual Studio, another program.

## Running from source

You need [Node 22](https://nodejs.org), [Rust](https://rustup.rs) and the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/).

```sh
npm install
npm run tauri -- build --no-bundle
```

The program is written to `src-tauri/target/release/`. On a Mac, replace `--no-bundle` with `--bundles app` to build `Lauda.app`. It uses the browser engine that comes with the system: WebView2 on Windows, WebKit on Mac (macOS 13 or newer) and WebKitGTK 4.1 on Linux.

The VS Code extension needs only Node. It is written to `saida/`:

```sh
npm ci && npm ci --prefix vscode
npm run montar:vscode && npm run pacote:vscode
```

## Tests

```sh
npm run teste                                        # the rules: Markdown, diagrams, saving, conflicts, translations
npm run montar && cargo test --manifest-path src-tauri/Cargo.toml   # reading and writing files
npm run teste:app                                    # opens the app and really uses it
npm run teste:navegador                              # the same for the browser version, already open at localhost:8080
npm run teste:vscode                                 # the same for the VS Code extension, with its package already built
```

`teste:app` opens the app and uses the keyboard and the mouse. On Linux it needs `webkit2gtk-driver`, `xvfb` and `openbox`. On a Mac, first build with `npm run tauri -- build --bundles app --features teste`; on Windows, with `npm run tauri -- build --no-bundle --config src-tauri/tauri.teste-windows.json`. Those builds are only for testing. `teste:navegador` uses Playwright: run `npx playwright install chromium` once. `teste:vscode` opens a separate VS Code, without touching yours; `VSCODE` points to another `code` command.

## How the code is organized

The interface is made with [Vue](https://vuejs.org) (Composition API), TypeScript and [Tailwind CSS](https://tailwindcss.com). The names in the code are in English; the comments and the texts of the app are in Portuguese.

| Folder | What is in it |
| --- | --- |
| `src/modules` | The app, one folder per subject (below) |
| `src/App.vue`, `src/VsCodeApp.vue` | Put the modules together in the window, or in a VS Code tab |
| `src/layouts`, `src/components`, `src/composables`, `src/stores`, `src/services`, `src/config`, `src/utils`, `src/types` | What every module can use: the window frame, shared pieces, the theme, the translations and the way to the native part |
| `src/assets` | The styles and the sample notebook, in each language |
| `src-tauri` | The native part: opens, lists, writes and moves files (`arquivos.rs`), each system's Trash (`lixeira.rs`), writes PDF (`pdf.rs`) and the Mac menu bar (`mac.rs`) |
| `docker`, `Dockerfile`, `compose.yaml` | The browser version, served over HTTP. There, `src/services/browser` does the work of the native part, with the files kept in the browser |
| `vscode` | The VS Code extension. There, `vscode/src` does the work of the native part, and the text belongs to VS Code |
| `testes/app`, `testes/navegador`, `testes/vscode` | The tests that open the app, the page or VS Code, and use it |
| `ferramentas` | `fotos.js` and `fotos-vscode.js` take the pictures on this page, `loja.js` builds the Microsoft Store package from `src-tauri/loja`, and `vscode.js` builds the extension package |

| Module | What it does | Uses |
| --- | --- | --- |
| `mermaid` | Reads, changes, writes and draws diagrams | |
| `markdown` | Turns Markdown into formatted text and back, changing only the edited part | `mermaid` |
| `workspace` | The open folder: list of files, links between them, renaming, moving and deleting, saving and conflicts | `markdown` |
| `editor` | The text editor, formatted and in code | `workspace`, `markdown`, `mermaid` |
| `outline` | The panel with headings and links | `editor`, `workspace`, `markdown` |
| `pdf` | Export the document to PDF | `editor`, `workspace`, `markdown`, `mermaid` |
| `search` | Search in the whole folder | `workspace`, `markdown` |
| `mascot` | Laudinho: the drawing, the scenes and what he says | `pdf`, `editor`, `workspace` |
| `settings` | The settings window | `mascot`, `workspace` |
| `home` | The home screen | `settings`, `workspace` |
| `diagram` | The diagram editor | `mermaid` |

Inside a module, the screen and the logic are apart:

| Folder | What is in it |
| --- | --- |
| `types` | The shapes of the data |
| `domain` | Rules that do not know the screen nor the computer |
| `services` | Files, browser and libraries |
| `stores` | The state, in [Pinia](https://pinia.vuejs.org) |
| `composables` | What the screen does |
| `components`, `views` | What the screen shows, in `.vue` files |
| `index.ts` | What the other modules can use |

Each folder only knows the ones above it in the table, and a module only uses the ones listed for it, always through its `index.ts`. `src/architecture.spec.ts` checks these rules in `npm run teste`. A test file (`.spec.ts`) lives next to what it tests.

## Translating

The texts in the code are in Portuguese, and each file in `src/config/i18n` maps them to another language. To add one, copy `en.json` with the code of the language (`es.json`, for example), change `_nome` (its name) and `_local`, translate the values and add it to the list in `index.ts`. `npm run teste` points out anything missing.

## Libraries

[Tauri](https://tauri.app), [Mermaid](https://mermaid.js.org), [KaTeX](https://katex.org), [Vue](https://vuejs.org), [Pinia](https://pinia.vuejs.org), [Tailwind CSS](https://tailwindcss.com) and [zip.js](https://gildas-lormeau.github.io/zip.js/). Fonts: Newsreader, Inter, JetBrains Mono and STIX Two Math. Their licenses are in [LICENCAS-DE-TERCEIROS.md](LICENCAS-DE-TERCEIROS.md).

## Support

Lauda is free for everyone. If it helps you, see [how to support it](docs/support.md): on GitHub Sponsors, with Pix, or without spending anything.

## License

Copyright © 2026 [Erick Leão](https://github.com/erick-leao). Lauda is free software under the [GPL 3.0](LICENSE): you can use, study, change and share it. Anyone who distributes a modified version must provide its source code under the same license. The program comes with no warranty.
