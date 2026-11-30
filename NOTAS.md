# Santo Forno — prévia pública

Projeto independente. Nenhuma informação comercial, credencial, pedido, mídia ou identificação de estabelecimento anterior foi copiada. Categorias e preços são placeholders. A lógica segue a referência local Batata Club: seleção, carrinho, endereço, pagamento, revisão, fluxo de estados, impressão e alerta.

## Antes de operar
- Cadastrar catálogo, preços, horário, endereço, taxa e WhatsApp oficiais.
- Migrar o fluxo de API para backend próprio, com banco novo, validação de preço e disponibilidade no servidor, autenticação e sessão segura, controle de acesso e limite de requisições, notificações push e trilha de pedidos; nunca publicar segredos.
- O painel estático é uma simulação sem pedidos reais; não é autenticação. A versão operacional precisa proteger os endpoints administrativos no servidor. Não usar esta prévia para coletar dados pessoais nem aceitar pagamentos.
- A prévia roda no GitHub Pages; não envia pedidos, não calcula valores e não conecta WhatsApp.

A seleção Delivery / Local, número da mesa, arquivo de cancelados e separação financeira por modalidade são demonstrativos. O botão Enviar teste ao painel usa somente o armazenamento local do mesmo navegador e não envia nome, endereço nem dados pessoais ao servidor. Não permite pedidos entre dispositivos. Produtos do cardápio não possuem preço; pedidos recebidos por essa simulação ficam com preço a definir e não entram na soma monetária até haver catálogo oficial.