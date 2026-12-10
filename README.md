# Blog da MV Contadores

## Importar no repositório existente

1. Extraia o ZIP no Windows. A pasta extraída contém diretamente gerar.mjs e as pastas .github, assets, materias e topicos.
2. No GitHub Desktop, use File > Clone repository > URL e informe https://github.com/infomv/blogmvcontadores. Se já clonou, selecione o repositório, use Fetch origin e, quando disponível, Pull origin.
3. Use Repository > Show in Explorer. Copie para essa pasta todo o conteúdo da pasta extraída, incluindo .github. Se você editou alguma das matérias de exemplo, preserve seus arquivos. Suas outras matérias podem ficar nas respectivas pastas.
4. Na aba Changes, na branch main, confira se .github/workflows/publicar.yml aparece entre os arquivos novos ou modificados. Digite Preparar publicação do blog no campo Summary, clique em Commit to main e depois em Push origin.
5. No GitHub, mantenha Settings > Pages > Source em GitHub Actions. Na aba Actions, acompanhe Publicar blog. Após a confirmação, abra https://infomv.github.io/blogmvcontadores/.

O ZIP traz também o site gerado em dist. Para avaliá-lo no computador, abra dist/index.html. Para gerar a pasta localmente, execute node gerar.mjs com Node.js 24. O fluxo do GitHub gera essa pasta quando você envia mudanças para main.

## Publicar uma matéria

1. Crie uma pasta em **materias** usando um nome curto, sem espaços, por exemplo **calendario-fiscal-2027**.
2. Copie o arquivo **modelo-materia.txt** para essa pasta como **materia.txt**. Salve em UTF-8.
3. Preencha as três primeiras linhas com título, tópico cadastrado e data no formato DD/MM/AAAA. O primeiro parágrafo do corpo é o resumo dos cartões e a abertura da matéria.
4. Para inserir uma figura, acrescente **imagem1.png** na mesma pasta e use **[Imagem1]** em uma linha própria. Para acrescentar descrição e legenda, use **[Imagem1|Descrição da imagem]**. PNG, JPG, JPEG e WebP são aceitos.
5. Se quiser uma foto de capa, adicione **card.png**, **card.jpg** ou **card.webp**. Use uma imagem horizontal, de preferência em 16:9. O cartão usa o ícone do tópico quando a pasta está sem capa própria.
6. Envie a pasta e os arquivos completos juntos. Cada matéria recebe uma página e aparece em sua categoria e na lista de publicações. A capa dá destaque à matéria mais recente com imagem própria. A data serve para ordenação da edição e aparece na página.

Para colocar um link no corpo do texto, escreva **[nome que aparece no site](https://endereco-da-fonte)**. Use **## Subtítulo** para seções, **- Item** para listas e dois asteriscos de cada lado do texto para negrito. Coloque as fontes no parágrafo que elas sustentam.

## Cadastrar um tópico

Crie uma pasta dentro de **topicos** com **nome.txt** e **capa.png**. O nome do arquivo de imagem também pode terminar em JPG, JPEG ou WebP. Escreva em nome.txt o nome que aparecerá no menu. Um ícone quadrado de 256 × 256 px encaixa nos cartões e no menu. O site cria a página do tópico e usa sua imagem nos cartões sem capa própria.

Os dois arquivos materia.txt incluídos no projeto demonstram os formatos. O artigo sobre NF-e também mostra o uso de imagem interna com legenda.

## Logo no cabeçalho

Para aplicar o logo original, coloque o PNG do escritório em **assets/logo-escritorio(5).png** e gere o site novamente. O cabeçalho da edição de avaliação usa o nome do escritório em texto.
