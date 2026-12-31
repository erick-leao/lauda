# Arquitetura

Onde cada coisa é feita. Para as regras de como escrever, veja [STANDARDS.md](STANDARDS.md).

## Módulos (`src/modules/`)

Da base para o topo. Cada um só usa os da última coluna, sempre pelo `index.ts`.

| Módulo | O que faz | Por onde começar | Usa |
| --- | --- | --- | --- |
| `mermaid` | Lê, muda, escreve e desenha diagramas | `domain/diagram.ts` (`parseDiagram`, `writeDiagram`), `domain/read/` e `domain/write/` (um arquivo por tipo), `domain/operations/`, `services/diagram-drawing.service.ts` | |
| `markdown` | Markdown para HTML e de volta | `domain/parse.ts`, `domain/serialize.ts`, `domain/merge.ts` | `mermaid` |
| `workspace` | A pasta aberta: lista, links, salvar, conflitos, cadernos do navegador | `stores/folder.store.ts` (disco), `stores/documents.store.ts` (o que está aberto), `services/file-tree.ts`, `services/moves.ts` e `services/relink.ts` (nomes, lugares e links) | `markdown` |
| `editor` | Texto formatado e código | `composables/useEditor.ts` (monta as partes), `stores/editor.store.ts`, `composables/useVisualDocument.ts` | `workspace`, `markdown`, `mermaid` |
| `outline` | Títulos, "Links para" e "Citado em" | `components/OutlinePanel.vue` | `editor`, `workspace`, `markdown` |
| `pdf` | Exportar para PDF | `stores/pdf.store.ts` (do nome do arquivo ao aviso), `services/sheet.service.ts` (a folha), `domain/paper.ts` | `editor`, `workspace`, `markdown`, `mermaid` |
| `search` | Busca na pasta inteira | `services/search.service.ts` | `workspace`, `markdown` |
| `mascot` | O Laudinho: desenho, cenas, falas e onde ele fica | `composables/useMascot.ts` (monta as partes), `services/character.ts` (o corpo), `services/scenes/` (uma cena por arquivo), `domain/phrases.ts` | `pdf`, `editor`, `workspace` |
| `settings` | A janela de configurações, com uma parte para cada assunto, e a troca de idioma | `views/SettingsDialog.vue` | `mascot`, `workspace` |
| `home` | Tela inicial, recentes | `views/HomeView.vue` | `settings`, `workspace` |
| `diagram` | Editor de diagramas em tela cheia | `composables/useDiagramEditor.ts` (monta as partes) | `mermaid` |

## O que é de todos (`src/`)

| Arquivo | Papel |
| --- | --- |
| `App.vue`, `VsCodeApp.vue` | Os únicos lugares que juntam os módulos: a janela do app e a aba do VS Code |
| `stores/app.store.ts` | Tema, painéis, avisos e perguntas. Um módulo pede algo a outro que não conhece deixando a intenção aqui, como `openDiagram` |
| `services/native/client.ts` | O único caminho até o Tauri. Sem o Tauri, `invoke` cai em `services/browser/commands.ts` |
| `services/browser/` | O gêmeo do Rust para a versão de navegador: IndexedDB e ZIP |
| `services/vscode/` | A conversa com a extensão do VS Code: `messages.ts` diz o que uma parte pede à outra, `client.ts` é o caminho |
| `services/storage/preferences.ts` | O que fica lembrado, em `localStorage`, na chave `lauda`; no VS Code, quem guarda é a extensão |
| `config/i18n/` | `t()` e `tn()`; o texto em português é a chave |
| `config/platform.ts` | `isBrowser`, `isVsCode`, `isMac`, atalhos |
| `assets/styles/` | `tokens.css` tem as cores de cada tema; `main.css` as dá ao Tailwind; `document.css` é a aparência do texto, e `paper.css`, o que muda nela no papel |
| `assets/example/` | O caderno de exemplo, em `pt` e `en` |

## Fluxos

**Abrir uma pasta.** `useFolderCommands` → `folder.store.open` → `workspace.service` → comando `abrir` → `workspace.mapper` troca os nomes do Rust pelos da interface → `documents.store.load`.

**Editar no Visual.** Digitação → `useVisualDocument.readBack` → `htmlToMarkdown` → `mergeEdit(original, normalizado, editado)` → `editor.store.save` (guarda o desfazer) → `folder.store.edit` → grava meio segundo depois. O desfazer é do Lauda, por documento, e não do navegador.

**Gravar.** Comando `gravar`, com a data do arquivo que vimos por último (`visto`). Se mudou, o Rust responde `mudou` e `keepBothVersions` guarda as duas versões. O arquivo é escrito ao lado e trocado de uma vez.

**Voltar para a janela.** `folder.store.refresh` lê só o que mudou no disco e não toca em nada se houver algo por salvar.

**Renomear, mover, apagar.** `useItemActions` (menu e teclado) ou `useRowDrag` (arrastar) → `planMove` diz o que muda no disco, porque um item pode ser o documento e a pasta com o nome dele → `folder.store.relocate`, na fila das gravações → comando `mover` → `relinker` acerta os links de todos os documentos → `documents.store.relocate`. Quem guarda algo por documento, como o desfazer e a rolagem, observa `documents.relocation`. Apagar segue por `folder.store.remove` → comando `apagar`.

**Diagrama.** O bloco vira figura em `parse.ts` e é desenhado por `drawDiagram`. Um clique põe `openDiagram` em `app.store`; cada mudança no editor de diagramas volta como texto por `editor.store.changeDiagram`.

**De um diagrama a outro.** O link de um objeto sai de `DiagramEditor.vue` como `follow` → `useDiagramTrail`, no módulo `editor`, acha com `diagram-places.ts` o diagrama que está no lugar apontado e troca o `openDiagram`, com o caminho percorrido em `trail`. "Criar diagrama de detalhe" monta o próximo nível do C4 em `mermaid/domain/detail.ts` e o põe no fim do documento, junto com o link, numa mudança só.

**Exportar para PDF.** `pdf.store` pergunta o lugar → `layOutSheet` monta fora da tela uma cópia do documento, sempre no tema claro, com diagramas e imagens prontos → comando `exportar_pdf` → `pdf.rs` manda o motor da janela imprimir a página num arquivo ao lado, que só então toma o lugar do antigo. Na impressão, `paper.css` esconde o app e mostra só a folha. No navegador, o gêmeo do comando abre a janela de impressão. No VS Code não há PDF.

**O Laudinho.** `MascotLayer.vue` põe na janela um SVG que o próprio `Character` escreve a cada quadro, e só enquanto algo se mexe. `useAttention` percebe o mouse, as teclas, a rolagem, as tarefas e o PDF; `useRest` faz cochilar e chama as cenas com o Lauda parado; `useGrip` o leva pela mão; `usePlacement` diz onde ele pisa, pelos elementos com `data-seat` (`bar`, `list` e `notice`). O que ele está fazendo fica em `usePresence`, e cada parte olha ali antes de agir. Ele nunca toca no documento.

**Uma cena nova.** Um arquivo em `services/scenes/`, posto em `SCENES`: um roteiro com `await`, que usa só o que está em `Show` (`stage.ts`), para poder parar em qualquer ponto, e `caught`, o que ele diz se alguém volta no meio. O `scenes.spec.ts` a confere sozinho.

**O chapéu e o apoio.** `useRest`, na volta de uma pausa, pergunta a `useHat` se está na hora (`domain/invitation.ts`) e chama a cena `busking`, de `services/hat/`. Ela continua com o mouse mexendo (`endures`) e para com uma tecla. O clique no chapéu abre a placa, `RabbitSign.vue`, que é da página e não do desenho; o botão dela chama `useSupportPage`, que abre no navegador o endereço de `config/links.ts`. Na volta, a cena é `thanking`. O canto do pé das configurações é `SupportCorner.vue`, com o `MascotWhistler`; um clique nele pede o chapéu por `showHat`, no `mascot.store`.

**Uma configuração nova.** A escolha é um `ref` em `app.store.ts`, ou no store do módulo quando só ele a usa, como a do Laudinho, guardado por `preferences.ts` → uma linha (`SettingRow`) na parte dela, em `modules/settings/components/`. Um assunto novo é mais um item em `SECTIONS`, no `SettingsDialog.vue`. No VS Code, o que é dele (idioma, tema) não aparece ali.

## A extensão do VS Code

A aba é uma página (`src/vscode.ts` → `src/boot/vscode.ts` → `VsCodeApp.vue`) com os mesmos módulos do app, sem a lista de arquivos, a busca e a tela inicial, que ali são do VS Code. O outro lado é `vscode/src/`:

| Arquivo | Papel |
| --- | --- |
| `extension.ts` | Registra o editor `lauda.editor`, os botões da aba e o ajuste de idioma |
| `session.ts` | Um documento aberto: responde aos pedidos da página e avisa o que mudou |
| `folder.ts` | Os outros arquivos do projeto, para links, imagens e "Citado em" |
| `tabs.ts` | Troca o Lauda pelo editor de texto na mesma aba, e volta ao Lauda quando o arquivo muda de nome |
| `page.ts` | O HTML da aba e a política de segurança dela |
| `text-edit.ts` | A menor mudança entre dois textos, e as quebras de linha do Windows |

- **Quem manda no texto é o VS Code.** `gravar` muda o documento dele, e não o disco; salvar, conflito com o disco e desfazer são dele. `visto` é a versão desse documento.
- **Editar.** `folder.store.edit` → meio segundo sem digitar → `gravar` → um passo no desfazer do VS Code. A primeira letra vai na hora, para a aba logo aparecer como não salva; `typing-steps.ts` cuida para esse passo não aparecer no desfazer.
- **Mudança que vem de fora** (outro editor, desfazer, Git): evento `mudou` → `joinEdits` junta com o que ainda não foi entregue.
- **Salvar.** Antes, a extensão pede com `entregar` o que falta, e a página responde `entregue`.
- `vite.vscode.config.mts` monta as duas partes em `vscode/dist/`: a página (`--mode page`) e a extensão (`--mode extension`).

## Comandos nativos

Em `src-tauri/src/main.rs`: `escolher`, `abrir`, `listar`, `ler`, `gravar`, `gravar_imagem`, `criar_pasta`, `mover`, `apagar`, `exportar_pdf`, `abrir_pdf`, `pedido`, `idioma`. Os nomes e os campos são em português, e só `workspace.service.ts`, `workspace.mapper.ts` e `pdf.service.ts` os conhecem. As respostas `existe`, `mudou`, `sumiu`, `sem lixeira` e `cancelado` são sinais para a interface, não mensagens.

Tudo o que toca em arquivo passa por `dentro()`, em `arquivos.rs`, que não deixa sair da pasta aberta. A Lixeira de cada sistema está em `lixeira.rs`; no navegador não há uma, e apagar é de vez.

## Se a estrutura mudar

Atualize juntos: `src/architecture.spec.ts` (a regra que vale), os dois READMEs e este arquivo.
