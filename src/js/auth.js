// Manejo de la sesion guardada por login.js en localStorage ('loggedUser').
// La seguridad real esta en el backend: este modulo solo evita mostrar
// paginas de admin a quien no tiene sesion y agrega el token a las peticiones.

const SESSION_KEY = 'loggedUser';

export function getSession() {
    try {
        const session = JSON.parse(localStorage.getItem(SESSION_KEY));
        if (!session || !session.token || !session.expiresAt || Date.now() >= session.expiresAt) {
            return null;
        }
        return session;
    } catch {
        return null;
    }
}

export function isAdmin(session = getSession()) {
    return !!session && session.role === 'Admin';
}

/** Encabezados para peticiones que requieren sesion de administrador. */
export function authHeaders(extra = {}) {
    const session = getSession();
    return session ? { ...extra, Authorization: `Bearer ${session.token}` } : { ...extra };
}

export function logout(redirectTo = '/html/login.html') {
    localStorage.removeItem(SESSION_KEY);
    window.location.replace(redirectTo);
}

/**
 * Si el backend responde 401/403 la sesion ya no sirve: se cierra y se manda al login.
 * Devuelve true si la respuesta fue de autorizacion (para cortar el flujo).
 */
export function handleAuthError(response) {
    if (response.status === 401 || response.status === 403) {
        alert('Tu sesión expiró o no tienes permisos. Inicia sesión como administrador.');
        logout();
        return true;
    }
    return false;
}
