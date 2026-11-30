//? CAMPO DE DATA COM MASCARA dd/mm/aaaa

//? ISSO PARA FUNCOES PURAS, SEM DOM

//? bruto = E O VALOR QUE SE TEM DE ENTRADA NO MOMENTO DA CHAMADA.
//?  apagando = FOI UM BACKSPACE/DELETE ;  digitosAntes = DIGITOS DE ANTES
export function mascararData(bruto, apagando, digitosAntes) {
    //!"2026-11-14" (FORMATO DO CALENDARIO):
    //! VIRA 14112026

    const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(bruto.trim());
    let digitos = iso ? iso[3] + iso[2] + iso[1] : bruto.replace(/\D/g, "");
    digitos = digitos.slice(0, 8);

    //? BACKSPACE CONSEGUE TIRAR TAMBEM O DIGITO ALEM DA BARRA NO FORMATO
    if (apagando && digitos === digitosAntes) digitos = digitos.slice(0, -1);

    let texto = digitos;
    if (digitos.length >= 4) texto = `${digitos.slice(0, 2)}/${digitos.slice(2, 4)}/${digitos.slice(4)}`;
    else if (digitos.length >= 2) texto = `${digitos.slice(0, 2)}/${digitos.slice(2)}`;

    return { digitos, texto };
}

//? "14/11/2026" -> "2026-11-14". DEVOLVE null SE NAO FOR DATA REAL (EX.: 31/02)
export function dataParaIso(texto) {
    const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(texto.trim());
    if (!m) return null;
    const dia = Number(m[1]);
    const mes = Number(m[2]);
    const ano = Number(m[3]);
    if (ano < 1900 || ano > 2100) return null; //! FEITO:RAPHAEL - FUNCIONA POREM PODE DAR ERRO FUTURO - SE DAR ERRO CORRIGIR ENTRADA

    const d = new Date(Date.UTC(ano, mes - 1, dia));
    const existe = d.getUTCFullYear() === ano && d.getUTCMonth() === mes - 1 && d.getUTCDate() === dia;
    return existe ? `${m[3]}-${m[2]}-${m[1]}` : null;
}

//? "2026-11-14" -> "14/11/2026"
export function isoParaTexto(iso) {
    const [ano, mes, dia] = iso.split("-");
    return `${dia}/${mes}/${ano}`;
}
