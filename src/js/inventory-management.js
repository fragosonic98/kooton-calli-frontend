// La URL de la API viene de config.js (.env.development en local, variable VITE_API_URL en Netlify)
import {
    PRODUCTS_ENDPOINT as endPointProducts,
    INVENTORY_ENDPOINT as endPointInventory,
    resolveImageUrl,
    CLOUDINARY_CLOUD_NAME,
    CLOUDINARY_UPLOAD_PRESET
} from './config.js';
import { isAdmin, authHeaders, handleAuthError, logout } from './auth.js';

// Respaldo de la guardia del HTML: sin sesion de Admin no se carga nada.
if (!isAdmin()) {
    logout();
}

// Categorias y subcategorias que usan los filtros de la tienda
// (enlaces de womenCategory.html / menCategory.html y productList.js).
const CATEGORIES = ['Mujer', 'Hombre', 'Unisex'];
const SUBCATEGORIES = ['Playeras', 'Suéteres', 'Parte inferior'];

const IMAGE_EXTENSIONS = /\.(jpe?g|png|webp|gif|avif)$/i;

// Datos combinados (inventario + producto) de la tabla
let allInventoryData = [];

// --- Utilidades ---

/** Escapa texto antes de insertarlo como HTML. */
function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

/**
 * Limpia lo que escribe el admin en el campo de imagen:
 *  - "https://..." se deja igual.
 *  - Rutas de Windows o del proyecto ("...\public\img\products-images\foto.jpg")
 *    se recortan a "/img/products-images/foto.jpg".
 *  - Solo el nombre ("foto.jpg") se completa a "/img/products-images/foto.jpg".
 */
function normalizeImgUrl(raw) {
    let url = (raw || '').trim().replace(/\\/g, '/');
    if (!url || /^https?:\/\//i.test(url)) return url;

    const imgIndex = url.toLowerCase().indexOf('img/');
    if (imgIndex >= 0) {
        url = '/' + url.substring(imgIndex);
    } else if (!url.startsWith('/')) {
        url = '/img/products-images/' + url;
    }
    return url;
}

/** Devuelve un mensaje de error o '' si la URL es valida. */
function validateImgUrl(url) {
    if (!url) return 'Escribe la ruta o el enlace de la imagen.';
    if (/^https?:\/\//i.test(url)) return '';
    if (!IMAGE_EXTENSIONS.test(url)) return 'Falta la extensión del archivo (.jpg, .png, .webp).';
    return '';
}

/** Llena un <select> con opciones; si el valor actual no esta en la lista, lo agrega para no perderlo. */
function fillSelect(select, options, current = '') {
    const values = [...options];
    if (current && !values.includes(current)) values.push(current);

    select.innerHTML = '<option value="" disabled>Selecciona...</option>' +
        values.map(v => {
            const label = options.includes(v) ? v : `${v} (actual, no coincide con los filtros)`;
            return `<option value="${escapeHtml(v)}">${escapeHtml(label)}</option>`;
        }).join('');
    select.value = current || '';
}

/** Conecta un campo de imagen con su vista previa y validacion. */
function setupImageField(input) {
    const preview = document.getElementById(input.dataset.preview);

    const refresh = () => {
        const url = normalizeImgUrl(input.value);
        const error = validateImgUrl(url);
        input.setCustomValidity(error);

        if (!preview) return;
        if (error) {
            preview.classList.add('d-none');
            preview.removeAttribute('src');
            return;
        }
        preview.onload = () => { preview.classList.remove('d-none'); input.setCustomValidity(''); };
        preview.onerror = () => {
            preview.classList.add('d-none');
            input.setCustomValidity('No se encontró la imagen en esa ruta.');
        };
        preview.src = resolveImageUrl(url);
    };

    input.addEventListener('input', refresh);
    input.addEventListener('blur', () => {
        input.value = normalizeImgUrl(input.value);
        refresh();
    });
    input.refreshPreview = refresh;
}

// --- Subida de imagenes a Cloudinary ---

const UPLOAD_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const UPLOAD_MAX_BYTES = 2 * 1024 * 1024; // 2 MB

/** Sube un archivo a Cloudinary con el preset unsigned y devuelve la URL https. */
async function uploadToCloudinary(file) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);

    const response = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`, {
        method: 'POST',
        body: formData
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.secure_url) {
        throw new Error(data?.error?.message || `Error ${response.status} al subir la imagen`);
    }
    return data.secure_url;
}

/**
 * Convierte un .js-dropzone en zona para arrastrar o elegir imagen.
 * Al terminar, escribe la URL en el campo indicado por data-target y refresca la vista previa.
 */
function setupDropzone(zone) {
    const fileInput = zone.querySelector('input[type="file"]');
    const status = zone.querySelector('.img-dropzone__status');
    const target = document.getElementById(zone.dataset.target);
    const form = zone.closest('form');
    const submitButton = form ? document.querySelector(`button[type="submit"][form="${form.id}"]`) : null;
    let uploading = false;

    const setStatus = (text, type = '') => {
        status.textContent = text;
        status.classList.toggle('is-error', type === 'error');
        status.classList.toggle('is-ok', type === 'ok');
    };

    const handleFile = async (file) => {
        if (!file || uploading) return;
        if (!UPLOAD_TYPES.includes(file.type)) {
            setStatus('Formato no permitido. Usa JPG, PNG o WEBP.', 'error');
            return;
        }
        if (file.size > UPLOAD_MAX_BYTES) {
            setStatus(`La imagen pesa ${(file.size / 1024 / 1024).toFixed(1)} MB. El máximo es 2 MB.`, 'error');
            return;
        }

        uploading = true;
        zone.classList.add('is-uploading');
        if (submitButton) submitButton.disabled = true;
        setStatus(`Subiendo ${file.name}...`);

        try {
            const url = await uploadToCloudinary(file);
            target.value = url;
            target.refreshPreview?.();
            setStatus('Imagen subida.', 'ok');
        } catch (error) {
            console.error('Error subiendo imagen:', error);
            setStatus('No se pudo subir la imagen. Intenta de nuevo o pega una URL.', 'error');
        } finally {
            uploading = false;
            zone.classList.remove('is-uploading');
            if (submitButton) submitButton.disabled = false;
            fileInput.value = '';
        }
    };

    zone.addEventListener('click', () => fileInput.click());
    zone.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            fileInput.click();
        }
    });
    fileInput.addEventListener('change', () => handleFile(fileInput.files[0]));

    zone.addEventListener('dragover', (e) => {
        e.preventDefault();
        zone.classList.add('is-dragover');
    });
    zone.addEventListener('dragleave', () => zone.classList.remove('is-dragover'));
    zone.addEventListener('drop', (e) => {
        e.preventDefault();
        zone.classList.remove('is-dragover');
        handleFile(e.dataTransfer.files[0]);
    });

    zone.resetStatus = () => setStatus('');
}

// --- Datos ---

/**
 * Trae productos e inventarios y los combina.
 * (Productos: nombre/descripcion/imagen. Inventario: precio/cantidad/talla.)
 */
async function fetchCombinedData() {
    const [productResponse, inventoryResponse] = await Promise.all([
        fetch(endPointProducts),
        fetch(endPointInventory)
    ]);

    if (!productResponse.ok || !inventoryResponse.ok) {
        throw new Error('Error fetching data from one or more endpoints');
    }

    const products = await productResponse.json();
    const inventories = await inventoryResponse.json();

    const productMap = new Map(products.map(p => [p.id, p]));

    return inventories.map(inv => {
        const product = productMap.get(inv.idProduct) || {};
        return {
            ...inv,                    // id (inventario), productPrice, quantity, productSize, barCode, idProduct
            name: product.name,
            description: product.description,
            category: product.category,
            subcategory: product.subcategory,
            imgUrl: product.imgUrl
        };
    });
}

/** Carga los datos y llena la tabla. */
async function loadTable() {
    try {
        allInventoryData = await fetchCombinedData();
        renderRows(allInventoryData);
    } catch (error) {
        console.error('Error cargando la tabla: ', error);
    }
}

function renderRows(items) {
    const tableBody = document.getElementById('tableBody');
    if (!tableBody) return;

    if (items.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="8" class="text-center">No se encontraron productos</td></tr>';
        return;
    }
    tableBody.innerHTML = items.map(rowHtml).join('');
}

function rowHtml(item) {
    const img = item.imgUrl
        ? `<img src="${escapeHtml(resolveImageUrl(item.imgUrl))}" alt="${escapeHtml(item.name)}" style="width: 50px; height: 50px; object-fit: cover;">`
        : 'Sin imagen';

    return `
        <tr>
            <td>${escapeHtml(item.idProduct ?? 'N/A')}</td>
            <td>${escapeHtml(item.name || 'N/A')}</td>
            <td>$${Number(item.productPrice || 0).toFixed(2)}</td>
            <td>${img}</td>
            <td>${escapeHtml(item.description || 'Sin descripción')}</td>
            <td>${escapeHtml(item.quantity ?? 0)}</td>
            <td>${escapeHtml(item.productSize || 'N/A')}</td>
            <td>
                <button class="btn btn-sm btn-primary btn-edit-inventory"
                        data-bs-toggle="modal" data-bs-target="#editModal"
                        data-id="${escapeHtml(item.id)}">
                    Editar
                </button>
                <button class="btn btn-sm btn-delete-inventory"
                        data-action="delete" data-id="${escapeHtml(item.id)}">
                    Eliminar
                </button>
            </td>
        </tr>`;
}

/** Elimina un registro de inventario (una talla). */
async function deleteItem(id) {
    if (!confirm(`¿Deseas eliminar el item de inventario con el ID: ${id}?`)) {
        return;
    }
    try {
        const response = await fetch(`${endPointInventory}/${id}`, {
            method: 'DELETE',
            headers: authHeaders(),
        });
        if (handleAuthError(response)) return;

        if (response.ok) {
            await loadTable();
        } else {
            alert('Error al eliminar el producto');
        }
    } catch (error) {
        console.error('Error eliminando item: ', error);
        alert('Error al eliminar el producto');
    }
}

/** Filtra la tabla por codigo de barras con los datos ya cargados. */
function searchByBarcode(barcode) {
    renderRows(allInventoryData.filter(item =>
        item.barCode && item.barCode.toString().includes(barcode)
    ));
}

/** Lee los campos de producto de un formulario (prefijo 'add' o 'edit'). */
function readProductFields(prefix) {
    const imgInput = document.getElementById(`${prefix}ImgUrl`);
    imgInput.value = normalizeImgUrl(imgInput.value);
    return {
        name: document.getElementById(`${prefix}Name`).value.trim(),
        description: document.getElementById(`${prefix}Description`).value.trim(),
        category: document.getElementById(`${prefix}Category`).value,
        subcategory: document.getElementById(`${prefix}Subcategory`).value,
        imgUrl: imgInput.value
    };
}

function closeModal(id) {
    const modal = bootstrap.Modal.getInstance(document.getElementById(id));
    if (modal) modal.hide();
}

// --- Eventos ---

document.addEventListener('DOMContentLoaded', function () {
    const addForm = document.getElementById('addForm');
    const editForm = document.getElementById('editForm');
    const tableBody = document.getElementById('tableBody');
    const searchButton = document.querySelector('.container-busqueda-inventory button');
    const searchInput = document.querySelector('.container-busqueda-inventory input');
    const editModal = document.getElementById('editModal');
    const addModal = document.getElementById('addModal');

    if (!tableBody) {
        console.error('CRITICAL: tableBody not found.');
        return;
    }

    // Campos de imagen con vista previa
    document.querySelectorAll('.js-img-url').forEach(setupImageField);

    // Zonas para arrastrar o elegir imagen (suben a Cloudinary)
    document.querySelectorAll('.js-dropzone').forEach(setupDropzone);
    const resetDropzones = (modal) => modal?.querySelectorAll('.js-dropzone').forEach(z => z.resetStatus?.());
    editModal?.addEventListener('show.bs.modal', () => resetDropzones(editModal));
    addModal?.addEventListener('show.bs.modal', () => resetDropzones(addModal));

    // Listas de categoria / subcategoria del formulario de agregar
    fillSelect(document.getElementById('addCategory'), CATEGORIES);
    fillSelect(document.getElementById('addSubcategory'), SUBCATEGORIES);

    // Eliminar
    tableBody.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-action="delete"]');
        if (btn) deleteItem(btn.dataset.id);
    });

    // Busqueda
    if (searchButton && searchInput) {
        searchButton.addEventListener('click', () => {
            const barcode = searchInput.value.trim();
            if (barcode) {
                searchByBarcode(barcode);
            } else {
                renderRows(allInventoryData);
            }
        });
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') searchButton.click();
        });
    }

    // Al abrir "Agregar", limpiar formulario y vista previa
    if (addModal) {
        addModal.addEventListener('show.bs.modal', () => {
            addForm.reset();
            fillSelect(document.getElementById('addCategory'), CATEGORIES);
            fillSelect(document.getElementById('addSubcategory'), SUBCATEGORIES);
            document.getElementById('addImgUrl').refreshPreview?.();
        });
    }

    // AGREGAR: 1) crea el producto, 2) crea su inventario
    if (addForm) {
        addForm.addEventListener('submit', async function (e) {
            e.preventDefault();
            if (!addForm.reportValidity()) return;

            const productData = readProductFields('add');
            const inventoryData = {
                productPrice: parseFloat(document.getElementById('addPrice').value),
                quantity: parseInt(document.getElementById('addQuantity').value, 10),
                productSize: document.getElementById('addSize').value.trim().toUpperCase(),
                barCode: document.getElementById('addBarcode').value.trim()
            };

            try {
                const productResponse = await fetch(endPointProducts, {
                    method: 'POST',
                    headers: authHeaders({ 'Content-Type': 'application/json' }),
                    body: JSON.stringify(productData)
                });
                if (handleAuthError(productResponse)) return;
                if (!productResponse.ok) {
                    throw new Error('Error al crear el producto (Server Error: ' + productResponse.status + ')');
                }

                const newProduct = await productResponse.json();

                const inventoryResponse = await fetch(endPointInventory, {
                    method: 'POST',
                    headers: authHeaders({ 'Content-Type': 'application/json' }),
                    body: JSON.stringify({ ...inventoryData, idProduct: newProduct.id })
                });
                if (handleAuthError(inventoryResponse)) return;
                if (!inventoryResponse.ok) {
                    throw new Error('Error al crear el inventario (Server Error: ' + inventoryResponse.status + ')');
                }

                await loadTable();
                addForm.reset();
                closeModal('addModal');
            } catch (error) {
                console.error('Error al agregar item:', error);
                alert('Error al agregar el item. Revisa que el código de barras no esté repetido y que la talla tenga máximo 3 letras.');
            }
        });
    }

    // Al abrir "Editar", llenar el formulario con los datos actuales
    if (editModal) {
        editModal.addEventListener('show.bs.modal', function (event) {
            const id = event.relatedTarget?.getAttribute('data-id');
            const item = allInventoryData.find(i => String(i.id) === String(id));
            if (!item) return;

            document.getElementById('editId').value = item.id;
            document.getElementById('editProductId').value = item.idProduct;
            document.getElementById('editName').value = item.name || '';
            document.getElementById('editDescription').value = item.description || '';
            document.getElementById('editImgUrl').value = item.imgUrl || '';
            fillSelect(document.getElementById('editCategory'), CATEGORIES, item.category);
            fillSelect(document.getElementById('editSubcategory'), SUBCATEGORIES, item.subcategory);
            document.getElementById('editPrice').value = item.productPrice ?? '';
            document.getElementById('editQuantity').value = item.quantity ?? '';
            document.getElementById('editSize').value = item.productSize || '';
            document.getElementById('editBarcode').value = item.barCode || '';

            document.getElementById('editImgUrl').refreshPreview?.();
        });
    }

    // EDITAR: 1) actualiza el producto, 2) actualiza esta talla del inventario
    if (editForm) {
        editForm.addEventListener('submit', async function (e) {
            e.preventDefault();
            if (!editForm.reportValidity()) return;

            const inventoryId = document.getElementById('editId').value;
            const productId = parseInt(document.getElementById('editProductId').value, 10);

            const productData = readProductFields('edit');
            const inventoryData = {
                idProduct: productId,
                productPrice: parseFloat(document.getElementById('editPrice').value),
                quantity: parseInt(document.getElementById('editQuantity').value, 10),
                productSize: document.getElementById('editSize').value.trim().toUpperCase(),
                barCode: document.getElementById('editBarcode').value.trim()
            };

            try {
                const productResponse = await fetch(`${endPointProducts}/${productId}`, {
                    method: 'PUT',
                    headers: authHeaders({ 'Content-Type': 'application/json' }),
                    body: JSON.stringify(productData)
                });
                if (handleAuthError(productResponse)) return;
                if (!productResponse.ok) throw new Error('Error al actualizar el producto');

                const inventoryResponse = await fetch(`${endPointInventory}/${inventoryId}`, {
                    method: 'PUT',
                    headers: authHeaders({ 'Content-Type': 'application/json' }),
                    body: JSON.stringify(inventoryData)
                });
                if (handleAuthError(inventoryResponse)) return;
                if (!inventoryResponse.ok) throw new Error('Error al actualizar el inventario');

                await loadTable();
                closeModal('editModal');
            } catch (error) {
                console.error('Error al editar item:', error);
                alert('Error al editar el item. Revisa que el código de barras no esté repetido y que la talla tenga máximo 3 letras.');
            }
        });
    }

    // Cerrar sesion
    const logoutButton = document.getElementById('logoutButton');
    if (logoutButton) {
        logoutButton.addEventListener('click', () => logout('/index.html'));
    }

    loadTable();
});
