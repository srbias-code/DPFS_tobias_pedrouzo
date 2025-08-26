document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('register-form');
    if (!form) return;

    // Elements
    const firstName = form.querySelector('input[name="firstName"]');
    const lastName = form.querySelector('input[name="lastName"]');
    const email = form.querySelector('input[name="email"]');
    const password = form.querySelector('input[name="password"]');
    const confirmPassword = form.querySelector('input[name="confirmPassword"]');
    const image = form.querySelector('input[type="file"]');
    const submitBtn = form.querySelector('button[type="submit"]');

    // Error containers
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
    function validateName(name) {
        if (name.value.trim().length < 2) {
            showError(name, 'El nombre debe tener al menos 2 caracteres');
            return false;
        }
        if (!/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/.test(name.value)) {
            showError(name, 'Solo se permiten letras y espacios');
            return false;
        }
        clearError(name);
        return true;
    }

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
        if (password.value.length < 8) {
            showError(password, 'La contraseña debe tener al menos 8 caracteres');
            return false;
        }
        if (!/[a-z]/.test(password.value)) {
            showError(password, 'Debe contener al menos una letra minúscula');
            return false;
        }
        if (!/[A-Z]/.test(password.value)) {
            showError(password, 'Debe contener al menos una letra mayúscula');
            return false;
        }
        if (!/\d/.test(password.value)) {
            showError(password, 'Debe contener al menos un número');
            return false;
        }
        if (!/[!@#$%^&*(),.?":{}|<>]/.test(password.value)) {
            showError(password, 'Debe contener al menos un carácter especial');
            return false;
        }
        clearError(password);
        return true;
    }

    function validateConfirmPassword(confirmPassword) {
        if (confirmPassword.value !== password.value) {
            showError(confirmPassword, 'Las contraseñas no coinciden');
            return false;
        }
        clearError(confirmPassword);
        return true;
    }

    function validateImage(image) {
        if (image.files.length > 0) {
            const allowedTypes = ['image/jpeg', 'image/png', 'image/gif'];
            const file = image.files[0];
            
            if (!allowedTypes.includes(file.type)) {
                showError(image, 'Solo se permiten imágenes JPG, PNG o GIF');
                return false;
            }
            
            const maxSize = 5 * 1024 * 1024; // 5MB
            if (file.size > maxSize) {
                showError(image, 'La imagen no puede pesar más de 5MB');
                return false;
            }
        }
        
        clearError(image);
        return true;
    }

    // Event listeners
    firstName.addEventListener('blur', () => validateName(firstName));
    lastName.addEventListener('blur', () => validateName(lastName));
    email.addEventListener('blur', () => validateEmail(email));
    password.addEventListener('blur', () => validatePassword(password));
    confirmPassword.addEventListener('blur', () => validateConfirmPassword(confirmPassword));
    image.addEventListener('change', () => validateImage(image));

    // Form submission
    form.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const isFirstNameValid = validateName(firstName);
        const isLastNameValid = validateName(lastName);
        const isEmailValid = validateEmail(email);
        const isPasswordValid = validatePassword(password);
        const isConfirmPasswordValid = validateConfirmPassword(confirmPassword);
        const isImageValid = validateImage(image);
        
        if (isFirstNameValid && isLastNameValid && isEmailValid && 
            isPasswordValid && isConfirmPasswordValid && isImageValid) {
            form.submit();
        }
    });
});
