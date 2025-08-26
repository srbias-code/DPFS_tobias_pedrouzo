document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('login-form');
    if (!form) return;

    // Elements
    const email = form.querySelector('input[name="email"]');
    const password = form.querySelector('input[name="password"]');
    const submitBtn = form.querySelector('button[type="submit"]');

    // Error container
    const errorContainer = document.createElement('div');
    errorContainer.className = 'error-messages';
    form.insertBefore(errorContainer, form.firstChild);

    // Show error message
    function showError(input, message) {
        const formGroup = input.closest('.form-group');
        let error = formGroup.querySelector('.error-text');
        
        if (!error) {
            error = document.createElement('div');
            error.className = 'error-text text-danger mt-1';
            formGroup.appendChild(error);
        }
        
        error.textContent = message;
        input.classList.add('is-invalid');
    }

    // Clear error
    function clearError(input) {
        const formGroup = input.closest('.form-group');
        const error = formGroup.querySelector('.error-text');
        
        if (error) {
            error.remove();
        }
        
        input.classList.remove('is-invalid');
    }

    // Validation functions
    function validateEmail(email) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!re.test(email.value.trim())) {
            showError(email, 'Ingrese un correo electrónico válido');
            return false;
        }
        clearError(email);
        return true;
    }

    function validatePassword(password) {
        if (!password.value.trim()) {
            showError(password, 'La contraseña es requerida');
            return false;
        }
        clearError(password);
        return true;
    }

    // Event listeners
    email.addEventListener('blur', () => validateEmail(email));
    password.addEventListener('blur', () => validatePassword(password));

    // Form submission
    form.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const isEmailValid = validateEmail(email);
        const isPasswordValid = validatePassword(password);
        
        if (isEmailValid && isPasswordValid) {
            form.submit();
        }
    });
});
