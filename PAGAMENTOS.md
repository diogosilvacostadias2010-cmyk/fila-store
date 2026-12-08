# Configuração dos pagamentos

O checkout usa o Mercado Pago Checkout Pro. O cliente informa os dados de entrega na loja e conclui o pagamento no ambiente seguro do Mercado Pago. O site não coleta dados de cartão. O Mercado Pago apresenta os meios habilitados para a conta, como Pix e cartões.

## GitHub Pages para o site e Vercel para pagamentos

O repositório público e a publicação do site já foram criados:

- Loja: `https://diogosilvacostadias2010-cmyk.github.io/fila-store/`
- API: `https://fila-store-api.vercel.app`

O fluxo do GitHub Pages publica automaticamente a cada atualização da branch `main`. A variável `FILA_PAYMENT_API_BASE_URL` já aponta para a API e as origens públicas já estão configuradas na Vercel.

O token de produção foi salvo como `MERCADO_PAGO_ACCESS_TOKEN` nas variáveis privadas da Vercel e a API foi redeployada. Não copie esse token para o código ou para o repositório.

O endpoint público e as origens foram verificados; nenhum checkout no Mercado Pago nem cobrança real foi criado durante a validação. Antes de aceitar pedidos, confirme a criação de uma preferência e o redirecionamento ao Mercado Pago. Um token `TEST-` abre o ambiente de testes, não o de produção.

A taxa de entrega é fixa em R$ 12,00. A busca de endereço usa o CEP informado. Somente os produtos com preço confirmado no servidor podem ser pagos; os que aparecem como “Sob consulta” ficam bloqueados até receberem preço. Os pedidos e pagamentos devem ser acompanhados na conta do Mercado Pago; não há painel de pedidos, controle de estoque ou automação de envio neste site.
