// Contador de artículos del carrito en el header.
// El carrito vive en localStorage('cart') como [{ id, size, quantity, ... }].

export const CART_UPDATED_EVENT = 'cart:updated';

export function getCartCount() {
    try {
        const cart = JSON.parse(localStorage.getItem('cart')) || [];
        return cart.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
    } catch {
        return 0;
    }
}

export function updateCartBadge() {
    const badge = document.getElementById('cart-count');
    if (!badge) return;
    const count = getCartCount();
    badge.textContent = count > 99 ? '99+' : String(count);
    badge.hidden = count === 0;
}

// Llamar después de modificar localStorage('cart') en la misma pestaña
export function notifyCartUpdated() {
    window.dispatchEvent(new Event(CART_UPDATED_EVENT));
}

window.addEventListener(CART_UPDATED_EVENT, updateCartBadge);
// Cambios hechos en otra pestaña
window.addEventListener('storage', (e) => {
    if (e.key === 'cart' || e.key === null) updateCartBadge();
});
