/**
 * Carrusel de productos destacados de las páginas de categoría.
 * Uso: initFeaturedCarousel('Hombre') o initFeaturedCarousel('Mujer').
 */
import { loadCatalog } from './catalog.js';

const FALLBACK_IMAGE = '/img/products-images/default-product.png';

export async function initFeaturedCarousel(category) {
    try {
        const catalog = await loadCatalog();
        const featured = catalog.filter(product => product.category === category).slice(0, 10);

        generateCarousel(featured, 'carousel-inner-desktop', 5);
        generateCarousel(featured, 'carousel-inner-mobile', 1);
    } catch (error) {
        console.error('Error loading featured products:', error);
    }
}

function generateCarousel(products, containerId, itemsPerSlide) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const slides = [];
    for (let i = 0; i < products.length; i += itemsPerSlide) {
        slides.push(products.slice(i, i + itemsPerSlide));
    }

    container.innerHTML = slides.map((slideProducts, index) => {
        const cards = slideProducts.map(product => {
            const colClass = itemsPerSlide === 5 ? 'col-lg-5col' : `col-md-${12 / itemsPerSlide}`;
            return `
                <div class="${colClass} col-12 d-flex justify-content-center">
                    <div class="card h-100 w-100 shadow-lg border-2 rounded-4 d-flex flex-column featured-product-card">
                        <div class="card-img-container p-3 d-flex align-items-center justify-content-center">
                            <img src="${product.imgUrl}"
                                 class="img-fluid rounded-4 product-carousel-image"
                                 alt="Image of ${product.name}"
                                 onerror="this.onerror=null; this.src='${FALLBACK_IMAGE}'">
                        </div>
                        <div class="card-body text-center d-flex flex-column p-3">
                            <h5 class="card-title flex-grow-0">${product.name}</h5>
                            <p class="fw-bold mt-2 mb-3 flex-grow-0">$${product.price.toFixed(2)} MXN</p>
                            <div class="mt-auto">
                                <a href="/html/product.html?id=${product.id}" class="d-grid product-link">
                                    <button type="button" class="fw-bold rounded-pill p-2 w-100 shadow-sm button__product">
                                        Ver Producto
                                    </button>
                                </a>
                            </div>
                        </div>
                    </div>
                </div>`;
        }).join('');

        return `
            <div class="carousel-item ${index === 0 ? 'active' : ''}">
                <div class="row g-2 justify-content-center align-items-stretch">${cards}</div>
            </div>`;
    }).join('');
}
