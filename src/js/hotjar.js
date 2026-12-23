/**
 * Hotjar tracking. Se carga solo en producción y si VITE_HOTJAR_ID está definido.
 * Configura VITE_HOTJAR_ID (y opcionalmente VITE_HOTJAR_VERSION) en Netlify:
 * Site configuration > Environment variables.
 */
const HOTJAR_ID = Number(import.meta.env.VITE_HOTJAR_ID);
const HOTJAR_VERSION = Number(import.meta.env.VITE_HOTJAR_VERSION) || 6;

if (import.meta.env.PROD && HOTJAR_ID) {
    (function (h, o, t, j, a, r) {
        h.hj = h.hj || function () { (h.hj.q = h.hj.q || []).push(arguments); };
        h._hjSettings = { hjid: HOTJAR_ID, hjsv: HOTJAR_VERSION };
        a = o.getElementsByTagName('head')[0];
        r = o.createElement('script');
        r.async = 1;
        r.src = t + h._hjSettings.hjid + j + h._hjSettings.hjsv;
        a.appendChild(r);
    })(window, document, 'https://static.hotjar.com/c/hotjar-', '.js?sv=');
}
