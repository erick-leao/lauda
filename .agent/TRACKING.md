# Andamento

O retrato do projeto hoje. O histórico detalhado está nos [pull requests](https://github.com/erick-leao/lauda/pulls?q=is%3Apr).

**Como manter:** uma linha por item, mudada no mesmo pull request que muda o app. Terminou, vai para "Pronto" com o número do pull request; a cada versão, junte as linhas dela numa só. Antes de começar algo, veja também os pull requests abertos.

## Em andamento

- Renomear, mover e apagar na lista de arquivos, mantendo os links entre os documentos. Desde 2026-12-29.
- Extensão do VS Code: protótipo pronto para o Erick experimentar (`vscode/`). Desde 2026-12-29.

## Por fazer

- Extensão do VS Code, se o protótipo agradar: experimentar no Windows, no Mac e com a pasta em outro computador (SSH, WSL); publicar no Marketplace, que é do Erick. Veja [RELEASE.md](RELEASE.md).
- Enviar o app para a Microsoft Store. O pacote está pronto e testado (#6); o envio é do Erick.
- Publicar a primeira imagem do Docker. Sai com o próximo release; veja [RELEASE.md](RELEASE.md).
- Imprimir. A quebra de página já existe no texto.
- Abrir `.md` direto do sistema no Windows (fora da loja) e no Linux. No Mac e no pacote da loja já funciona.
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

- **Depois da 0.1.0, ainda sem versão:** versão de navegador com Docker e ZIP (#5); pacote da Microsoft Store (#6).
- **0.1.0 (2026-12-29):** editor Visual, Código e Dividido; pasta com links, busca, sumário e "citado em"; salvar sozinho com as duas versões em caso de conflito; tabelas, imagens, tarefas, avisos, notas, fórmulas; editor de diagramas Mermaid; temas e estilos de leitura; português e inglês; Windows, Mac e Linux.
