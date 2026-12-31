# Lições: erros que já custaram caro

Leia a parte em que você vai mexer. Cada linha diz a armadilha e o que fazer.

**Como manter:** entra o que outro agente erraria de novo e que o código sozinho não conta. Uma ou duas frases, com o arquivo onde a solução mora. Tire a linha quando a causa deixar de existir.

## Editor e `contenteditable`

- **Um elemento fora da página lê como vazio, e salvar dele apaga o arquivo.** Já aconteceu ao criar uma lista. Toda leitura do Visual passa por `readBack`, em `useVisualDocument.ts`, que confere `isConnected`.
- **WebKit (Linux e Mac) e Chromium (Windows) fazem coisas diferentes no mesmo `execCommand`.** Títulos, citações e listas têm código próprio em `block-format.ts` e `lists.ts`. Teste nos dois motores.
- **No WebKit, pôr o foco num botão tira o cursor do texto, e devolver o foco ao texto o põe no começo.** Guarde a seleção e reponha, como em `SettingsDialog.vue`.
- **Comando de lista leva o cursor embora.** Envolva com `keepCaretInText` e arrume com `tidyLists`.
- **O navegador joga fora os comentários escondidos ao juntar parágrafos.** Guarde e reponha com `holdComments`, em `hidden-comments.ts`.
- **No Mac, o sistema troca `--` por travessão e as aspas retas por curvas.** `digitacao()`, em `mac.rs`, desliga isso.

## Diagramas

- **No WebKit, `getScreenCTM()` ignora a escala do CSS**, e os objetos pulam ao arrastar com zoom. Use `matrixBetween` e `screenToLocal`, em `mermaid/services/drawing/geometry.ts`.
- **Erro que só aparece no Linux provavelmente existe no Mac também:** é o mesmo motor.
- **O WebKit do macOS 13 não tem `Object.groupBy`**, que o Mermaid usa. Está em `src/boot/polyfills.ts`.
- **O Mermaid põe na página figuras com `id` terminado em `-database`, `-computer` e `-clock`,** e um objeto do C4 com esse nome era confundido com elas. Procure sempre por `g.node`, como em `drawing-map.ts`.
- **O analisador do C4 aceita menos do que parece:** um limite vazio (`{ }`), uma ligação com um nome que não existe ou `click` derrubam o desenho inteiro; `Rel` sem texto some calado; `UpdateLayoutConfig` olha a ordem dos valores e ignora os nomes. `removeEmptyGroups`, em `operations/groups.ts`, tira os limites que ficam vazios.
- **Um objeto do C4 não pode ser escrito duas vezes.** Mudar de grupo é levar a linha dele junto, e não escrever outra, como no fluxograma (`moveToGroup`).
- **Animação que para no Windows, no VS Code e na web ao mesmo tempo, e anda no Linux, é o ajuste do sistema:** com os efeitos de animação desligados, o Chromium responde `prefers-reduced-motion: reduce`. O Mermaid também põe no desenho uma regra com ele, que `finish.ts` tira. O `testes/navegador/animacao.js` confere com o ajuste ligado e desligado.
- **Desenho que chega atrasado troca o mais novo.** Antes de mostrar, confira se ele ainda é o pedido atual, como em `drawFigure`.

## Arquivos

- **O arquivo pode mudar fora do Lauda a qualquer hora.** Grave sempre com a data vista por último e trate `mudou` e `existe`.
- **O Finder grava "é" como duas letras.** Caminho que vem do Rust passa por `normalizePath`, em `workspace.mapper.ts`.
- **Arquivo que não está em UTF-8 abre só para leitura.** Gravar estragaria os acentos.
- **As chaves de `preferences.ts` (`rec`, `look`, `volta`…) já estão nos computadores das pessoas.** Não renomeie.
- **Mudou um documento de lugar? Tudo o que é guardado por caminho precisa ir junto:** o que falta salvar, o desfazer, a rolagem, os recentes. Observe `documents.relocation` em vez de guardar o caminho antigo.
- **O Shell do Windows não entende caminhos que começam com `\\?\`,** que é o que `canonicalize` devolve. Passe por `dunce::simplified`, como em `lixeira.rs`.

## PDF e impressão

- **Sombra, degradê e `filter` viram foto dentro do PDF**, em baixa resolução. Em `paper.css`, contorno é `border`, e os diagramas ficam sem sombra e sem a grade de pontos.
- **Um diagrama igual ao da tela perde as setas na impressão:** as pontas são achadas pelo `id`, e o primeiro com aquele `id` está escondido. Por isso a folha pede o desenho com `isForPaper`.
- **O WebKit não conhece `break-after: avoid`.** O título leva um espaço invisível que não pode ser cortado e, antes de uma figura, vai no mesmo grupo que ela (`keepWithNext`).
- **No GTK, a impressora que grava em arquivo tem o nome traduzido.** `pdf.rs` pega o nome no idioma do sistema.
- **No Mac, `runOperation` grava páginas em branco, e a impressão sem o tamanho da folha derruba o app.** O jeito certo está em `pdf.rs`.
- **Uma impressão que falha no Mac mostra um aviso do próprio sistema, e a janela do Lauda perde o teclado.** Por isso `trocar_pronto` confere antes se dá para gravar ali.
- **No Windows e no Mac, a impressão corta o último pixel da direita.** A folha tem uma folga de 2px, ou o contorno das figuras some.
- **Links clicáveis dependem do motor:** o do Windows grava todos, o do Mac não grava os de dentro dos diagramas, e o do Linux não grava nenhum.

## Versão de navegador

- **HTTP comum fora do `localhost` não é um contexto seguro:** faltam OPFS, a área de transferência e outras funções. Teste pelo endereço IP.
- **O Safari em janela privada recusa `Blob` no IndexedDB.** Guarde `ArrayBuffer`.

## Extensão do VS Code

- **Colar chega de dentro de um `execCommand` do próprio VS Code, e o Chromium ignora um `execCommand` dentro de outro.** Nada era colado, e só no VS Code de verdade. `whenAllowed`, em `usePasteAndDrop.ts`, espera o de fora terminar.
- **Cada `applyEdit` é um passo no desfazer.** Entregar letra por letra faria o Ctrl+Z voltar uma letra de cada vez; por isso a entrega espera uma pausa.
- **`mergeEdit` serve para levar a edição do Visual ao arquivo, e não para juntar duas pessoas escrevendo:** uma linha nova ao lado de outra mudada sumia. Para isso existe `joinEdits`, em `merge.ts`.
- **Tecla que o Lauda já tratou chega também ao VS Code**, e o Ctrl+B punha negrito e fechava a lista de arquivos. `boot/vscode.ts` segura as que têm `defaultPrevented`.
- **Ao renomear ou mover um arquivo, o VS Code o reabre no editor de texto.** `stayAfterRename`, em `tabs.ts`, devolve a aba ao Lauda. Os links dos outros documentos são com o VS Code, no ajuste `markdown.updateLinksOnFileMove.enabled`.
- **Fechar uma de duas abas do mesmo arquivo com texto por salvar abre a pergunta de salvar,** mesmo com a outra aberta. Para trocar de editor, use `switchEditor`, em `tabs.ts`.
- **O VS Code põe estilos dele na página** (`_defaultStyles`), que mudam o texto do documento. `boot/vscode.ts` os tira.
- **`update.code.visualstudio.com` pode estar bloqueado** onde o agente roda. O mesmo VS Code está em `packages.microsoft.com`, num `.deb` que basta extrair.

## Ferramentas e versões

- **No Playwright, `clock.fastForward` dá um quadro só por salto,** e uma animação que anda por quadro fica no meio do caminho. Antes de conferir que algo parou, use `clock.runFor` por alguns segundos.
- **O TypeScript fica na 6.x:** o `vue-tsc` 3.4.5 não roda com a 7 (conferido em 2026-12-29).
- **As máquinas do Windows e do Mac no CI têm os efeitos de animação desligados**, e nelas o Laudinho começa no movimento Suave. Um teste do app não pode contar com cenas nem pulos sozinhos. No Linux, reproduza com `gtk-enable-animations=0` em `gtk-3.0/settings.ini`, numa pasta apontada por `XDG_CONFIG_HOME`.
- **O repositório usa SHA-256 no Git.** Clone a partir dele; um `git init` comum cria um repositório que não consegue enviar. No CI, use `actions/checkout@v7`.
- **Não há WebDriver para a janela do Mac.** Os testes usam o app montado com `--features teste`, que nunca vai para as pessoas.
- **No Mac, a tecla End não leva o cursor ao fim da linha.** Num teste, clique depois da última letra.
- **Teste que espera algo chegar ao arquivo usa `testes/app/ate.js`:** `await ate(() => /texto/.test(rd('nota.md')))`. Existir o arquivo não basta, porque o texto novo pode chegar depois.
- **O que os testes do app recebem vem de dois lugares:** `driver.js` no Linux e `conversa.js` no Windows e no Mac. Função nova só em um deles passa aqui e quebra lá.
- **Como administrador, o WebView2 ignora a porta de depuração dada por variável de ambiente.** Por isso existe `tauri.teste-windows.json`.
- **No Windows e no Mac, os dados do app passam de um teste de `testes/app` para o outro;** no Linux, cada um começa do zero. Um documento chamado "Sistema", deixado nos recentes, fez o teste de idioma falhar só lá. O teste que depende dos dados limpa os que usa.
- **Um teste que lê o arquivo logo depois de uma espera fixa falha quando o disco está lento**, sobretudo no Windows do GitHub. Espere o arquivo aparecer, como o `gravou` de `testes/app/pastas.js`.
- **A tela do Windows do GitHub tem 1024 pontos de largura,** e a janela do Lauda já nasce ocupando toda ela. Um teste não pode contar com a janela crescer: `testes/app/janela.js` pergunta ao sistema se ela está maximizada.
- **O programa do Windows montado no Linux precisa do `WebView2Loader.dll` ao lado.** O montado no GitHub é um arquivo só.

## Processo

- **Pull request verde não garante a `main` verde.** O job do Mac pode falhar depois do merge; espere ele terminar.
- **Foto tirada de um app velho engana.** Monte de novo antes de fotografar.
