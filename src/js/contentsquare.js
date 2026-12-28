/**
 * Contentsquare (antes Hotjar). Se carga solo en producción y si VITE_CONTENTSQUARE_ID
 * está definido. Configúralo en Netlify: Site configuration > Environment variables.
 * El ID es el que aparece en el script de instalación: //t.contentsquare.net/uxa/<ID>.js
 */
const TAG_ID = (import.meta.env.VITE_CONTENTSQUARE_ID || import.meta.env.VITE_CONTENTSQUARE_TAG_ID || '').trim();

// Solo letras y números: evita que un valor mal escrito arme una URL rara
if (import.meta.env.PROD && /^[a-z0-9]+$/i.test(TAG_ID)) {
    window._uxa = window._uxa || [];
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://t.contentsquare.net/uxa/${TAG_ID}.js`;
    document.head.appendChild(script);
}