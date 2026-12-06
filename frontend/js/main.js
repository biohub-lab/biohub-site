'use strict';

/**
 * BioHub-LAB — main.js
 * Interações compartilhadas da barra de ícones mobile do Alexandre:
 * tocar na aba já ativa rola suavemente de volta ao topo da página.
 */
document.addEventListener('DOMContentLoaded', () => {
    const linksAtivos = document.querySelectorAll('.barra-navegacao-mobile a[aria-current="page"]');
    linksAtivos.forEach((link) => {
        link.addEventListener('click', (evento) => {
            if (!window.location.hash) {
                evento.preventDefault();
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }
        });
    });
});
