# Andamento

O retrato do projeto hoje. O histórico detalhado está nos [pull requests](https://github.com/erick-leao/lauda/pulls?q=is%3Apr).

**Como manter:** uma linha por item, mudada no mesmo pull request que muda o app. Terminou, vai para "Pronto" com o número do pull request; a cada versão, junte as linhas dela numa só. Antes de começar algo, veja também os pull requests abertos.

## Em andamento

Nada no momento.

## Por fazer

- Extensão do VS Code: experimentar no Mac e com a pasta em outro computador (SSH, WSL); levar para lá o PDF, que hoje só existe no app; publicar também no Open VSX, para Cursor e VSCodium.
- Enviar o app para a Microsoft Store. O pacote está pronto e testado (#6); o envio é do Erick.
- Imprimir direto do programa. A folha do PDF já serve; falta mandar para a impressora. Na versão de navegador já funciona.
- Abrir `.md` direto do sistema no Windows (fora da loja) e no Linux. No Mac e no pacote da loja já funciona.
- No Mac, as configurações também na barra de menus, como "Ajustes…". A engrenagem e o `⌘,` já funcionam.
- Laudinho: decidir se ele vai também para a extensão do VS Code.
- Apoio: pôr a chave Pix, com o código QR, em `docs/apoiar.md` e `docs/support.md`, e conferir se o GitHub Sponsors já está aberto. As duas coisas dependem do Erick. Ao enviar a próxima versão à Microsoft Store, contar que o app tem um botão de doação que abre o navegador.
- Assinatura digital no Mac, que hoje mostra aviso de desenvolvedor desconhecido. A da Apple é paga.

## Limites conhecidos

Markdown que o Lauda ainda mostra como texto comum (conferido em 2026-12-29). O arquivo não se perde, só não aparece formatado:

- `_itálico_` e `__negrito__`. Com asteriscos funciona.
- Tabela sem as barras nas pontas, cerca de código com `~~~` e código por recuo.
- Endereço solto, `<https://…>` e link por referência (`[a][1]`).
- Parágrafo ou bloco de código dentro de um item de lista.
- Itens numerados separados por linha em branco: cada um recomeça do 1.
- Título sublinhado com `===` e a barra invertida para escapar.

Ao resolver um destes, atualize também o [guia para IAs](../docs/guia-para-ias.md), que ensina a evitá-los.

## Pronto

- **Depois da 0.3.0, ainda não lançado:** o Laudinho, o mascote, com duas versões, cenas, falas e uma parte dele nas configurações (#25); o chapéu dele e o canto de apoio no pé das configurações (#26).
- **0.3.0 (2026-12-30):** diagramas C4 editados no desenho, com posições livres e links de um nível para o outro (#16); as linhas animadas dos diagramas andam também com os efeitos de animação do sistema desligados (#18); no Windows e no Linux, o botão de maximizar muda de ícone quando a janela está maximizada (#19); janela de configurações, pela engrenagem, com idioma, tema, leitura e a opção de parar as linhas animadas (#20).
- **0.2.0 (2026-12-29):** versão de navegador com Docker e ZIP (#5), com a imagem pública no GitHub; pacote da Microsoft Store (#6); renomear, mover e apagar na lista de arquivos, com os links acompanhando (#8); extensão do VS Code, conferida pelo Erick no Windows (#10); exportar para PDF (#9).
- **0.1.0 (2026-12-29):** editor Visual, Código e Dividido; pasta com links, busca, sumário e "citado em"; salvar sozinho com as duas versões em caso de conflito; tabelas, imagens, tarefas, avisos, notas, fórmulas; editor de diagramas Mermaid; temas e estilos de leitura; português e inglês; Windows, Mac e Linux.
- **Extensão do VS Code 0.2.0 (2026-12-30):** enviada à loja junto com a 0.3.0 do app, com os diagramas C4 e as configurações.
- **Extensão do VS Code 0.1.0 (2026-12-29):** na loja do VS Code, pelo publicador LionTech (#11). Tem versão própria.
