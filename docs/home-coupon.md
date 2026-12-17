# Cupom da homepage

No painel, em Início, selecione Homepage no filtro Página. O bloco Cupom da Homepage permite editar o código e o percentual inteiro de 1% a 99%. O primeiro acesso inicia BOASFESTAS10 com 10%, sem substituir configurações já salvas.

Todos os cards de produto da homepage exibem o preço vigente do catálogo da página riscado, o preço calculado em centavos com o cupom e o código com percentual e ação de cópia. A regra é reaplicada a cores, categorias e cards inseridos depois do carregamento, sem acumular descontos. O parcelamento antigo fica oculto para não associar condições do preço cheio ao preço com cupom. Quando o catálogo já possui um preço promocional, esse preço vigente é a base do cupom, sem usar um preço anterior maior.

A resposta HTML da homepage recebe a configuração atual. Páginas abertas revalidam a configuração a cada 30 segundos, ao recuperar o foco ou ao voltar a ficar visíveis. Abas do mesmo navegador recebem também aviso de salvamento pelo armazenamento local. O popup promocional usa o mesmo código e percentual.

O endpoint público GET /api/home-coupon só permite leitura. /painel/api/home-coupon exige sessão administrativa e origem válida para alterações; controle de versão evita substituir uma edição concorrente e a auditoria é gravada na mesma transação da configuração. O painel altera a apresentação da homepage; o mesmo cupom deve estar ativo com o desconto correspondente na Loja Integrada.

As páginas /retorno/, /retorno/retornochopeira/ e /retorno/retornonps/ mantêm a navegação de trabalho e o rodapé, sem o cabeçalho comercial.
