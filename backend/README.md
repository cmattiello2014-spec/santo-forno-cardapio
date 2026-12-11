## Acompanhamento público de pedidos

Antes de publicar a versão do Worker que inclui o endpoint de acompanhamento, aplique `migrations/0003_customer_tracking.sql` no banco D1. A migração adiciona o telefone informado pelo cliente e o hash do token privado de acompanhamento. O token original é armazenado apenas no navegador do cliente.

Depois da migração, publique o `worker.mjs` atualizado e os módulos ao lado dele (`catalog.mjs`, `monthly-report.mjs` e `table-close.mjs`). O cardápio consulta `GET /api/orders/{id}/tracking?token=...` para atualizar o status enquanto a janela de acompanhamento estiver aberta.
