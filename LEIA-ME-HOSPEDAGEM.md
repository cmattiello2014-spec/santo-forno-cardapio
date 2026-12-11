# Santo Forno — pacote para Hostinger

Este pacote contém o frontend estático do Santo Forno. Envie os arquivos e pastas diretamente para a raiz pública `public_html`, preservando as pastas `assets/`, `css/` e `js/`. O arquivo principal deve ficar em `public_html/index.html`.

## API e pedidos

A API de pedidos continua no Cloudflare Worker `https://santo-forno-api.santo-forno-cardapio.workers.dev`. Ela já respondeu com `testMode: false`. O backend e os segredos não fazem parte deste pacote público e não devem ser enviados ao `public_html`.

Para este domínio, a variável `ALLOWED_ORIGIN` do Worker deve corresponder exatamente a `https://santoforno.clickfood.site`, sem barra ou caminho. Se mudar o domínio, atualize essa variável antes de receber pedidos.

## Publicação

1. Faça uma cópia de segurança dos arquivos atuais em `public_html`.
2. Envie o conteúdo deste pacote para `public_html`, sem criar uma subpasta para o site.
3. Confirme que o domínio está com HTTPS ativo.
4. Abra o cardápio, o painel (`/admin.html`) e o app do garçom (`/garcom.html`).
5. Faça um pedido controlado somente quando a API estiver apontada para um ambiente de testes. A API atual está em produção e pedidos reais entram na central.

O `.htaccess` desativa listagem de diretórios e define cabeçalhos básicos de segurança no Apache. `robots.txt` e `sitemap.xml` apontam para o domínio atual. O painel e o app do garçom usam autenticação da API. O service worker usa a versão `v60` para renovar o cache do navegador.
