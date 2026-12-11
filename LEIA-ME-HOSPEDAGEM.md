# Santo Forno — hospedagem tradicional

O diretório contém o site estático com index.html na raiz. Envie os arquivos e as pastas css/, js/ e assets/ para a raiz pública do domínio usando HTTPS e mantendo os caminhos.

## API de pedidos

O front-end usa o serviço existente em santo-forno-api.santo-forno-cardapio.workers.dev. Para aceitar pedidos a partir do novo domínio, altere no Cloudflare Worker a variável ALLOWED_ORIGIN para a origem HTTPS exata (protocolo + domínio, sem caminho). Mantenha o banco e os segredos já configurados no Worker; eles não são incluídos neste pacote.

A pasta backend/ contém o código e os esquemas do Worker para referência. O .htaccess dentro dela bloqueia acesso em servidores Apache. Não é necessário enviá-la ao public_html para servir o site.

## SEO para domínio próprio

Este pacote mantém o endereço público atual do Santo Forno nas tags canonical, Open Graph, Schema.org, sitemap e robots. Ao migrar para domínio próprio, atualize esse endereço em index.html, sitemap.xml e robots.txt.

O .htaccess aplica cabeçalhos básicos de segurança e desativa listagem de diretórios em Apache. Em Nginx, configure esses cabeçalhos no bloco do servidor.
