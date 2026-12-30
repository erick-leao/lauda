# Lauda: guia para agentes

Leia este arquivo inteiro e, da pasta `.agent/`, só o que a tarefa pede. Não é preciso reler o projeto para começar.

O Lauda é um editor de Markdown para Windows, Mac e Linux, leve e sem instalação. A pessoa edita o texto já formatado (Visual), o código (Código) ou os dois lado a lado (Dividido), e desenha diagramas Mermaid com o mouse. Há também uma versão de navegador, em Docker, e uma extensão para o VS Code, publicada na loja dele.

Pilha: Tauri 2 e Rust na parte nativa; Vue 3, TypeScript, Pinia e Tailwind CSS 4 na interface. O dono do projeto é o Erick Leão. Converse com ele em português.

## O que abrir para cada tarefa

| Tarefa | Leia |
| --- | --- |
| Achar onde algo é feito, ou entender um fluxo | [.agent/ARCHITECTURE.md](.agent/ARCHITECTURE.md) |
| Escrever ou mudar código | [.agent/STANDARDS.md](.agent/STANDARDS.md) |
| Rodar ou criar testes | [.agent/TESTING.md](.agent/TESTING.md) |
| Lançar versão, imagem do Docker, Microsoft Store, extensão do VS Code | [.agent/RELEASE.md](.agent/RELEASE.md) |
| Mudar aparência ou comportamento, ou propor algo novo | [.agent/MEMORY.md](.agent/MEMORY.md): o que já foi decidido e por quê |
| Mexer no editor, nos diagramas, em arquivos ou no CI | [.agent/LESSONS.md](.agent/LESSONS.md): erros que já custaram caro |
| Saber o que está pronto, em andamento ou por fazer | [.agent/TRACKING.md](.agent/TRACKING.md) |
| Mudar o Markdown ou o Mermaid que o app lê | [docs/guia-para-ias.md](docs/guia-para-ias.md) |

## Mapa

| Pasta | O que tem |
| --- | --- |
| `src/modules/` | O app, uma pasta por assunto: `mermaid`, `markdown`, `workspace`, `editor`, `outline`, `pdf`, `search`, `mascot`, `settings`, `home`, `diagram` |
| `src/App.vue`, `src/VsCodeApp.vue` | Juntam os módulos na janela, ou numa aba do VS Code |
| Resto de `src/` | O que é de todos: moldura, peças comuns, tema, traduções, caminho até o Rust |
| `src-tauri/src/` | A parte nativa: comandos (`main.rs`), leitura e gravação (`arquivos.rs`), a Lixeira (`lixeira.rs`), PDF (`pdf.rs`), barra de menus do Mac (`mac.rs`) |
| `vscode/` | A extensão do VS Code: `vscode/src/` faz ali o papel do Rust |
| `testes/` | Testes que abrem o app (`app`), a página (`navegador`), a extensão (`vscode`) e o pacote da loja (`loja`) |
| `ferramentas/`, `docker/`, `.github/workflows/` | Fotos do README, pacotes da loja e do VS Code, servidor da versão de navegador, CI |

## Comandos

```sh
npm ci                  # Node 22
npx vite                # a interface em http://localhost:5180, na versão de navegador, sem precisar do Rust
npm run teste           # regras, traduções e arquitetura, em segundos: rode a cada mudança
npm run montar          # confere os tipos e monta dist/
npx prettier --check src
npm run tauri -- build --no-bundle   # o programa, em src-tauri/target/release/
npm ci --prefix vscode && npm run montar:vscode && npm run pacote:vscode   # a extensão, em saida/
```

## Regras que não se quebram

1. **Nunca perder o texto de quem usa.** Gravação só por `folder.store.ts` e `arquivos.rs` (no VS Code, `vscode/src/session.ts`), com a conferência de conflito. Nunca salve a partir de um elemento que está fora da página.
2. **Mudar no arquivo só o trecho editado.** Abrir um documento não altera nada nele; quem garante é `mergeEdit`.
3. **Os documentos são `.md` comuns.** Se algo só funciona no Lauda, a tela avisa.
4. **O app não envia nada para a internet.** Só baixa as imagens que o documento aponta. Bibliotecas e fontes vão dentro do app.
5. **Todo texto de tela passa por `t()` ou `tn()`** e tem tradução em `src/config/i18n/en.json`.
6. **Comando novo no Rust tem um gêmeo** em `src/services/browser/commands.ts` e, se a extensão do VS Code também precisa dele, em `vscode/src/session.ts`.
7. **Módulo só usa os que estão abaixo dele, pelo `index.ts`.** O `src/architecture.spec.ts` confere.
8. **Biblioteca nova** precisa ser compatível com a GPL 3.0 e entrar em `LICENCAS-DE-TERCEIROS.md`.
9. **Publicar é decisão do Erick:** versão, imagem do Docker, envio para a loja e extensão no Marketplace.
10. **O repositório é público.** Nada de senha, dado pessoal ou caminho do computador de alguém, nem nestes arquivos.

## Antes de terminar

- `npm run teste`, `npm run montar` e `npx prettier --check src` passam. Se mexeu no editor, nos diagramas ou em arquivos, rode também os testes do app aberto.
- Mudou o que o app faz: atualize `README.md` e `README.pt-BR.md`, os dois juntos.
- Atualize a pasta `.agent/` **no mesmo pull request**, só no que mudou:
  - `TRACKING.md`: o que ficou pronto, o que começou, o que apareceu para fazer.
  - `MEMORY.md`: uma decisão do Erick, com data e motivo.
  - `LESSONS.md`: um erro que outro agente repetiria.
  - `ARCHITECTURE.md`: um módulo, fluxo ou arquivo central novo, movido ou apagado.
- Se um destes arquivos discordar do código, vale o código: corrija o arquivo.
