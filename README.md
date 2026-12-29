# Kóoton Calli · Frontend

Tienda en línea de ropa con diseños inspirados en la cultura mexicana. Este repositorio contiene el sitio web (frontend); la API está en [backend-kooton-calli](https://github.com/JoseAngelTirado/backend-kooton-calli).

- **Sitio:** https://kooton-calli-v02.netlify.app
- **API:** https://kooton-calli-api.onrender.com/api/v1

## Tecnologías

- HTML, CSS y JavaScript (módulos ES), sin framework
- [Vite 7](https://vite.dev) para desarrollo y build (sitio multipágina)
- [Bootstrap 5](https://getbootstrap.com) y [Font Awesome](https://fontawesome.com)
- Netlify (hosting y formularios), Cloudinary (imágenes subidas desde el inventario), Contentsquare (métricas)

## Cómo correrlo en local

Requisitos: Node.js 20.19 o superior (Netlify usa Node 22).

```bash
npm install
npm run dev       # servidor de desarrollo en http://localhost:5173
npm run build     # genera el sitio en dist/
npm run preview   # sirve dist/ para revisarlo antes de desplegar
```

En desarrollo, `.env.development` apunta la API a `http://localhost:8080/api/v1`. Si el backend local no está corriendo, el catálogo usa `public/data/items.json` como respaldo. Para probar contra producción, cambia `VITE_API_URL` a la URL de Render y reinicia `npm run dev`.

## Variables de entorno

Se definen en `.env.development` (local) o en Netlify: *Site configuration → Environment variables*. Vite las escribe en el código al compilar, así que **después de cambiarlas hay que volver a desplegar**. Ver `.env.example`.

| Variable | Para qué sirve |
|---|---|
| `VITE_API_URL` | URL de la API, terminada en `/api/v1` y sin `/` al final |
| `VITE_CONTENTSQUARE_ID` | ID del tag de Contentsquare (la parte `ID` de `t.contentsquare.net/uxa/ID.js`). Solo se carga en producción |
| `VITE_CLOUDINARY_CLOUD_NAME` | Cloud name de Cloudinary |
| `VITE_CLOUDINARY_UPLOAD_PRESET` | Preset de subida en modo *Unsigned* |

Ninguna de estas es secreta. **No pongas en el frontend** el API Secret de Cloudinary ni credenciales de la base de datos.

## Estructura

```
index.html                 Home
html/                      Demás páginas (categorías, listado, producto, carrito, envío, login, registro, inventario, contacto, nosotros)
public/
  components/              header.html y footer.html (se insertan en cada página)
  data/items.json          Catálogo de respaldo (35 productos)
  img/                     Logo, banners, imágenes de categorías y productos
src/
  css/                     Estilos por página + global_variables.css (colores y fuentes)
  js/
    main.js                Punto de entrada: estilos, Bootstrap, header/footer y métricas
    config.js              URL de la API, Cloudinary y resolveImageUrl()
    catalog.js             Catálogo único: backend con respaldo a items.json
    featuredCarousel.js    Carrusel de destacados de las categorías
    cartBadge.js           Contador del carrito en el header
    auth.js                Sesión, token y acceso de administrador
    ...                    Un archivo por página
netlify.toml               Build de Netlify (Node 22, publish dist/)
```

## Cambios y mejoras

### Catálogo y conexión con el backend
- **Catálogo único (`catalog.js`)**: carruseles, listado y página de producto usan la misma fuente, así los enlaces "Ver Producto" llevan al producto correcto. Antes los carruseles leían `items.json` y la página de producto el backend, con ids distintos.
- **Respaldo cuando el backend tarda**: si la API no responde en 5 segundos o viene vacía, se usa `items.json`. Render (plan gratuito) se duerme sin visitas y la primera petición puede tardar hasta un minuto.
- **URL de la API configurable** con `VITE_API_URL`, en lugar de escrita a mano en cada archivo.
- **Rutas de imagen normalizadas** (`resolveImageUrl`): acepta nombre de archivo, ruta `/img/...` o URL completa, y codifica acentos y espacios.
- **Catálogo actualizado**: 35 productos con sus imágenes, precios y tallas S, M y L. El backend los carga automáticamente cuando su tabla de productos está vacía.

### Categorías y subcategorías
- Tres subcategorías por categoría: **Playeras**, **Suéteres** y **Parte inferior**.
- El listado (`productList.html`) filtra por `?category=` y `?subcategory=`, y agrupa nombres viejos o distintos (`Camisas`, `Sudadera`, `Pantalón`, `Falda`, `Mujeres`…) en las tres subcategorías.
- Mensaje "Cargando productos..." mientras llegan los datos, y "Producto no disponible" si un producto no existe.
- Se corrigió la carga de destacados en la página de Mujeres y se restauró la imagen de la subcategoría Playeras en móvil.

### Diseño y responsividad
- **Header**: contenido con ancho máximo de 1440 px; en móvil, logo, carrito, usuario y menú caben en una sola fila.
- **Banner del home**: ancho máximo de 1440 px, cambio automático cada 5 segundos y flechas en verde oscuro (`--color-dark-green: #084A46`) a 40 px de la orilla.
- **Carrusel de destacados**: a lo ancho de la pantalla, 5 tarjetas por slide en escritorio y flechas circulares con el color del precio, iguales en escritorio y móvil.
- **Tarjetas del equipo (Nosotros)**: en pantallas táctiles un toque voltea la tarjeta y otro regresa a la foto; en tarjetas de menos de 290 px el texto baja a 12 px y el título en proporción.

### Carrito
- **Contador de artículos** sobre el ícono del carrito. Cuenta piezas, se oculta con el carrito vacío y se actualiza sin recargar (también entre pestañas).

### Inventario (administración)
- Acceso solo para usuarios con rol **Admin**; las peticiones de escritura envían el token de sesión y la API las valida.
- Edición completa de productos e inventario.
- **Subida de imágenes a Cloudinary**: arrastrar o elegir archivo (JPG, PNG o WebP, máximo 2 MB); la URL resultante se guarda en el producto.

### Contacto
- El formulario se envía a **Netlify Forms**, con validación de nombre, correo y teléfono, campo trampa contra bots y mensaje de confirmación. Antes no enviaba los datos a ningún lado.
- Los mensajes se consultan en Netlify: *Forms → contact*. Para recibirlos por correo, agrega una notificación en *Form notifications*.

### Métricas
- **Contentsquare** (antes Hotjar) se carga en todas las páginas, solo en producción y solo si `VITE_CONTENTSQUARE_ID` está definido.

## Despliegue en Netlify

1. Build command: `npm run build` · Publish directory: `dist` (ya configurado en `netlify.toml`).
2. Define las variables de entorno de la tabla anterior.
3. Cada push a `main` despliega el sitio. Si cambias variables, usa *Deploys → Trigger deploy → Clear cache and deploy site*.
4. Revisa que la detección de formularios esté activa en *Site configuration → Forms*.

## Pendientes conocidos

- **Peso de las imágenes**: las imágenes de producto son PNG de 1024 × 1024 px y pesan 1.6 MB en promedio (58 MB en total). Conviene convertirlas a WebP de ~600 px o servirlas desde Cloudinary con `f_auto,q_auto`, y agregar `loading="lazy"`.
- **Render se duerme** en el plan gratuito; la primera visita tras un rato sin uso se sirve con el catálogo de respaldo. Un monitor como UptimeRobot o un plan de pago lo evita.
- **Datos de contacto de ejemplo** en `contact.html` (`hola@kootoncalli.com`, WhatsApp `55-5555-5555`): reemplazar por los reales.
- **Privacidad**: si hay visitantes de la Unión Europea, falta un aviso de cookies antes de cargar Contentsquare.
- **CORS en la API**: el backend acepta peticiones de cualquier origen; conviene limitarlo al dominio de Netlify.

## Equipo

Proyecto desarrollado por Denisse Lizeth González González, Jaime Armando Martínez Palomera, Jose Alberto Escalante Toledo, José Angel Tirado Luna, Miguel Adrian Ortega Herrera, Nicteha Fragoso, Pedro Serrano Viveros y Yeudiel Avelar Martínez. Ver la página *Nosotros* del sitio.
