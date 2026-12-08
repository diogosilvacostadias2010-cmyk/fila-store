(() => {
    const storageKey = "fila-store-cart";
    const cartDialog = document.querySelector(".cart-dialog");
    const cartItems = document.querySelector(".cart-items");
    const cartCount = document.querySelector("#cart-count");
    const cartSubtotal = document.querySelector(".cart-subtotal-value");
    const cartShipping = document.querySelector(".cart-shipping-value");
    const cartTotal = document.querySelector(".cart-grand-total");
    const cartStatus = document.querySelector(".cart-status");
    const cartToggle = document.querySelector(".cart-toggle");
    const cartClose = document.querySelector(".cart-close");
    const cartContinue = document.querySelector(".cart-continue");
    const checkoutForm = document.querySelector(".checkout-form");
    const checkoutBlocked = document.querySelector(".checkout-blocked");
    const checkoutFormStatus = document.querySelector(".checkout-form-status");
    const checkoutButton = document.querySelector(".checkout-submit");
    const postalCodeInput = checkoutForm && checkoutForm.elements.namedItem("postalCode");
    const postalCodeStatus = document.querySelector(".cep-status");
    const shippingFeeCents = 1200;
    const currency = new Intl.NumberFormat("pt-BR", {
        style: "currency",
        currency: "BRL"
    });

    if (!cartDialog || !cartItems || !cartCount || !cartSubtotal || !cartShipping || !cartTotal || !cartStatus || !cartToggle || !cartClose || !cartContinue || !checkoutForm || !checkoutBlocked || !checkoutFormStatus || !checkoutButton || !postalCodeInput || !postalCodeStatus) {
        console.error("O carrinho não foi inicializado: faltam elementos obrigatórios no HTML.");
        return;
    }

    let cart = [];
    let statusMessage = "";

    try {
        const savedCart = localStorage.getItem(storageKey);
        if (savedCart) {
            const parsedCart = JSON.parse(savedCart);
            if (!Array.isArray(parsedCart) || parsedCart.some((item) =>
                !item ||
                typeof item.id !== "string" ||
                typeof item.name !== "string" ||
                typeof item.image !== "string" ||
                (item.price !== null && (!Number.isSafeInteger(item.price) || item.price < 0)) ||
                !Number.isSafeInteger(item.quantity) ||
                item.quantity < 1
            )) {
                throw new Error("Carrinho salvo inválido.");
            }
            cart = parsedCart;
        }
    } catch (error) {
        statusMessage = "Não foi possível carregar o carrinho salvo. Os novos itens ainda podem ser adicionados nesta visita.";
    }

    function renderCart() {
        const itemCount = cart.reduce((total, item) => total + item.quantity, 0);
        const subtotal = cart.reduce((total, item) => total + item.price * item.quantity, 0);
        const hasUnpricedItems = cart.some((item) => item.price === null);
        cartCount.textContent = String(itemCount);
        cartSubtotal.textContent = hasUnpricedItems ? "Sob consulta" : currency.format(subtotal / 100);
        cartShipping.textContent = cart.length > 0 ? currency.format(shippingFeeCents / 100) : currency.format(0);
        cartTotal.textContent = hasUnpricedItems
            ? "Sob consulta"
            : currency.format((subtotal + (cart.length > 0 ? shippingFeeCents : 0)) / 100);
        cartStatus.textContent = statusMessage;
        checkoutForm.hidden = cart.length === 0 || hasUnpricedItems;
        checkoutBlocked.hidden = cart.length === 0 || !hasUnpricedItems;
        if (cart.length === 0 || hasUnpricedItems) {
            checkoutForm.reset();
            checkoutFormStatus.textContent = "";
            postalCodeStatus.textContent = "";
        }
        cartItems.replaceChildren();

        if (cart.length === 0) {
            const emptyMessage = document.createElement("p");
            emptyMessage.className = "cart-empty";
            emptyMessage.textContent = "Seu carrinho está vazio.";
            cartItems.append(emptyMessage);
            return;
        }

        cart.forEach((item) => {
            const row = document.createElement("article");
            row.className = "cart-item";

            const image = document.createElement("img");
            image.src = item.image;
            image.alt = "";
            image.loading = "lazy";

            const info = document.createElement("div");
            info.className = "cart-item-info";

            const name = document.createElement("h3");
            name.textContent = item.name;

            const price = document.createElement("span");
            price.className = "cart-item-price";
            price.textContent = item.price === null ? "Sob consulta" : currency.format(item.price / 100);

            const controls = document.createElement("div");
            controls.className = "cart-item-controls";

            const quantity = document.createElement("div");
            quantity.className = "cart-quantity";

            const decrease = createActionButton("−", "Diminuir quantidade", "decrease", item.id);
            const quantityValue = document.createElement("span");
            quantityValue.textContent = String(item.quantity);
            const increase = createActionButton("+", "Aumentar quantidade", "increase", item.id);
            quantity.append(decrease, quantityValue, increase);

            const remove = createActionButton("REMOVER", `Remover ${item.name}`, "remove", item.id);
            remove.className = "cart-remove";
            controls.append(quantity, remove);
            info.append(name, price, controls);
            row.append(image, info);
            cartItems.append(row);
        });
    }

    function createActionButton(label, accessibleName, action, id) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = label;
        button.setAttribute("aria-label", accessibleName);
        button.dataset.cartAction = action;
        button.dataset.productId = id;
        return button;
    }

    function saveCart() {
        try {
            localStorage.setItem(storageKey, JSON.stringify(cart));
        } catch (error) {
            statusMessage = "O carrinho está atualizado nesta página, mas o navegador não conseguiu salvá-lo para a próxima visita.";
        }
        renderCart();
    }

    function openCart() {
        if (!cartDialog.open) {
            cartDialog.showModal();
        }
    }

    let lastPostalCodeLookup = "";
    postalCodeInput.addEventListener("input", () => {
        const postalCode = postalCodeInput.value.replace(/\D/g, "");
        if (postalCode !== lastPostalCodeLookup) {
            lastPostalCodeLookup = "";
            postalCodeStatus.textContent = "";
        }
    });

    postalCodeInput.addEventListener("blur", async () => {
        const postalCode = postalCodeInput.value.replace(/\D/g, "");
        if (!/^\d{8}$/.test(postalCode) || postalCode === lastPostalCodeLookup) {
            return;
        }

        lastPostalCodeLookup = postalCode;
        postalCodeStatus.textContent = "Consultando CEP...";
        try {
            const response = await fetch(`https://viacep.com.br/ws/${postalCode}/json/`, {
                headers: { Accept: "application/json" }
            });
            if (!response.ok) {
                throw new Error(`Consulta de CEP retornou HTTP ${response.status}.`);
            }

            const result = await response.json();
            if (result.erro) {
                postalCodeStatus.textContent = "CEP não encontrado. Confira o número ou preencha o endereço manualmente.";
                return;
            }

            checkoutForm.elements.namedItem("street").value = result.logradouro || "";
            checkoutForm.elements.namedItem("neighborhood").value = result.bairro || "";
            checkoutForm.elements.namedItem("city").value = result.localidade || "";
            checkoutForm.elements.namedItem("state").value = result.uf || "";
            postalCodeStatus.textContent = "Endereço encontrado. Confira os dados e informe o número.";
        } catch (error) {
            console.error("Não foi possível consultar o CEP:", error.message);
            postalCodeStatus.textContent = "Não foi possível consultar o CEP agora. Preencha o endereço manualmente.";
        }
    });

    checkoutForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        checkoutFormStatus.textContent = "";

        if (cart.length === 0 || cart.some((item) => item.price === null)) {
            checkoutFormStatus.textContent = "Defina os preços de todos os produtos antes de continuar.";
            return;
        }

        const apiBaseUrl = window.FILA_PAYMENT_API_BASE_URL;
        if (typeof apiBaseUrl !== "string" || !apiBaseUrl.trim()) {
            checkoutFormStatus.textContent = "O checkout ainda precisa ser publicado e configurado na Vercel.";
            return;
        }

        let endpoint;
        try {
            const apiBase = new URL(apiBaseUrl);
            const localHost = apiBase.hostname === "localhost" || apiBase.hostname === "127.0.0.1";
            if (apiBase.protocol !== "https:" && !(localHost && apiBase.protocol === "http:")) {
                throw new Error("A API de pagamento precisa usar HTTPS.");
            }
            endpoint = new URL("/api/create-preference", apiBase).toString();
        } catch (error) {
            checkoutFormStatus.textContent = error.message || "A URL da API de pagamento não é válida.";
            return;
        }

        const formData = new FormData(checkoutForm);
        const value = (name) => String(formData.get(name) || "").trim();
        const requestBody = {
            items: cart.map((item) => ({ id: item.id, quantity: item.quantity })),
            customer: {
                name: value("fullName"),
                email: value("email"),
                phone: value("phone")
            },
            address: {
                postalCode: value("postalCode"),
                street: value("street"),
                number: value("number"),
                complement: value("complement"),
                neighborhood: value("neighborhood"),
                city: value("city"),
                state: value("state").toUpperCase()
            }
        };

        checkoutButton.disabled = true;
        checkoutButton.textContent = "CONECTANDO AO MERCADO PAGO...";
        try {
            const response = await fetch(endpoint, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(requestBody)
            });

            let result;
            try {
                result = await response.json();
            } catch (error) {
                throw new Error("A resposta do servidor de pagamento não pôde ser lida.");
            }
            if (!response.ok) {
                throw new Error(result.error || "Não foi possível iniciar o pagamento.");
            }

            const paymentUrl = new URL(result.initPoint);
            if (paymentUrl.protocol !== "https:" || !["www.mercadopago.com.br", "mercadopago.com.br", "sandbox.mercadopago.com.br"].includes(paymentUrl.hostname)) {
                throw new Error("O Mercado Pago retornou um endereço de pagamento inválido.");
            }
            window.location.assign(paymentUrl.toString());
        } catch (error) {
            console.error("Não foi possível iniciar o checkout:", error.message);
            checkoutFormStatus.textContent = error.message || "Não foi possível iniciar o pagamento. Tente novamente.";
        } finally {
            checkoutButton.disabled = false;
            checkoutButton.textContent = "CONTINUAR PARA PAGAMENTO";
        }
    });

    let legacyProductIndex = 0;
    document.querySelectorAll(".produto").forEach((product) => {
        if (product.dataset.productId) {
            const reservedIndex = Number(product.dataset.productId);
            if (Number.isSafeInteger(reservedIndex) && reservedIndex >= legacyProductIndex) {
                legacyProductIndex = reservedIndex + 1;
            }
            return;
        }
        product.dataset.productId = String(legacyProductIndex);
        legacyProductIndex += 1;
    });

    document.querySelectorAll(".comprar").forEach((button) => {
        button.addEventListener("click", (event) => {
            event.preventDefault();
            const product = button.closest(".produto");
            const name = product && product.querySelector("h3");
            const price = product && product.querySelector(".preco");
            const image = product && product.querySelector("img");
            const productId = product && product.dataset.productId;
            const priceText = price && price.textContent.trim();
            const priceMatch = priceText && priceText.match(/([\d.]+,\d{2})/);
            const isPriceByConsultation = priceText && /sob consulta/i.test(priceText);

            if (!name || !image || !productId || (!priceMatch && !isPriceByConsultation)) {
                statusMessage = "Não foi possível adicionar este produto. Confira os dados do produto e tente novamente.";
                renderCart();
                openCart();
                return;
            }

            const priceInCents = priceMatch
                ? Math.round(Number(priceMatch[1].replace(/\./g, "").replace(",", ".")) * 100)
                : null;
            if (priceInCents !== null && (!Number.isSafeInteger(priceInCents) || priceInCents < 0)) {
                statusMessage = "O preço deste produto não está válido. Não foi adicionado ao carrinho.";
                renderCart();
                openCart();
                return;
            }

            const existing = cart.find((item) => item.id === productId);
            if (existing) {
                existing.quantity += 1;
            } else {
                cart.push({
                    id: productId,
                    name: name.textContent.trim(),
                    price: priceInCents,
                    image: image.currentSrc || image.src,
                    quantity: 1
                });
            }

            statusMessage = `${name.textContent.trim()} adicionado ao carrinho.`;
            saveCart();
            openCart();
        });
    });

    cartToggle.addEventListener("click", openCart);
    cartClose.addEventListener("click", () => cartDialog.close());
    cartContinue.addEventListener("click", () => cartDialog.close());

    cartItems.addEventListener("click", (event) => {
        const button = event.target.closest("[data-cart-action]");
        if (!button) {
            return;
        }

        const item = cart.find((entry) => entry.id === button.dataset.productId);
        if (!item) {
            return;
        }

        if (button.dataset.cartAction === "increase") {
            item.quantity += 1;
        } else if (button.dataset.cartAction === "decrease") {
            item.quantity -= 1;
            if (item.quantity < 1) {
                cart = cart.filter((entry) => entry.id !== item.id);
            }
        } else if (button.dataset.cartAction === "remove") {
            cart = cart.filter((entry) => entry.id !== item.id);
        }

        statusMessage = "Carrinho atualizado.";
        saveCart();
    });

    cartDialog.addEventListener("click", (event) => {
        if (event.target === cartDialog) {
            cartDialog.close();
        }
    });

    renderCart();
})();
