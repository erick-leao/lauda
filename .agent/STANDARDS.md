# Padrões

Como o código deste projeto é escrito. O que tem ✓ é conferido por `npm run teste`, `npm run montar` ou pelo Prettier.

## Pastas

O código é dividido por assunto, não por tipo de arquivo. Dentro de um módulo, cada camada só conhece as que vêm antes dela ✓:

`types` → `domain` → `services` → `stores` → `composables` → `components` → `views`

| Pasta | O que vai nela |
| --- | --- |
| `types` | O formato dos dados |
| `domain` | Regras puras: sem Vue, sem tela, sem arquivos |
| `services` | Arquivos, navegador, bibliotecas e o que mexe no DOM |
| `stores` | O estado, em Pinia |
| `composables` | O que a tela faz |
| `components`, `views` | O que a tela mostra |
| `index.ts` | O que os outros módulos podem usar. Obrigatório ✓ |

- Crie só as pastas de que o módulo precisa.
- Um componente vai para `src/components/shared/` quando mais de um módulo o usa. Até lá, mora no módulo que o criou.
- Dois módulos precisam um do outro? A parte comum desce para um módulo abaixo dos dois. Se é só um pedido, vira intenção em `app.store.ts`.
- O que é de todos não importa módulo nenhum; só o `App.vue` junta ✓.
- Só `src/services/native/` fala com o Tauri, e nenhum `.vue` importa dele ✓.
- Use `@/` para sair do módulo e caminho relativo dentro dele.

Para criar um módulo, vá de dentro para fora: tipos, regras, serviços, store, composables, telas, `index.ts`. Depois o acrescente em `MODULES`, no `src/architecture.spec.ts`, e nos READMEs.

## Nomes

| Arquivo | Nome |
| --- | --- |
| Pasta de módulo, arquivos `.ts` | `kebab-case` |
| Componente, view | `PascalCase.vue` ✓ |
| Composable | `useNome.ts` ✓ |
| Store | `nome.store.ts`, com `useNomeStore` ✓ |
| Acesso a arquivos ou biblioteca | `nome.service.ts` |
| Conversão de formato | `nome.mapper.ts` |
| Tipos | `nome.types.ts` |
| Teste | `arquivo.spec.ts`, ao lado do que ele testa |

- **Nomes no código em inglês; comentários, textos de tela e nomes dos testes em português.** O Rust e os scripts de `testes/` e `ferramentas/` usam português também nos nomes. O `vscode/src/` segue a interface: nomes em inglês, e em português só os pedidos que ele divide com o Rust.
- Booleano começa com `is`, `has`, `can` ou `shows`.
- Sem abreviação. Um nome comprido e claro vale mais que um curto com comentário.

## TypeScript e Vue

- `strict`, sem variável ou parâmetro sobrando ✓. Evite `any`.
- Componentes com `<script setup lang="ts">` ✓. O `.vue` só mostra: cálculo e fluxo ficam fora dele.
- Um editor grande é montado por um composable que cria as partes e as entrega com `provide` (`useEditor`, `useDiagramEditor`). Uma parte nova recebe as outras por parâmetro.
- Prettier: sem ponto e vírgula, aspas simples, 120 colunas ✓. Para arrumar: `npm run formatar`.
- Comentário explica o motivo ou a armadilha, não o que a linha faz. Cada arquivo com um papel próprio começa com uma linha dizendo qual é.

## Aparência

- Tailwind só com as cores, letras e sombras do Lauda, declaradas em `src/assets/styles/main.css`. Cor nova entra em `tokens.css`, nos dois temas.
- O Tailwind entra sem o Preflight: os estilos do navegador continuam valendo no documento.
- Use as variantes `mac:` e `web:` para o que muda em cada lugar.
- Ícones são traços num quadro de 20 por 20, em `src/config/icons.ts`, mostrados por `AppIcon.vue`.
- Confira sempre: claro e escuro, janela estreita (420 pontos), teclado e nome para leitor de tela (`aria-label`).
- Antes de mudar o visual, leia as decisões em [MEMORY.md](MEMORY.md).

## Textos

- Escreva em português dentro de `t('…')`, com o texto literal: o teste de tradução lê o código-fonte e não enxerga variável.
- Para quantidades, `tn(n, '{0} arquivo', '{0} arquivos')`. Para separar dois sentidos, `t('Linha§tabela')`.
- Ponha a tradução em `src/config/i18n/en.json`. O teste acusa o que falta e o que sobrou ✓.
- As mensagens de erro do Rust (`Err("…")`) e do navegador e do VS Code (`new CommandError('…')`) também precisam de tradução ✓.
- Frase curta e direta, sem jargão. O aviso diz o que aconteceu e o que foi feito: "“X” mudou fora do Lauda. Guardei a sua versão em “Y”."

## Rust

- Regra de arquivo fica em `arquivos.rs`, com teste no fim do arquivo. `main.rs` só recebe o comando e chama.
- Caminho vindo da interface passa por `dentro()`.
- Comando novo: registre em `generate_handler!`, crie o gêmeo em `src/services/browser/commands.ts`, com as mesmas respostas e recusas, e chame os dois por um `service`.

## Git e pull requests

- Trabalhe num branch e abra pull request para `main`. Um assunto por pull request.
- Título e texto em português, dizendo o que muda para quem usa e como foi conferido.
- Se mudou a tela, ponha uma foto tirada do app montado agora.
- Quem faz o merge é o Erick. Depois dele, espere o "Testar" da `main` terminar, inclusive no Mac.
