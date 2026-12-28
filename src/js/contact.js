// Formulario de contacto: se envía a Netlify Forms (form name="contact" en contact.html).
// Los mensajes se ven en Netlify: Site configuration > Forms > contact.

const form = document.getElementById('contact-form');
const statusEl = document.getElementById('contact-status');
const submitButton = form?.querySelector('button[type="submit"]');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[0-9\-\s+()]{7,20}$/;

function showStatus(message, isError = false) {
    if (!statusEl) return;
    statusEl.textContent = message;
    statusEl.className = `mt-3 mb-0 ${isError ? 'text-danger' : 'text-success'}`;
}

// Devuelve un mensaje de error o '' si todo está bien
function validate(data) {
    if (!data.get('nombre').trim() || !data.get('email').trim() || !data.get('telefono').trim()) {
        return 'Por favor, completa nombre, correo y teléfono.';
    }
    if (!EMAIL_REGEX.test(data.get('email').trim())) {
        return 'Por favor, ingresa un correo electrónico válido.';
    }
    if (!PHONE_REGEX.test(data.get('telefono').trim())) {
        return 'En el teléfono usa solo números y guiones.';
    }
    return '';
}

async function handleSubmit(event) {
    event.preventDefault();
    showStatus('');

    const data = new FormData(form);
    const error = validate(data);
    if (error) {
        showStatus(error, true);
        return;
    }

    submitButton.disabled = true;
    try {
        const response = await fetch('/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams(data).toString()
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        form.reset();
        showStatus('¡Gracias! Recibimos tu mensaje y te contactaremos pronto.');
    } catch (err) {
        console.error('Error al enviar el formulario de contacto:', err);
        showStatus('No pudimos enviar tu mensaje. Inténtalo de nuevo en unos minutos.', true);
    } finally {
        submitButton.disabled = false;
    }
}

form?.addEventListener('submit', handleSubmit);
