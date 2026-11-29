//? USO: data-tamanho="12" data-numerico data-proximo="#senha"
export function ativarCamposFixos(raiz = document) {
    raiz.querySelectorAll("input[data-tamanho]").forEach(prepararCampo);
}

function proximoCampo(campo) {
    if (campo.dataset.proximo) return document.querySelector(campo.dataset.proximo);
    const controles = Array.from(campo.form?.elements ?? []).filter(
        (e) => ["INPUT", "SELECT", "TEXTAREA", "BUTTON"].includes(e.tagName)
            && !e.disabled && e.type !== "hidden" && e.getClientRects().length > 0
    );
    return controles[controles.indexOf(campo) + 1] || null;
}

function prepararCampo(campo) {
    const tamanho = Number(campo.dataset.tamanho);
    const soNumeros = campo.hasAttribute("data-numerico");

    campo.maxLength = tamanho;
    if (soNumeros) campo.inputMode = "numeric";

    campo.addEventListener("input", (evento) => {
        let valor = campo.value;
        if (soNumeros) valor = valor.replace(/[^0-9]/g, "");
        valor = valor.slice(0, tamanho);
        if (valor !== campo.value) campo.value = valor;

        //! SO PULA QUANDO A PESSOA DIGITA (NAO AO COLAR, APAGAR OU AUTOPREENCHER)
        const digitando = evento.inputType === "insertText" || evento.inputType === "insertCompositionText";
        if (digitando && valor.length === tamanho) proximoCampo(campo)?.focus();
    });
}
