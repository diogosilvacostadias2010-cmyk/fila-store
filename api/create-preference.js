const PRODUCTS = Object.freeze({
    "0": { title: "Camiseta FILA Classic", unitPriceCents: 9990 },
    "1": { title: "Camiseta FILA Basic", unitPriceCents: 8990 },
    "2": { title: "Camiseta FILA Sport", unitPriceCents: 11990 },
    "3": { title: "Camiseta FILA Logo", unitPriceCents: 10990 },
    "4": { title: "Calça FILA Sport", unitPriceCents: 18990 },
    "5": { title: "Bermuda FILA", unitPriceCents: 9990 },
    "6": { title: "Calça FILA Classic", unitPriceCents: 16990 },
    "7": { title: "Bermuda FILA Sport", unitPriceCents: 8990 }
});

const SHIPPING_FEE_CENTS = 1200;
const MERCADO_PAGO_URL = "https://api.mercadopago.com/checkout/preferences";

function respond(res, status, body) {
    return res.status(status).json(body);
}

function isRecord(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
}

function requiredText(value, label, maxLength) {
    if (typeof value !== "string") {
        throw new Error(`${label} é obrigatório.`);
    }

    const text = value.trim();
    if (!text || text.length > maxLength) {
        throw new Error(`${label} é obrigatório.`);
    }
    return text;
}

function getPublicSiteUrl() {
    const configuredUrl = process.env.PUBLIC_SITE_URL;
    if (!configuredUrl) {
        throw new Error("A URL pública da loja ainda não foi configurada no servidor.");
    }

    let url;
    try {
        url = new URL(configuredUrl);
    } catch (error) {
        throw new Error("A URL pública da loja configurada no servidor não é válida.");
    }

    const isLocalhost = url.hostname === "localhost" || url.hostname === "127.0.0.1";
    if (url.protocol !== "https:" && !(isLocalhost && url.protocol === "http:")) {
        throw new Error("A URL pública da loja deve usar HTTPS.");
    }
    if (url.search || url.hash) {
        throw new Error("A URL pública da loja não pode conter parâmetros ou fragmentos.");
    }

    return `${url.origin}${url.pathname.replace(/\/+$/, "")}`;
}

function buildPreference(body, siteUrl) {
    if (!isRecord(body) || !Array.isArray(body.items) || body.items.length === 0 || body.items.length > 30) {
        throw new Error("O carrinho está vazio ou inválido.");
    }

    const customer = body.customer;
    const address = body.address;
    if (!isRecord(customer) || !isRecord(address)) {
        throw new Error("Informe seus dados e o endereço de entrega.");
    }

    const fullName = requiredText(customer.name, "Nome completo", 120);
    const email = requiredText(customer.email, "E-mail", 254);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new Error("Informe um e-mail válido.");
    }

    let phone = requiredText(customer.phone, "Telefone", 20).replace(/\D/g, "");
    if (phone.startsWith("55") && (phone.length === 12 || phone.length === 13)) {
        phone = phone.slice(2);
    }
    if (!/^\d{10,11}$/.test(phone)) {
        throw new Error("Informe um telefone com DDD válido.");
    }

    const postalCode = requiredText(address.postalCode, "CEP", 12).replace(/\D/g, "");
    if (!/^\d{8}$/.test(postalCode)) {
        throw new Error("Informe um CEP válido com 8 números.");
    }

    const street = requiredText(address.street, "Rua", 120);
    const number = requiredText(address.number, "Número", 20);
    const complement = typeof address.complement === "string" ? address.complement.trim().slice(0, 100) : "";
    const neighborhood = requiredText(address.neighborhood, "Bairro", 100);
    const city = requiredText(address.city, "Cidade", 100);
    const state = requiredText(address.state, "Estado", 2).toUpperCase();
    if (!/^[A-Z]{2}$/.test(state)) {
        throw new Error("Informe a sigla do estado com 2 letras.");
    }

    const itemsById = new Map();
    for (const requestedItem of body.items) {
        if (!isRecord(requestedItem) || typeof requestedItem.id !== "string") {
            throw new Error("Há um produto inválido no carrinho.");
        }

        const product = PRODUCTS[requestedItem.id];
        if (!product) {
            throw new Error("Um produto do carrinho não tem preço confirmado ou não está mais disponível para compra.");
        }
        if (!Number.isSafeInteger(requestedItem.quantity) || requestedItem.quantity < 1 || requestedItem.quantity > 99) {
            throw new Error("A quantidade de um produto está inválida.");
        }

        const existing = itemsById.get(requestedItem.id);
        const quantity = (existing ? existing.quantity : 0) + requestedItem.quantity;
        if (quantity > 99) {
            throw new Error("A quantidade de um produto excede o limite permitido.");
        }
        itemsById.set(requestedItem.id, { product, quantity });
    }

    const items = Array.from(itemsById.values(), ({ product, quantity }) => ({
        title: product.title,
        quantity,
        unit_price: product.unitPriceCents / 100,
        currency_id: "BRL"
    }));

    const [firstName, ...surnameParts] = fullName.split(/\s+/);
    const phoneAreaCode = phone.slice(0, 2);
    const phoneNumber = phone.slice(2);
    const resultUrl = (status) => `${siteUrl}/?payment=${status}`;

    return {
        items,
        payer: {
            name: firstName,
            surname: surnameParts.join(" ") || firstName,
            email,
            phone: {
                area_code: phoneAreaCode,
                number: phoneNumber
            },
            address: {
                zip_code: postalCode,
                street_name: street,
                street_number: number,
                city_name: city,
                state_name: state
            }
        },
        shipments: {
            cost: SHIPPING_FEE_CENTS / 100,
            mode: "not_specified",
            receiver_address: {
                zip_code: postalCode,
                street_name: street,
                street_number: number,
                city_name: city,
                state_name: state,
                apartment: complement
            }
        },
        back_urls: {
            success: resultUrl("approved"),
            pending: resultUrl("pending"),
            failure: resultUrl("failed")
        },
        auto_return: "approved",
        metadata: {
            delivery_neighborhood: neighborhood,
            delivery_city: city,
            delivery_state: state,
            delivery_complement: complement
        }
    };
}

module.exports = async function handler(req, res) {
    const configuredOrigin = process.env.STORE_ORIGIN;
    let allowedOrigin = "";
    if (configuredOrigin) {
        try {
            allowedOrigin = new URL(configuredOrigin).origin;
        } catch (error) {
            return respond(res, 503, { error: "A origem pública da loja não está configurada corretamente." });
        }
    }

    if (!allowedOrigin) {
        return respond(res, 503, { error: "A origem pública da loja ainda não foi configurada no servidor." });
    }

    res.setHeader("Access-Control-Allow-Origin", allowedOrigin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");

    if (req.headers.origin !== allowedOrigin) {
        return respond(res, 403, { error: "Esta origem não está autorizada a iniciar pagamentos." });
    }

    if (req.method === "OPTIONS") {
        return res.status(204).end();
    }
    if (req.method !== "POST") {
        res.setHeader("Allow", "POST, OPTIONS");
        return respond(res, 405, { error: "Método não permitido." });
    }

    const accessToken = process.env.MERCADO_PAGO_ACCESS_TOKEN;
    if (!accessToken) {
        return respond(res, 503, { error: "O pagamento ainda não está configurado no servidor." });
    }

    let siteUrl;
    try {
        siteUrl = getPublicSiteUrl();
        if (new URL(siteUrl).origin !== allowedOrigin) {
            return respond(res, 503, { error: "A URL pública e a origem da loja precisam ser iguais." });
        }
    } catch (error) {
        return respond(res, 503, { error: error.message });
    }

    let preference;
    try {
        let body = req.body;
        if (typeof body === "string") {
            body = JSON.parse(body);
        }
        preference = buildPreference(body, siteUrl);
    } catch (error) {
        return respond(res, 400, { error: error.message });
    }

    let mercadoPagoResponse;
    try {
        mercadoPagoResponse = await fetch(MERCADO_PAGO_URL, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(preference),
            signal: AbortSignal.timeout(10000)
        });
    } catch (error) {
        console.error("Não foi possível conectar ao Mercado Pago:", error.message);
        return respond(res, 502, { error: "Não foi possível conectar ao Mercado Pago. Tente novamente." });
    }

    let mercadoPagoResult;
    try {
        mercadoPagoResult = await mercadoPagoResponse.json();
    } catch (error) {
        console.error("O Mercado Pago retornou uma resposta inválida:", mercadoPagoResponse.status);
        return respond(res, 502, { error: "O Mercado Pago retornou uma resposta inválida. Tente novamente." });
    }

    if (!mercadoPagoResponse.ok) {
        const causes = Array.isArray(mercadoPagoResult.cause)
            ? mercadoPagoResult.cause
                .filter(isRecord)
                .map((cause) => ({
                    code: typeof cause.code === "string" || typeof cause.code === "number" ? String(cause.code) : "",
                    description: typeof cause.description === "string" ? cause.description.slice(0, 200) : ""
                }))
                .filter((cause) => cause.code || cause.description)
            : [];
        const providerError = typeof mercadoPagoResult.error === "string" ? mercadoPagoResult.error.slice(0, 100) : "";
        const providerMessage = typeof mercadoPagoResult.message === "string" ? mercadoPagoResult.message.slice(0, 200) : "";

        console.error("A criação do checkout no Mercado Pago falhou:", JSON.stringify({
            status: mercadoPagoResponse.status,
            error: providerError,
            message: providerMessage,
            causes
        }));

        if (mercadoPagoResponse.status === 401 || mercadoPagoResponse.status === 403) {
            return respond(res, 502, {
                error: "O Mercado Pago recusou a credencial. Confira na Vercel se MERCADO_PAGO_ACCESS_TOKEN é o Access Token de produção da conta vendedora e faça um novo deploy."
            });
        }

        const causeDetails = causes
            .map((cause) => [cause.code, cause.description].filter(Boolean).join(": "))
            .join("; ");
        const detail = causeDetails || providerMessage || providerError;
        return respond(res, 502, {
            error: detail
                ? `O Mercado Pago recusou o checkout (HTTP ${mercadoPagoResponse.status}): ${detail}`
                : `O Mercado Pago recusou o checkout (HTTP ${mercadoPagoResponse.status}). Consulte os logs da função na Vercel.`
        });
    }

    const useSandbox = accessToken.startsWith("TEST-");
    const checkoutUrl = useSandbox ? mercadoPagoResult.sandbox_init_point : mercadoPagoResult.init_point;
    let checkoutHost = "";
    try {
        checkoutHost = new URL(checkoutUrl).hostname;
    } catch (error) {
        return respond(res, 502, { error: "O Mercado Pago retornou um endereço de pagamento inválido." });
    }

    if (!["www.mercadopago.com.br", "mercadopago.com.br", "sandbox.mercadopago.com.br"].includes(checkoutHost)) {
        return respond(res, 502, { error: "O Mercado Pago retornou um endereço de pagamento não reconhecido." });
    }

    return respond(res, 200, { initPoint: checkoutUrl });
};
