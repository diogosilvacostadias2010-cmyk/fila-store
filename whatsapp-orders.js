(() => {
    const whatsappNumber = "5521968403362";

    document.querySelectorAll(".produto").forEach((product) => {
        const button = product.querySelector(".comprar");
        const name = product.querySelector("h3");
        const price = product.querySelector(".preco");

        if (!button || !name || !price) {
            console.error("Não foi possível preparar o pedido pelo WhatsApp: faltam dados do produto.");
            return;
        }

        const message = [
            "Olá! Tenho interesse neste produto da FILA Store:",
            `Produto: ${name.textContent.trim()}`,
            `Preço informado: ${price.textContent.trim()}`,
            "Forma de pagamento (responda com o número):",
            "1. Pix",
            "2. Crédito/Débito",
            "Pode confirmar a disponibilidade e o valor da entrega?"
        ].join("\n");

        button.href = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
        button.target = "_blank";
        button.rel = "noopener noreferrer";
        button.setAttribute("aria-label", `Consultar ${name.textContent.trim()} pelo WhatsApp`);
    });
})();
