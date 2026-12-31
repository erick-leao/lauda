# Memória: o que já foi decidido

Para não perguntar de novo nem desfazer sem querer. **[E]** é decisão do Erick: só ele muda. O resto foi escolha feita durante o trabalho e pode ser revisto com um bom motivo.

**Como manter:** uma linha por decisão, com o motivo e a data. Se mudar, troque a linha em vez de somar outra. O que está por fazer vai para [TRACKING.md](TRACKING.md); armadilha técnica, para [LESSONS.md](LESSONS.md). Nada pessoal: o repositório é público.

## Produto

- **[E]** Um app bonito e elegante, perto dos critérios da Apple, para editar, ver e navegar em Markdown. (2026-12-28)
- **[E]** Leve e, se possível, sem instalação. Windows e Linux primeiro; o Mac entrou no mesmo dia. (2026-12-28)
- **[E]** Edita no texto formatado e também no código. (2026-12-28)
- **[E]** O que só funciona no Lauda incomoda: prefira o que outros leitores entendem e, quando não der, avise na tela. (2026-12-28)
- **[E]** Português e inglês, com README nos dois idiomas, para chegar a mais gente. (2026-12-28)
- **[E]** Versão de navegador em Docker: carrega um ZIP, edita e baixa tudo de volta. (2026-12-29) Os arquivos ficam no navegador, sem contas, e o servidor só entrega a página.

- **[E]** Também uma extensão para o VS Code, começando por um protótipo. A navegação de arquivos fica com o VS Code; o Lauda leva a edição, o lado a lado e o sumário. (2026-12-29) O motivo: o Markdown que já vem nele, na leitura e na edição, é fraco perto do nosso.
- **[E]** A extensão vai para a loja do VS Code (Marketplace) e também sai em cada release do GitHub. (2026-12-29) Ela tem versão própria, separada da do app.
- Na extensão, o Lauda é uma opção na aba, e não o editor padrão dos `.md`. Quem quiser muda nos ajustes; assim a comparação do Git e o editor de texto continuam como a pessoa conhece.

## Técnica

- **[E]** Tauri em vez de Electron, por ser o mais leve. (2026-12-28)
- **[E]** Vue com Composition API, TypeScript e Tailwind, com tela e lógica separadas, e um módulo por assunto. (2026-12-28) O código em Preact saiu na migração de 2026-12-29.
- **[E]** Licença GPL 3.0: quem distribuir uma versão modificada precisa abrir o código. (2026-12-28)
- **[E]** Versão nova só quando estiver usável e estável. (2026-12-28)
- **[E]** No Windows, a saída para o aviso de app desconhecido é a Microsoft Store, que assina de graça. (2026-12-29) Certificado feito em casa vale o mesmo que nenhum.

## Texto e leitura

- **[E]** A leitura precisa ser bonita, e não básica. (2026-12-28) Três estilos: Editorial (padrão), Moderno e Livro.
- **[E]** Imagem e diagrama nunca passam da largura da coluna de texto. (2026-12-28)
- **[E]** Comentários HTML não aparecem no Visual, só no Código. (2026-12-28)
- **[E]** Os avisos (`> [!TIP]` e os outros quatro) ficam, com uma linha no menu dizendo onde a caixa colorida aparece. (2026-12-28)
- Sublinhado é `<ins>`, destaque é `<mark>`, quebra de página é uma `div` com `page-break-after`. `==texto==` é lido e mantido.

## PDF

- **[E]** O app exporta para PDF. (2026-12-29)
- Segue o estilo de leitura e o tamanho do texto escolhidos em "Aa", sempre no tema claro. A largura da página de "Aa" não vale: quem manda é a margem do papel.
- Papel A4, ou Carta onde ela é o comum (Estados Unidos, México e outros), pela região do sistema. Sem tela de opções: escolhe o lugar e pronto.
- Links para outros documentos viram texto comum, porque quem recebe o PDF não tem os arquivos.
- `Ctrl P` exporta, porque o programa ainda não imprime.

## Configurações

- **[E]** Uma engrenagem abre as configurações numa janela no meio da tela, como no VS Code: os menus de um lado e o conteúdo do menu aberto no centro. O que for preciso configurar daqui em diante entra ali. (2026-12-30)
- Os botões rápidos do topo ("Aa" e tema) e o idioma da tela inicial continuam onde estavam. Numa janela estreita, os do topo dão lugar à engrenagem, que tem as mesmas escolhas.
- Sem campo de busca enquanto forem poucas.

## Tabelas

- **[E]** Ao inserir, uma grade para escolher linhas e colunas, como no Word. (2026-12-28)
- **[E]** Nada de botões redondos de + e − em volta da tabela: ícones que mostram a direção. (2026-12-28)

## Lista de arquivos

- **[E]** Um + em cada item cria um filho dentro dele. (2026-12-28) Os filhos de um documento moram na pasta com o mesmo nome ao lado (`Dia 2.md` e `Dia 2/`), e a lista mostra os dois como um item só.
- **[E]** O nome da pasta abre a página dela: `X/index.md`, `X/X.md` ou `X.md` ao lado. Esse arquivo sai da lista. (2026-12-28)
- **[E]** Dá para renomear, apagar e mover pela lista. (2026-12-29) Os links entre os documentos acompanham, apagar manda para a Lixeira, e um nome repetido é recusado, nunca trocado. Renomear não muda o título escrito no documento.

## Diagramas

- **[E]** O editor de fluxograma cobre o que a documentação do Mermaid oferece: grupos, tipos de linha, animação, formas, dicas e links. (2026-12-28)
- **[E]** Um clique só expande o diagrama; o botão Editar liga a edição. Sem ele, dá para ver o código, mas não mudar. (2026-12-28) Um diagrama novo já abre para editar.
- Três modos de posição: Automática (igual em todo lugar), Grade (do próprio Mermaid, 12.3 ou mais novo) e Livre (comentário `%% layout`, que só o Lauda lê, com aviso na tela).
- **[E]** Diagramas C4, com posições que dá para mudar e links entre eles, para ir navegando até o detalhe de cada componente. (2026-12-30) As escolhas abaixo são nossas.
  - O link de um objeto (`$link`) abre o **diagrama** que está na parte ou no documento apontado, sem sair do editor, e o caminho percorrido fica no alto. O mesmo vale para os links do fluxograma.
  - O detalhe novo nasce no fim do mesmo documento, com um título próprio, para o arquivo continuar inteiro em qualquer leitor. A ordem é contexto, contêineres, componentes e classes.
  - O Mermaid guarda o `$link`, mas não o abre; por isso o painel avisa que ele só funciona no Lauda.
  - Dois modos de posição, porque a grade do Mermaid não existe no C4: Automática, com o número de objetos por linha, que vale em todo lugar, e Livre.
- A animação de uma ligação anda também com os efeitos de animação do sistema desligados (`prefers-reduced-motion`), porque está escrita no documento e, no Windows, muita gente os desliga só para ganhar velocidade. (2026-12-30) Os efeitos da própria interface continuam respeitando o ajuste.
- **[E]** Nas configurações dá para parar as linhas animadas. (2026-12-30) Vale para todos os documentos; sem escolha, elas andam.
- Cronograma, pizza e linha do tempo são editados só pelo código, com o desenho ao lado.

## Laudinho, o mascote

- **[E]** O Lauda tem um mascote, o Laudinho, que olha para o mouse e digita junto. (2026-12-30) A ideia nasceu para incentivar doações; veja "Apoio", abaixo.
- **[E]** São duas versões, a Folha (a do logo, com rosto) e o Bichinho, e quem usa escolhe nas configurações, junto com o tamanho e o resto. (2026-12-30) O Bichinho é um desenho original: não pode lembrar um personagem que já existe.
- **[E]** Dá para pegá-lo pela mão, com o braço esticando, e deixá-lo em qualquer lugar da tela. (2026-12-30)
- **[E]** Com o Lauda parado ou atrás de outra janela, ele dorme e faz cenas curtas e engraçadas, no espírito da proteção de tela do Johnny Castaway, com os sinais do Markdown. (2026-12-30) Acontecem no lugar dele. A ilha em tela cheia foi testada e saiu.
- **[E]** Ele fala em balões, com as letras surgindo como se fossem digitadas, no idioma do app. (2026-12-30)
- Aparece ligado, na versão Bichinho, em cima da barra. Comenta pouco: no mínimo três minutos entre um comentário e outro. Depois de 12 cenas sem ninguém voltar, só dorme, para não gastar bateria.
- Com os efeitos de animação do sistema desligados, começa no movimento Suave, sem pulos nem cenas. A escolha feita nas configurações vale mais.
- Abaixa-se durante a rolagem e some com um painel aberto, para nunca ficar na frente do que a pessoa lê.
- Na extensão do VS Code ele não aparece por enquanto.

## Apoio

- **[E]** O Laudinho incentiva a doação de um jeito divertido, sem parecer pedinte. (2026-12-30)
- **[E]** A ideia escolhida, entre quatro simuladas, é o chapéu do músico de rua. Ele precisa chamar a atenção e dar curiosidade de clicar. (2026-12-30) Por isso o coelho que espia, brilha e se esconde quando o mouse chega.
- **[E]** O pé do menu das configurações tem um canto para o apoio, com o Laudinho assobiando, se mexendo e apontando para o botão. (2026-12-30)
- **[E]** O dinheiro chega pelo GitHub Sponsors e por Pix, com uma chave aleatória, e não CPF, telefone ou e-mail, porque ela fica pública. (2026-12-30) Trocou a chave? Refaça também `docs/pix.svg` e o Copia e Cola de `docs/apoiar.md`, que a trazem por dentro.
- O clique no chapéu só mostra a surpresa; quem abre o navegador é o botão da placa. Assim ninguém é levado a uma página de doação por curiosidade.
- O chapéu é raro: na volta de uma pausa de dois minutos ou mais, com 14 dias de uso ou 90 desde o último. A primeira tecla guarda tudo, e dá para desligar. No movimento Suave ele não aparece sozinho, mas um clique no Laudinho, no pé das configurações, o mostra em qualquer movimento: ali foi a pessoa que pediu. Quem não percebeu o chapéu ainda não conta como tendo visto.
- Os botões abrem `docs/apoiar.md` ou `docs/support.md`, no repositório, para o jeito de apoiar mudar sem uma versão nova do app.
- Quem apoia não ganha nada dentro do app. O Lauda não sabe quem apoiou, e a Microsoft Store só aceita doação por fora se ela não der nada digital em troca (políticas 10.8.1 e 10.8.2).

## Marca

- **[E]** O nome é Lauda, e nome e logo precisam ter uma ideia por trás. (2026-12-28) Lauda é a face de uma folha: uma folha, duas faces, o código e a leitura. No logo, a margem da folha forma o L.
- Os SVGs de verdade estão em `marca/`.
