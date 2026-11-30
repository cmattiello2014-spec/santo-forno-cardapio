# Santo Forno — prévia pública

Projeto independente. Nenhuma informação comercial, credencial, pedido, mídia ou identificação de estabelecimento anterior foi copiada. Categorias e preços são placeholders. A lógica segue a referência local Batata Club: seleção, carrinho, endereço, pagamento, revisão, fluxo de estados, impressão e alerta.

## Antes de operar
- Cadastrar catálogo, preços, horário, endereço, taxa e WhatsApp oficiais.
- Migrar o fluxo de API para backend próprio, com banco novo, validação de preço e disponibilidade no servidor, autenticação e sessão segura, controle de acesso e limite de requisições, notificações push e trilha de pedidos; nunca publicar segredos.
- O painel estático é uma simulação sem pedidos reais; não é autenticação. A versão operacional precisa proteger os endpoints administrativos no servidor. Não usar esta prévia para coletar dados pessoais nem aceitar pagamentos.
- A prévia roda no GitHub Pages; não envia pedidos, não calcula valores e não conecta WhatsApp.

A seleção Delivery / Local, número da mesa, arquivo de cancelados e separação financeira por modalidade são demonstrativos. O botão Enviar teste ao painel usa somente o armazenamento local do mesmo navegador e não envia nome, endereço nem dados pessoais ao servidor. Não permite pedidos entre dispositivos. Produtos do cardápio não possuem preço; pedidos recebidos por essa simulação ficam com preço a definir e não entram na soma monetária até haver catálogo oficial.

A memória de cliente é automática e local ao navegador: após um envio de teste, guarda apenas o último nome e, em delivery, endereço. Ao digitar o mesmo nome em novo pedido, preenche automaticamente o endereço para conferência ou alteração. Não guarda forma de pagamento, número da mesa ou pedidos. O cliente pode esquecer os dados. Não sincroniza entre dispositivos e não deve ser usado com dados reais na prévia.

A atualização visual utiliza `food-atlas.jpg`, uma fotografia composta gerada exclusivamente para ilustrar seis categorias. Não representa produtos, ingredientes, ofertas ou preços oficiais do Santo Forno. Busca, detalhes e quantidades operam no catálogo demonstrativo.

Os arquivos `menu-esfihas.jpg` e `menu-calzones.jpg` são artes de referência fornecidas pelo usuário, exibidas para consulta e ampliação; os preços e contatos nelas impressos não foram cadastrados como informações oficiais do Santo Forno.

O catálogo passou a ter 22 esfihas (R$ 6,00 conforme arte enviada) e cinco calzones individuais com ingredientes transcritos. Preços dos calzones ficam pendentes porque a parte final do valor está cortada na referência. O endereço informado para o Santo Forno é Avenida Brasil, Centro, em frente ao Banco Sicred. As imagens originais não são mais exibidas como cardápio de consulta.

Foram cadastrados os itens das três novas artes: 6 jantas, 7 porções, 2 hot dogs, 11 hambúrgueres, 3 panquecas, 8 espetinhos, 34 bebidas, 24 pizzas salgadas, 9 pizzas doces e uma promoção. Os itens são ordenados alfabeticamente por categoria e as pizzas permitem escolher Grande ou Big, com valores da arte. Preferências de borda e dois sabores são informadas em observações, sujeitas a confirmação; nenhuma taxa adicional foi presumida.

Pizzas salgadas e doces agora exigem escolher a aba Grande (35 cm, 8 pedaços) ou Big (40 cm, 12 pedaços) antes de listar os sabores e os respectivos preços. A promoção aparece na aba Grande. A quantidade de sabores por tamanho ainda será definida.