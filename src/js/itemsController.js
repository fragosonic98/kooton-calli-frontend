import { resolveImageUrl } from './config.js';
import { loadCatalog } from './catalog.js';

export default class ItemsController {
    constructor() {
        this.items = [];
    }

    addItem(id, name, price, imgUrl, description, category, subcategory) {
        // Formatted price
        const formattedPrice = `$${Number(price).toFixed(2)} MXN`;

        const item = {
            id: id,
            name: name,
            price: formattedPrice, // Formatted price
            // This 'priceRaw' is needed for product.js
            priceRaw: Number(price), 
            imgUrl: resolveImageUrl(imgUrl),
            description: description,
            category: category,
            subcategory: subcategory
        };
        this.items.push(item);
    }

    getItemById(id) {
        return this.items.find(item => item.id === id);
    }

    /**
     * Loads the catalog (backend first, /data/items.json as fallback)
     * so ids match the ones used in the "Ver Producto" links.
     */
    async loadInitialItems() {
        try {
            const catalog = await loadCatalog();
            catalog.forEach(item => {
                this.addItem(
                    item.id,
                    item.name,
                    item.price,
                    item.imgUrl,
                    item.description,
                    item.category,
                    item.subcategory
                );
            });
        } catch (error) {
            console.error('Error al cargar el catálogo:', error);
        }
    }
}