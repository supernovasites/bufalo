# Búfalo Growler

As páginas Duo Natal, Coleções 26 e Tulipa Confraria usam `campanhas/boasfestas26/campaign-cards.css` e o mesmo fluxo de cupom de Boas Festas: preço da loja, preço com 10% de desconto, cópia de `BOASFESTAS10` e compra com SKU preservado. O contador real soma visitantes únicos da campanha e das três páginas sem duplicar uma pessoa entre páginas. O Ache Fácil flutuante aponta para as categorias de `/boasfestas26`. As cópias em `dist/` acompanham esses arquivos.

`/campanhas/boasfestas26/colecoes26/` organiza Buba Kids 355 ml, Murrah 540 ml, Harpuri 750 ml, Jafarabadi 1 L e Palitano 1,350 L em sete coleções: preto, creme, turquesa, rosa, chocolate, magenta e azul, nessa ordem. Cada fileira mantém a ordem dos cinco modelos, com rolagem lateral no celular. São 35 variantes com fotos oficiais e links por SKU; na coleção turquesa, o primeiro card usa a Buba 355 ml (Buba-tiffany) no lugar da Buba Kids. Banners recriados para desktop e mobile. Fotos e preços consultados em 05/12/2026, com dados em `colecoes.json`. Fonte e pacote em `dist/campanhas/boasfestas26/colecoes26/` devem permanecer sincronizados.

`/campanhas/boasfestas26/tulipaconfraria26/` apresenta a coleção Tulipa Confraria 600 ml com banners natalinos recriados para desktop e mobile e quatro cards individuais: dourado, rosé, grafite e branco. Usa os componentes compartilhados do site e fotos oficiais da campanha Boas Festas, com links por SKU e preços consultados em 05/12/2026. O conteúdo é espelhado em `dist/campanhas/boasfestas26/tulipaconfraria26/`.

`/campanhas/boasfestas26/duonatal/` apresenta a coleção Surti Duo Flow com dois banners natalinos recriados a partir da arte fornecida: horizontal para desktop e vertical para mobile, selecionados por `<picture>` a partir de 769 px, sempre preenchendo a largura sem cortes. Abaixo, sete cards individuais por cor direcionam à loja oficial por SKU. Os arquivos ficam em `campanhas/boasfestas26/duonatal/` e são espelhados em `dist/campanhas/boasfestas26/duonatal/`; as fotos dos cards são compartilhadas com a campanha Boas Festas. Preços conferidos em 05/12/2026.

Site estático: https://bufalo.pages.dev/

- `index.html`: página inicial com banners interativos e link Ver todos para o catálogo.
- `catalogo.html`: 149 produtos em dez categorias, com busca, filtros e ordenação. Preços e disponibilidade consultados em 14/09/2026; o catálogo é uma fotografia dessa consulta e não sincroniza automaticamente com a loja.
- `assets/`: imagens e vídeos do site.
- `midia/`: biblioteca de imagens e PDFs com upload, links públicos, busca e lixeira; gerenciamento protegido pelo painel. Consulte o [guia da biblioteca](midia/README.md).
- `mkt/email/`: editor de templates, importação de contatos CSV/Excel e campanhas de email, protegido pela sessão de `/painel/`. A configuração do Resend e os limites de operação estão no [guia da área](mkt/email/README.md). O envio permanece bloqueado até configurar o provedor e ativá-lo explicitamente.

## Páginas gerenciadas em Campanhas

A aba Campanhas reúne também Chopeira, Cooler NagPRO, Copos, Garrafas, Mundo Carabinho, On Tap, Coleções 26, Duo Natal e Tulipa Confraria 26. Cada cartão tem captura de referência de 640 × 450 em `painel/previews/`, acessos por período e controle independente de disponibilidade. A desativação direciona o visitante à homepage; reativar restaura o acesso. As três páginas de Boas Festas também dependem da campanha principal estar ativa. Os controles existentes permanecem disponíveis.

O registro fica em `functions/_lib/campaigns.js`. Ao incluir páginas, mantenha os cartões, as miniaturas e `dist/_routes.json` sincronizados. As rotas públicas e os atalhos são protegidos pelo middleware; arquivos estáticos permanecem disponíveis para os componentes compartilhados.

## Publicação automática

O painel administrativo em `/painel/` abre sempre na aba **Início** para administradores, com o relatório completo de estatísticas e desempenho, filtros de página, período e dispositivo, pesquisa de saída, NPS e NagPRO. As ferramentas ficam em abas superiores, com navegação por setas, Home e End e rolagem horizontal em telas pequenas. Cada página é carregada somente ao abrir sua aba e mantém seu estado ao alternar. Ao sair, as páginas e os indicadores são limpos. Colaboradores continuam restritos à área de retornos. Mídia e email marketing permitem incorporação apenas pela mesma origem. Sincronize `painel/` e `dist/painel/` ao publicar.

Estatísticas e desempenho aparecem diretamente no Início, sem aba própria. Os endereços anteriores `/painel/estatisticas/` e `/painel/desempenho/` redirecionam para `/painel/`, preservando a consulta da URL. Os relatórios só são consultados após autenticar e são limpos ao sair.

NagPRO tem uma opção própria no seletor Página. Seu relatório só é exibido e consultado após essa escolha, com período de 7, 30 ou 90 dias. Os indicadores das demais páginas ficam ocultos nessa seleção e retornam ao escolher outra página; respostas pendentes do relatório anterior são descartadas.

A aba Campanhas reúne Círio, Reserva Açaí Bowl, Boas Festas 26, Black26 e o painel Manada One. Os botões de Boas Festas 26 e Black26 permitem desativar e reativar cada campanha independentemente. Desativadas, as rotas públicas em `/campanhas/` e os atalhos `/boasfestas26` e `/black26` direcionam à homepage; os controles não alteram a campanha até o administrador clicar.

Cada campanha possui uma miniatura de referência em `painel/previews/`, espelhada em `dist/painel/previews/`, para identificação mesmo quando a página está desativada. Ao atualizar o desenho de uma campanha, atualize sua captura. As rotas e os atalhos de Black26 e Boas Festas precisam permanecer em `dist/_routes.json`; sem eles, o Cloudflare entrega a página estática e ignora a desativação. A suíte de campanhas verifica a configuração de rotas além do middleware.

Os nomes dos cartões abrem as páginas públicas, e os acessos de cada página aparecem ao lado, com filtros de hoje, 7, 30 e 90 dias. Campanhas desativadas usam botão cinza, status destacado e miniatura dessaturada. Manada One usa o mesmo botão de ativação no cartão, conectado à configuração existente `manadaone_settings`; desativá-la mantém a mensagem de agradecimento já usada nessa página. A aba Usuários é a última.

O login fica oculto durante a verificação inicial da sessão; uma falha temporária de rede oferece nova tentativa sem mostrar o formulário de login. A sessão é persistida por 30 dias no navegador e renovada ao verificar o acesso enquanto válida. Sair continua apagando a sessão e o cookie. Credenciais expiradas ou revogadas exigem novo acesso.

O Cloudflare Pages está conectado à branch main deste repositório. Novos commits disparam o deploy automaticamente.

Comando de build com as áreas administrativas e de email incluídas:

```sh
mkdir -p dist && cp index.html catalogo.html 404.html _redirects dist/ && cp -R assets dist/assets && cp -R produtos dist/produtos && cp -R mkt painel midia dist/
```

Diretório publicado: `dist`. Não há dependências de execução. Os links de compra direcionam à loja oficial.


A página de pré-reserva do Açaí Bowl está em `reserva/acaibowl/`, com formulário integrado ao Google Sheets (Nome, Telefone, Email e Cidade). Consulte o README dessa pasta para editar a página. O endereço anterior `/landingpage/` redireciona para `/reserva/acaibowl/`.

## Páginas de produtos

As páginas de copos e garrafas, incluindo HTML, CSS, vídeos e posters, ficam em `produtos/copos/` e `produtos/garrafas/`. Não há cópias em `assets/pages/` nem funções que dependam desse caminho. Os endereços antigos redirecionam permanentemente para `/produtos/`.

`dist/produtos/` contém o pacote publicado dessas páginas, seguindo a estrutura de publicação já usada por outras páginas do projeto. Ao editar as páginas, atualize também esse pacote enquanto o build do Cloudflare continuar usando o comando anterior. O comando acima copia `produtos/` durante o build.


## Busca de produtos

A lupa e o formulário do menu exibem sugestões de produtos cadastrados na Loja Integrada, sem IA. `GET /api/catalog-search?q=nome` consulta a busca pública da loja e retorna até seis produtos, com foto, nome e link. O catálogo verificado das categorias serve como contingência caso a loja não responda. O antigo endpoint de IA retorna 410 e não utiliza Workers AI.

`assets/menu-search.js` trata sugestões, teclado e buscas canceladas; `assets/menu-search.css` define as miniaturas e restringe atalhos flutuantes às páginas de produto. `assets/menu-categories.json` registra os produtos verificados em cada categoria.

## Cabeçalho e rodapé compartilhados

`assets/site-shell.js` é a fonte única dos modelos de cabeçalho, menu, faixa superior e rodapé. `assets/site-shell.css` é a fonte única dos estilos desses componentes. As páginas usam os marcadores `data-bg-header`, `data-bg-footer` e `data-bg-announcement`; os componentes são aplicados automaticamente ao carregar a página. Os HTMLs usam espaços de montagem para os componentes compartilhados. Altere os arquivos compartilhados para atualizar homepage, catálogo, Círio, Manada ONE, copos, garrafas e live na mesma publicação. Não crie versões particulares do cabeçalho e rodapé nas páginas. Para novas páginas, inclua esses marcadores e os mesmos links para CSS/JS absolutos. A busca usa `assets/menu-search.js` em todas as páginas com o cabeçalho compartilhado. Mantenha as cópias de `dist/assets` sincronizadas na publicação.

## Mesa de DJ

O botão **Abrir mesa de DJ** no card da Live em `/painel/` leva a `/live/mesadj/`. A página, seus arquivos e os áudios em `live/mesadj/sons/` exigem a sessão administrativa do painel. A mesa inclui Foguinho · Gaby Amarantos (Karaokê), Fundo do Chaves, Trilha de fundo da live e 11 efeitos sonoros fornecidos pela equipe, com reprodução e pausa, reinício, parada, busca na faixa, repetição, volume por faixa e volume geral. A Trilha espera do sorteio foi retirada da mesa. Os sons podem se sobrepor. Os atalhos 1 a 9 controlam as faixas 1 a 9; Shift + 1 a 5 controlam as faixas 10 a 14; Esc para todas. O Foguinho inicia com a repetição dos primeiros 30 segundos ativada: após clicar em Tocar, volta ao início automaticamente a cada 30 segundos até pausar ou parar. Desmarcar a repetição permite tocar a faixa completa. Com a mesa aberta, a cada 1,5 segundo o painel consulta o saldo da live. Quando um lote com saldo positivo esgota, a faixa 2 (Fim dos cupons) toca do início uma vez e pausa as outras músicas, preservando os efeitos. A mesa reconhece um lote novo mesmo se ele acabar entre consultas. Se a mesa abrir com saldo já esgotado ou o navegador bloquear o áudio, use o botão Tocar fim dos cupons. Interaja com a mesa antes da transmissão para liberar o áudio no navegador. O som sai no dispositivo da operação; para entrar na transmissão, configure a captura desse áudio no aplicativo usado para transmitir a live. As cópias de `dist/live/mesadj/` devem acompanhar o pacote publicado.

A trilha longa da mesa está em `live/mesadj/sons/trilha-live.m4a`, convertida para AAC a 48 kb/s para ficar abaixo do limite de arquivo da hospedagem, com a duração completa de 59min55s. A interface organiza os 14 painéis compactos nas seções Sons de fundo (Foguinho no início, Fundo do Chaves e Trilha de fundo da live) e Efeitos sonoros (os 11 efeitos), sem discos decorativos; no celular, volume geral e parada ficam disponíveis durante a rolagem.

## Sorteios da live

Em `/painel/`, use **Abrir página de sorteio** para acessar `/live/sorteio/`, protegida pela mesma sessão administrativa. Cole até 5.000 nomes, um por linha, e clique em **Sortear**. **Sortear novamente** troca o candidato sem publicá-lo; **Confirmar sorteado** publica o nome e o troféu no primeiro espaço vazio: 1º às 15h15, 2º às 16h e 3º às 16h40. Em **Horários dos sorteios**, defina os três horários e clique em **Salvar horários**; a página de sorteio e os cards da live usam essa mesma configuração. Os valores iniciais são 15h15, 16h e 16h40. Os horários são informativos; a equipe conduz e confirma cada sorteio.

A confirmação abre uma comemoração com fogos dourados e uma fanfarra sintetizada no navegador, com opção de desligar o som e respeito à preferência de movimento reduzido. Nomes repetidos contam uma vez e ganhadores confirmados ficam fora dos sorteios seguintes. **Limpar nomes** apaga participantes e candidato; Cada ganhador tem seu próprio botão **Limpar sorteado**, que remove apenas aquele resultado da administração e da live. Os outros ganhadores e a lista de participantes são preservados; o próximo sorteio preenche o primeiro espaço vazio.

O estado fica no D1, com controle de versão contra operações simultâneas. A API pública expõe somente os ganhadores confirmados; lista e candidato exigem autenticação. A live consulta resultados a cada três segundos enquanto está visível. Os resultados permanecem até a equipe limpar, inclusive ao mudar a data da live. A tabela é criada no primeiro acesso, e `migrations/0015_live_raffle.sql` pode ser aplicada repetidamente. Mantenha os novos arquivos de `dist/live/sorteio/` e `dist/live/raffle*` no pacote publicado. Testes: `node --test tests/live-raffle.test.mjs`.

## Cupons do Desafio da Manada

Em `/live/admin`, a seção **Desafio da Manada** permite salvar um cupom para cada um dos quatro desafios. Os códigos são persistidos no D1 e revelados, com opção de copiar, após a conclusão do respectivo quebra-cabeça. Cada desafio possui um campo de desconto inteiro de 1% a 100%, usado na porcentagem, no preço e na economia exibidos. A recompensa informa 3 cupons disponíveis.

Até a primeira configuração, os quatro desafios usam o cupom do dia. Depois de salvar os cupons dos desafios, alterar o cupom do dia não os substitui. Páginas da live já abertas precisam ser recarregadas para receber os novos códigos.

As tabelas `live_challenge_coupons` e `live_challenge_discounts` são criadas no primeiro salvamento autenticado; as migrações idempotentes `0011_live_challenge_coupons.sql` e `0012_live_challenge_discounts.sql` também podem ser aplicadas pelo fluxo de migrations do projeto. Os descontos existentes permanecem em 20% até nova configuração. Cupom e percentual são salvos juntos em uma transação. Verificação: `node --test tests/live-challenge-coupons.test.mjs`.

## Cabeçalho e rodapé em todas as páginas públicas

Homepage, catálogo, blog/artigos, produtos, campanhas, Live (ativa e encerrada), Manada ONE, ManadaCash, playground e pré-reserva usam os mesmos componentes de `assets/site-shell.js` e `assets/site-shell.css`. A marcação das páginas contém apenas os espaços `data-bg-header` e `data-bg-footer`; o componente inclui a faixa compartilhada de mensagens, menu, conta, busca, carrinho e bandeiras de pagamento. Não crie cópias locais desses componentes. Atualize os arquivos compartilhados para refletir a mudança em todas as páginas, inclusive a homepage.

Carregue `/assets/site-shell.css` com `data-bg-shell-style` e `/assets/site-shell.js` sem versões fixas no endereço. O servidor obriga revalidação desses arquivos para que páginas antigas recebam as atualizações. Inclua os mesmos dois recursos e espaços em novas páginas públicas. Os painéis operacionais, o checkout e as rotas que apenas redirecionam mantêm suas interfaces específicas.

Verificação: `node --test tests/site-shell.test.mjs`.

## Retorno de atendimentos e colaboradores

Em /retorno/, a equipe entra com as mesmas credenciais de /painel/. O administrador existente é perfil A; PANEL_NAME pode definir seu nome de exibição. Em /painel/usuarios/, somente A cadastra e altera colaboradores C (nome, usuário, senha e situação). C utiliza uma sessão exclusiva, sem autorização para os demais painéis e APIs administrativos. Editar ou desativar um colaborador encerra suas sessões. Senhas C usam PBKDF2-SHA256 com salt individual; não são retornadas pela API.

Retorno separa contatos por origem/produto (atualmente a pesquisa de Chopeira), com paginação. A mensagem aceita [nome cliente] e [nome funcionário], usando o nome do usuário autenticado. Abrir WhatsApp prepara a conversa; o funcionário confirma o envio no WhatsApp. Isso não marca atendimento como respondido. Salvar um resultado não vazio registra o atendimento, nome do funcionário e data, e muda o status para Respondido. O resultado pode ser editado. Nas estatísticas, ao selecionar Chopeira, os contatos e seus resultados permanecem visíveis, com link para /retorno/.

As tabelas team_users, team_sessions, chopeira_survey_attendance e chopeira_attendance_staff são criadas automaticamente sem remover pesquisas ou sessões administrativas existentes. Inclua retorno/ e painel/usuarios/ no pacote dist. Verificação: node --test tests/retorno-team.test.mjs tests/chopeira-survey.test.mjs tests/site-statistics.test.mjs.

Novos colaboradores recebem sempre a senha inicial 1234. Em /painel/usuarios/, o administrador pode redefinir a senha para esse padrão, encerrando todas as sessões do colaborador. O login exige senha pessoal de 10 a 128 caracteres antes de liberar os contatos, inclusive por API. Cadastros existentes mantêm sua senha até uma redefinição.

A gestão de colaboradores não exibe mais o controle Usuário ativo: novos cadastros e edições ficam ativos. Somente administradores A cadastram, editam, redefinem senha e removem colaboradores C. Remover um colaborador encerra suas sessões e exclui seu acesso, preservando resultados e nomes no histórico de atendimentos.

## Visibilidade da seção ManadaCash na live

Em `/live/admin`, o card **Seção ManadaCash** permite ocultar ou exibir a seção de presença (Primeiro Cadastro / Já sou da Manada). A configuração é persistida no D1, exige sessão administrativa e aparece na página pública após recarregar. Por padrão, a seção permanece visível. A tabela `live_manadacash` é criada no primeiro salvamento. O botão flutuante de consulta de pontos continua independente.
## Fotos do Momento BG

Em `/live/admin`, carregue até cinco imagens individualmente, com prévia e progresso de envio. Marque **Exibir no Momento BG** na foto salva que deseja mostrar. A seleção é persistida no D1 e a live aberta a consulta a cada três segundos, mantendo uma única imagem visível. As proporções originais são preservadas. Enviar outra foto para um espaço não selecionado não altera a foto ao vivo; substituir o espaço selecionado atualiza a imagem exibida. A foto anterior permanece até a primeira seleção.

A tabela de seleção é criada no primeiro salvamento autenticado; `migrations/0019_live_moment.sql` também pode ser aplicada repetidamente. Verificação: `node --test tests/live-moment.test.mjs`.

A Mesa DJ inclui blink-182 · I Miss You e Game of Thrones · Main Theme (Extended) em Sons de fundo, com volume máximo de 3% e atalhos 5 e 6.


## Popup de atividade da chopeira

O popup mostra um ícone de olho, a quantidade real de usuários e o texto Vendo chopeiras. Aparece a cada 15 segundos (entre inícios), por 3 segundos, ao lado direito do botão Tirar dúvidas, com 8px de distância e a mesma altura. Ao trocar o botão flutuante após dois minutos, acompanha o botão de negociação no mesmo local. Sem espaço na tela, sem botão visível ou sem contagem válida, permanece oculto. Não aparece sobre diálogos ou enquanto um formulário está em uso. Respeita movimento reduzido e pausa em abas ocultas. Mantenha as cópias de dist/produtos/chopeira sincronizadas.

POST /api/chopeira-activity registra somente hash de identificador aleatório e horário em LIVE_DB, com janela de 90 segundos e heartbeat de 30 segundos em abas visíveis. Não retorna produtos clicados nem compras. A descrição acessível e o título explicam a contagem; o conteúdo visual contém olho, número e Vendo chopeiras.

Verificação: node --test tests/chopeira-activity.test.mjs tests/chopeira-floating-tracking.test.mjs.

## Preços da homepage, catálogo e live

Preços e variações conferidos nas páginas de destino da loja em 16/11/2026. A homepage e `/catalogo/` mantêm os preços de venda e os preços anteriores quando a própria loja informa uma promoção. A `/live/` usa os mesmos preços, sem aplicar desconto adicional de cupom, inclusive nas coleções em destaque e nos jogos. Os cupons administrativos existentes não alteram os preços dos cards públicos.

As chopeiras da live agora usam os endereços atuais por cor. O Kit Cimo Trio de Força AX não possui página de produto disponível: o desafio oferece consulta de disponibilidade na categoria Cutelaria, sem preço estimado. Os preços são uma fotografia da consulta; novas alterações na loja exigem nova conferência. Os geradores em `scripts/` preservam a política de preços da loja sem cupom adicional.

Validação de preços: `node --test tests/live-stacked-prices.test.mjs tests/live-featured-collections.test.mjs tests/live-challenge-coupons.test.mjs tests/catalog-search.test.mjs`.

## Boas Festas 2026

`/campanhas/boasfestas26/` usa cabeçalho e rodapé compartilhados. O vídeo fornecido da Duo Flow inicia automaticamente, mudo, em loop e sem controles ou botões no topo, com a composição desktop em duas colunas e vídeo primeiro no celular, seguindo a chopeira. O MP4 foi convertido para 720 × 1280 com faststart (aproximadamente 3,5 MB). O card abaixo permite selecionar sete cores oficiais; foto, nome, seleção acessível e links da loja acompanham o SKU. Preço consultado em 30/11/2026: R$ 265,00. Os arquivos estão sincronizados em dist/campanhas/boasfestas26/. Ao alterar o comando de build, inclua campanhas/ no pacote publicado. Validação: sete variações em VM, paridade de arquivos e limite de tamanho do vídeo; prévia visual local indisponível no navegador deste ambiente.

## Saldo de cupons e audiência da live

Em `/live/admin`, **Quantidade inicial de cupons** permite iniciar ou reiniciar um lote. Cada navegador que tocar em copiar cupom na barra, nos produtos ou nas recompensas dos desafios reduz o saldo uma vez por lote. A deduplicação usa o mesmo identificador aleatório das estatísticas, armazenado como hash no D1. O saldo é compartilhado entre visitantes, nunca fica negativo e só reinicia ao salvar esse formulário; alterar edição, data ou código não reinicia o lote. Antes da configuração, o saldo fica oculto. Trata-se da contagem de visitantes que tocaram em copiar, sem verificar resgate na loja.

A barra mostra o saldo imediatamente ao tocar em copiar cupom em qualquer ponto da live. Exibe o último saldo confirmado enquanto registra o clique e atualiza o valor com a resposta do servidor, mantendo-o por 3 segundos após a confirmação. Sem saldo carregado, mostra Atualizando saldo até a resposta. Também mostra o saldo por 3 segundos a cada 10 segundos, preservando o botão de cópia e o cronômetro. Os visitantes únicos de `/live/` no dia ficam sempre visíveis ao lado de Ache Fácil no menu superior, provenientes das estatísticas existentes (dia UTC-3). O botão ManadaCash permanece visível desde o início da página, sem alternância. A página consulta os totais a cada 5 segundos enquanto visível. As tabelas de saldo e visitantes que copiaram são criadas automaticamente no primeiro salvamento/clique. A seta de retorno tem 36 px e fica à direita, 12 px acima do botão ManadaCash. O ManadaCash acompanha a altura real da barra inferior.

Validação: `node --test tests/live-activity.test.mjs tests/live-daily-coupon.test.mjs tests/live-manadacash.test.mjs tests/live-product-challenges.test.mjs`.

A Mesa DJ inclui Jean Roch · Can You Feel It, California · The OC (abertura completa) e Feliz Navidad em Sons de fundo, com volume inicial e máximo de 2% por faixa, antes do controle geral. Os atalhos 1–8 selecionam os sons de fundo, 9 e 0 as músicas de personalização, e Shift+1–8 os efeitos. As novas músicas usam os atalhos 6, 7 e 8. Os arquivos MP3 originais fornecidos foram preservados e sincronizados em dist/live/mesadj/sons/.


## Mundo Carabinho

`/mundocarabinho` e `/mundocarabinho/` servem `produtos/mundocarabinho/index.html`. A página Carabinho Kids usa o cabeçalho e rodapé compartilhados, a ilustração fornecida em toda a largura do topo e como tema. Os sete produtos da categoria oficial estão organizados em seis cards, agrupando os dois bonés por cor. Fotos, preços, SKUs, disponibilidade e cores foram consultados em 03/12/2026 e registrados em `products.json`; são uma fotografia da consulta, sem sincronização automática. O preço e o estoque finais são os da loja. Apenas cores disponíveis são exibidas. As miniaturas atualizam foto, cor, preço e link com SKU; filtros agrupam os modelos. Os cards mostram o preço cheio e o preço com 10% OFF condicionado ao cupom CARABINHO10, recalculado ao trocar a cor. O popup exclusivo da página usa as mesmas dimensões do popup inicial da homepage, traz o personagem dizendo Bem-vindos e fecha um segundo após copiar o cupom com sucesso. Falha na cópia mantém o popup aberto para nova tentativa.

Ao editar, sincronize `produtos/mundocarabinho/` com `dist/produtos/mundocarabinho/`, assim como `_redirects` e `sitemap.xml`. Referências de direção visual: OOLY (https://www.ooly.com/) e Meri Meri (https://merimeri.com/pages/toys), com identidade e materiais próprios da Carabinho Kids.

O cabeçalho compartilhado carrega `assets/menu-search.css` automaticamente quando a página ainda não o inclui, mantendo a formatação de “Ache Fácil” igual à homepage sem depender dos estilos de cada página.

Na página de sorteio, os horários e as fotos dos produtos ficam abaixo da área que revela o nome. Cada um dos três sorteios aceita uma foto JPG, PNG ou WebP de até 10 MB, otimizada no navegador e publicada automaticamente ao selecionar. As fotos dos sorteios são independentes da galeria da live e aparecem nos cards com fundo branco e enquadramento sem corte.
