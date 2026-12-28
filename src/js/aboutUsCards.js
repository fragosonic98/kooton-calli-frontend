// Tarjetas del equipo (aboutUs.html).
// Con mouse la tarjeta gira al pasar el cursor (CSS). En pantallas táctiles no hay hover:
// un toque voltea la tarjeta y otro toque sobre ella regresa a la imagen.
const hasMouseHover = window.matchMedia('(hover: hover) and (pointer: fine)');

document.querySelectorAll('.team-members .card').forEach(card => {
    card.addEventListener('click', event => {
        if (hasMouseHover.matches) return;
        // El botón "Ver Perfil" abre el enlace; no debe voltear la tarjeta
        if (event.target.closest('a')) return;
        card.classList.toggle('flipped');
    });
});
