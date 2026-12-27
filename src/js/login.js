console.log('login.js cargado correctamente');

import { API_BASE_URL } from './config.js';

const endPointLogin = `${API_BASE_URL}/auth/login`;

export function validateEmail(email) {
    const emailRegex = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,6}$/;
    return emailRegex.test(email);
}

export function validatePassword(password) {
    return password.length >= 3; // Cambiado a 3 porque tus usuarios de prueba tienen "123"
}

// Verificar si estamos en página de login
function isOnLoginPage() {
    const currentUrl = window.location.href.toLowerCase();
    const currentPath = window.location.pathname.toLowerCase();
    const pageTitle = document.title.toLowerCase();
    const formExists = document.getElementById('form-login') !== null;
    
    return currentUrl.includes('login') || 
           currentPath.includes('login') ||
           pageTitle.includes('login') ||
           pageTitle.includes('iniciar sesión') ||
           formExists;
}

function initializeLoginForm() {
    if (!isOnLoginPage()) {
        console.log('No estamos en página de login, omitiendo inicialización');
        return;
    }
    
    const form = document.getElementById('form-login');
    
    if (form) {
        console.log('Formulario de login encontrado! Inicializando...');
        form.addEventListener('submit', handleLoginSubmit);
    } else {
        setTimeout(initializeLoginForm, 500);
    }
}

// SOLUCIÓN TEMPORAL: Validar obteniendo todos los usuarios (NO SEGURO)
async function handleLoginSubmit(e) {
    e.preventDefault();

    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value.trim();

    if (!email || !password) {
        alert('Por favor, completa todos los campos');
        return;
    }

    if (!validateEmail(email)) {
        alert("Email inválido");
        return;
    }

    if (!validatePassword(password)) {
        alert("Contraseña debe tener al menos 3 caracteres");
        return;
    }

    try {
        const response = await fetch(endPointLogin, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ email, password })
        });

        if (response.status !== 401 && !response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const userValidated = response.ok ? await response.json() : null;
        
        if (userValidated) {
            alert(`Bienvenido, ${userValidated.name}`);
            localStorage.setItem('loggedUser', JSON.stringify(userValidated));

            // Redirigir según el nombre del rol que devuelve el backend
            // (no depende de que los ids sean 1 y 2)
            if (userValidated.role === 'Admin') {
                window.location.href = '/html/inventory-management.html';
            } else if (userValidated.role === 'Customer') {
                window.location.href = '/index.html';
            } else {
                alert('Rol desconocido, contacta al administrador');
            }
        } else {
            alert('Email o contraseña incorrectos');
        }

    } catch (error) {
        console.error('Error en el login:', error);
        alert(`Error al intentar iniciar sesión: ${error.message}`);
    }

    e.target.reset();
}

initializeLoginForm();
window.addEventListener('popstate', initializeLoginForm);
window.addEventListener('hashchange', initializeLoginForm);