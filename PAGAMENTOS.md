# Configuração dos pagamentos

O checkout usa o Mercado Pago Checkout Pro. O cliente informa os dados de entrega na loja e conclui o pagamento no ambiente seguro do Mercado Pago. O site não coleta dados de cartão. O Mercado Pago apresenta os meios habilitados para a conta, como Pix e cartões.

## GitHub Pages para o site e Vercel para pagamentos

1. Crie um repositório público no GitHub e envie os arquivos desta pasta. O arquivo `.github/workflows/pages.yml` publica apenas os arquivos do site e `assets`; a função e as instruções de configuração não são copiadas para o site.
2. No GitHub, abra **Settings → Pages** e escolha **GitHub Actions** como fonte de publicação. O fluxo publica automaticamente a cada atualização da branch `main`.
3. Importe o mesmo repositório como projeto na Vercel para publicar também a função `api/create-preference.js`. A Vercel servirá uma cópia do site, mas o endereço do GitHub Pages será o site principal.
4. Anote os dois endereços públicos: o do GitHub Pages (pode incluir `/nome-do-repositorio`) e o domínio `.vercel.app` da API.
5. Na Vercel, abra **Project Settings → Environment Variables** e configure para **Production**:
   - `MERCADO_PAGO_ACCESS_TOKEN`: token de produção da conta de vendedor. Um token `TEST-` abre o ambiente de testes. Nunca coloque este token no repositório ou no JavaScript do site.
   - `PUBLIC_SITE_URL`: URL HTTPS completa do GitHub Pages, incluindo o caminho do repositório quando houver, por exemplo `https://usuario.github.io/fila-store`.
   - `STORE_ORIGIN`: somente a origem do GitHub Pages, sem caminho ou barra final, por exemplo `https://usuario.github.io`.
6. Configure `window.FILA_PAYMENT_API_BASE_URL` em `payment-config.js` com o domínio `.vercel.app` da API, sem adicionar `/api`. Envie essa alteração ao GitHub para atualizar o site.
7. Faça um novo deploy da API na Vercel depois de salvar as variáveis.

A taxa de entrega é fixa em R$ 12,00. A busca de endereço usa o CEP informado. Somente os produtos com preço confirmado no servidor podem ser pagos; os que aparecem como “Sob consulta” ficam bloqueados até receberem preço. Os pedidos e pagamentos devem ser acompanhados na conta do Mercado Pago; não há painel de pedidos, controle de estoque ou automação de envio neste site.
