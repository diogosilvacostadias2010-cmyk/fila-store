# Pedidos pelo WhatsApp

Ao clicar em “COMPRAR”, o cliente vê a foto, o nome e o preço do produto e preenche nome e endereço em um formulário. Ao continuar, o WhatsApp abre com os dados do pedido, um link para a foto e as opções de pagamento: responder “1” para Pix ou “2” para crédito/débito.

- Loja: `https://diogosilvacostadias2010-cmyk.github.io/fila-store/`
- WhatsApp: `https://wa.me/5521968403362`

O formulário não envia nem salva dados no servidor; as informações são incluídas na mensagem para a loja no WhatsApp. O cliente confirma disponibilidade, entrega e forma de pagamento diretamente com a loja. As opções são apenas uma mensagem para orientar a conversa; o site não processa pagamentos.

O checkout do Mercado Pago foi removido do site e sua API não é mais publicada pelo repositório. A variável `MERCADO_PAGO_ACCESS_TOKEN` que já exista na Vercel não é usada pelo site; ela pode ser removida nas configurações de variáveis do projeto.
