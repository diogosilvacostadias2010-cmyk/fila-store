# Pedidos pelo WhatsApp

Os botões “COMPRAR” abrem uma conversa com a loja no WhatsApp e preenchem uma mensagem com o nome do produto, o preço exibido e as opções de pagamento. O cliente pode responder “1” para Pix ou “2” para crédito/débito.

- Loja: `https://diogosilvacostadias2010-cmyk.github.io/fila-store/`
- WhatsApp: `https://wa.me/5521968403362`

O cliente confirma o pedido, a disponibilidade, a entrega e a forma de pagamento diretamente com a loja. As opções são apenas uma mensagem para orientar a conversa; o site não coleta dados pessoais nem processa pagamentos.

O checkout do Mercado Pago foi removido do site e sua API não é mais publicada pelo repositório. A variável `MERCADO_PAGO_ACCESS_TOKEN` que já exista na Vercel não é usada pelo site; ela pode ser removida nas configurações de variáveis do projeto.
