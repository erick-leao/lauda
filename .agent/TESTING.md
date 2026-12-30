# Testes

| Comando | O que confere | Quando rodar |
| --- | --- | --- |
| `npm run teste` | Regras de Markdown, diagramas, salvar, conflitos, traduções e arquitetura | A cada mudança; leva segundos |
| `npx vitest run src/modules/markdown` | Só uma pasta | Enquanto corrige |
| `npm run montar` | Tipos (`vue-tsc`) e a montagem | Antes de cada commit |
| `npx prettier --check src` | Formato. O CI não confere | Antes de cada commit |
| `npm run montar && cargo test --manifest-path src-tauri/Cargo.toml` | Leitura e gravação no disco | Mudou algo em `src-tauri/` |
| `npm run teste:app` | O app aberto, com teclado e mouse | Mudou editor, listas, diagramas, arquivos ou idioma |
| `npm run teste:navegador` | A versão de navegador: abre um ZIP, edita, baixa e confere; as linhas animadas dos diagramas; e o Laudinho com o Lauda parado e o chapéu dele, com o relógio adiantado | Mudou `src/services/browser/`, o Docker, a animação dos diagramas ou o Laudinho |
| `npm run teste:vscode` | A extensão num VS Code de verdade | Mudou `vscode/`, `src/services/vscode/`, salvar, desfazer ou colar |

Se um teste falhar, rode só ele até passar. Nunca pule nem apague um teste para o CI ficar verde.

## O app aberto (`testes/app/`)

- Monte antes: `npm run tauri -- build --no-bundle`.
- **Linux:** precisa de `libwebkit2gtk-4.1-dev`, `librsvg2-dev`, `webkit2gtk-driver`, `xvfb` e `openbox`, o gerenciador de janelas com que `janela.js` maximiza.
- **Mac:** monte com `npm run tauri -- build --bundles app --features teste`.
- **Windows:** monte com `npm run tauri -- build --no-bundle --config src-tauri/tauri.teste-windows.json`.
- As montagens do Mac e do Windows acima são só para teste e nunca vão para as pessoas.
- Só um arquivo: `node -e "require('./testes/app/listas.js')().then(r => process.exit(r ? 1 : 0))"`.
- `LAUDA` aponta para outro programa montado, e `FOTOS`, para onde vão as fotos (padrão: `testes/app/fotos`).
- `ponte.js` dá aos testes os nomes `__app` e `__dg`, a partir dos stores. O app não leva nada feito só para teste. Renomeou algo num store? Confira a ponte.
- Um arquivo novo entra na lista de `tudo.js`.

## A versão de navegador (`testes/navegador/`)

- Sirva a página: `docker compose up -d`, ou `npm run montar && npx vite preview --port 8080`.
- `npx playwright install chromium`, uma vez. `NAVEGADOR` escolhe `chromium`, `firefox` ou `webkit`; `LAUDA_URL` troca o endereço.
- Teste também pelo endereço IP, e não só por `localhost`: em HTTP comum o navegador nega algumas funções.

## A extensão do VS Code (`testes/vscode/`)

- Monte antes: `npm ci --prefix vscode`, uma vez, e depois `npm run montar:vscode && npm run pacote:vscode`. O teste instala o pacote num VS Code separado, com outra pasta de dados.
- `VSCODE` é o comando `code` (padrão: o do sistema), e `PORTA`, a de depuração. No Linux sem tela, use `xvfb-run -a -s "-screen 0 1440x960x24"`: na tela padrão, menor, quatro passos falham sem que haja erro.
- Só uma parte: `npm run teste:vscode -- arquivos`. Com portas diferentes, dá para rodar as partes ao mesmo tempo.
- As abas escondidas continuam carregadas. Use `lauda()`, do `driver.js`, que devolve a que está na tela.

## Onde pôr um teste novo

- Regra pura, conversão ou store: `.spec.ts` ao lado do arquivo, com o nome em português dizendo o que deve acontecer.
- Seleção, cursor, `contenteditable`, medidas ou rolagem: `testes/app/`. O `happy-dom` do vitest não imita isso.
- Corrigiu um erro? Primeiro o teste que falha, depois a correção.

## CI

- **Testar:** em todo pull request e na `main`, nos três sistemas, mais a imagem do Docker em três navegadores e a extensão no VS Code mais novo, no Linux.
- **Loja:** quando o pacote da Microsoft Store muda, ou à mão.
- Num branch `testes-*`, ou rodando o "Testar" à mão, as fotos e o PDF do teste também saem no log, em base64.
- "Not acquired by Runner" num job do Mac é falta de máquina no GitHub: rode de novo só o que falhou.
