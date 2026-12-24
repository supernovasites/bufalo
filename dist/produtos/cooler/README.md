# Coolers · campanha náutica COOLER20

Página canônica: `/produtos/cooler/`. Os atalhos `/cooler` e `/cooler/` servem o mesmo conteúdo. Cards no padrão editorial da chopeira: um NagPRO com três tamanhos selecionáveis e um soft cooler com Pandhar 20 L e Wine Tote 14 L selecionáveis por miniaturas. Desktop com duas colunas e mobile com uma. As fotos oficiais usam composição de fundo e `mix-blend-mode: multiply`, preservando a identidade dos produtos.

`products.json` concentra nomes, fotos, destinos, preços e capacidades. Dados conferidos na loja em 16/12/2026. Os valores com COOLER20 equivalem ao preço cheio × 0,80; a seleção do NagPRO atualiza foto, nome, medidas, especificações, preço, vídeo e destino de compra. Não são feitas afirmações de impermeabilidade, flutuação ou dias de conservação na página.

O popup segue a estrutura da homepage: imagem, oferta, código, botão de copiar e fechar; abre após 600 ms, respeita outro diálogo aberto e restaura a rolagem ao fechar. A mesma arte original de campanha ilustra o hero e o popup. O arquivo foi gerado com a ferramenta integrada de imagens e convertido para JPEG de 346 KB para publicação.

O atalho flutuante alterna “Tirar dúvidas!” com visitantes únicos do dia e aponta sempre para `#duvidas`. O endpoint `/api/cooler-activity` usa tabelas próprias, identificadores com hash, janela online de 90 segundos, datas no fuso de Belém e expiração dos registros antigos. Em indisponibilidade, mostra apenas “Tirar dúvidas!”; não há números simulados. O WhatsApp da seção usa o mesmo contato da chopeira: `(91) 98497-3370`, com mensagem sobre NagPRO, Pandhar e COOLER20. Os eventos anteriores de NagPRO continuam em `/api/nagpro-performance`.

## Fontes consultadas

- https://loja.bufalogrowler.com.br/nagpro4
- https://loja.bufalogrowler.com.br/nagpro6
- https://loja.bufalogrowler.com.br/nagpro8
- https://loja.bufalogrowler.com.br/bolsa-termica-nagpuri-20l-petroleo
- https://loja.bufalogrowler.com.br/bolsa-tote-termica-nagpuri-14l
- https://www.westmarine.com/west-advisor/Buyers-Guide-to-Coolers.html

## Preços conferidos

| Modelo | Preço cheio | Com COOLER20 |
| --- | ---: | ---: |
| NagPRO 4 · 18,9 L | R$ 1.518,00 | R$ 1.214,40 |
| NagPRO 6 · 42 L | R$ 2.950,00 | R$ 2.360,00 |
| Super NagPRO 8 · 71,5 L | R$ 3.300,00 | R$ 2.640,00 |
| Pandhar · 20 L | R$ 1.100,00 | R$ 880,00 |
| Wine Tote · 14 L | R$ 950,00 | R$ 760,00 |

## Manutenção e verificação

Execute `node scripts/build-cooler-nautico.mjs` após alterar dados ou template. As versões publicadas em `dist/produtos/cooler/` e `dist/_redirects` acompanham as fontes. `node --test tests/cooler-activity.test.mjs` verifica contagens, deduplicação, expiração, fuso, hashing e validação. A revisão em navegador verificou desktop de 1440 px e celular de 390 px, dois cartões, preços e links das miniaturas, cópia de cupom, fechamento do popup, rolagem, indicador e contato de WhatsApp.

## Atualização do popup e dos seletores

O popup usa a arte quadrada `media/cooler20-oferta-v2.jpg`, com o desconto e o cupom dentro da imagem. A área abaixo contém apenas o botão Copiar cupom e o aviso acessível. O nome acessível do diálogo informa a oferta. O hero continua usando a foto náutica original.

O build gera arquivos CSS e JS com hash do conteúdo no nome para evitar o reaproveitamento de seletores antigos pelo navegador, mesmo quando parâmetros de versão são mantidos por edições de layout. Os dois cards continuam isolados: Wine Tote troca foto, nome, especificações, preço e destino sem alterar o NagPRO.

O atalho flutuante usa ícones no final à direita: interrogação para Tirar dúvidas! e olho para o total de visitantes.


## Aviso de disponibilidade
O botão Avise-me abre o formulário /produtos/cooler/avise-me/ com o modelo selecionado. O cadastro de nome e WhatsApp com autorização é salvo em cooler_waitlist via /api/cooler-waitlist e aparece no relatório /retorno/retornocaixastermicas/. O formulário também funciona por link direto. Para instalar o botão nas páginas de produto da Loja Integrada, o snippet está em integracoes/loja-integrada/caixas-termicas-avise-me.html.
