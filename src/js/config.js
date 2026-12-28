// URL base de la API. Se define en .env.development (local) o en Netlify (producción).
export const API_BASE_URL =
    (import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1').replace(/\/+$/, '');

if (import.meta.env.PROD && !import.meta.env.VITE_API_URL) {
    console.error('Falta VITE_API_URL en Netlify (Site configuration > Environment variables). El sitio no podrá conectarse al backend.');
}

// Cloudinary (subida de imagenes desde el inventario). No son secretos:
// el preset es "unsigned" y solo permite subir a la carpeta kooton-calli.
export const CLOUDINARY_CLOUD_NAME =
    import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || 'qhgrhfdo';
export const CLOUDINARY_UPLOAD_PRESET =
    import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || 'kooton_calli_unsigned';

export const PRODUCTS_ENDPOINT = `${API_BASE_URL}/products`;
export const INVENTORY_ENDPOINT = `${API_BASE_URL}/inventories`;

/**
 * Devuelve una URL de imagen válida para el navegador.
 * - "https://..." se deja igual.
 * - "/img/..." se deja igual.
 * - "nombre.png" o "img/products-images/nombre.png" se resuelve a /img/products-images/nombre.png.
 * Se codifican acentos y espacios en el nombre del archivo.
 */
export function resolveImageUrl(imgUrl) {
    const fallback = '/img/products-images/default-product.png';
    if (!imgUrl || typeof imgUrl !== 'string' || !imgUrl.trim()) return fallback;

    let url = imgUrl.trim().replace(/\\/g, '/');
    if (/^(https?:)?\/\//i.test(url) || url.startsWith('data:')) return url;

    if (!url.startsWith('/')) {
        url = url.startsWith('img/') ? `/${url}` : `/img/products-images/${url}`;
    }
    // Evita codificar dos veces si ya viene codificada
    return encodeURI(decodeURI(url));
}
