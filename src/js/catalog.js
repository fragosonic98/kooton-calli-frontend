// Catálogo único para todas las páginas (carruseles, listado y detalle).
// Usa el backend y, si no responde o viene vacío, /data/items.json.
// Así los ids de los enlaces "Ver Producto" coinciden con los de la página de producto.
import { PRODUCTS_ENDPOINT, INVENTORY_ENDPOINT, resolveImageUrl } from './config.js';

const BACKEND_TIMEOUT_MS = 5000;

async function fetchFromBackend() {
    const options = { signal: AbortSignal.timeout(BACKEND_TIMEOUT_MS) };
    const [productResponse, inventoryResponse] = await Promise.all([
        fetch(PRODUCTS_ENDPOINT, options),
        fetch(INVENTORY_ENDPOINT, options)
    ]);
    if (!productResponse.ok || !inventoryResponse.ok) {
        throw new Error(`Backend respondió ${productResponse.status}/${inventoryResponse.status}`);
    }

    const products = await productResponse.json();
    const inventories = await inventoryResponse.json();
    if (!Array.isArray(products) || products.length === 0) {
        throw new Error('El backend no tiene productos');
    }

    // Precio por producto: el primer registro de inventario que lo tenga
    const priceMap = new Map();
    (Array.isArray(inventories) ? inventories : []).forEach(inv => {
        if (!priceMap.has(inv.idProduct)) priceMap.set(inv.idProduct, inv.productPrice);
    });

    return products.map(p => ({
        id: p.id,
        name: p.name,
        price: Number(priceMap.get(p.id)) || 0,
        imgUrl: resolveImageUrl(p.imgUrl),
        description: p.description || '',
        category: p.category,
        subcategory: p.subcategory
    }));
}

async function fetchFromLocal() {
    const response = await fetch('/data/items.json');
    if (!response.ok) throw new Error(`items.json respondió ${response.status}`);
    const items = await response.json();
    return items.map(item => ({
        id: item.id,
        name: item.name,
        price: Number(item.price) || 0,
        imgUrl: resolveImageUrl(item.img),
        description: item.description || '',
        category: item.category,
        subcategory: item.subcategory
    }));
}

let catalogPromise = null;

/** Devuelve [{ id, name, price, imgUrl, description, category, subcategory }] */
export function loadCatalog() {
    if (!catalogPromise) {
        catalogPromise = fetchFromBackend().catch(error => {
            console.warn('Backend no disponible, usando /data/items.json:', error.message);
            return fetchFromLocal();
        });
    }
    return catalogPromise;
}
