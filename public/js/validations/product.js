document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('product-form');
    if (!form) return;

    // Elements
    const name = form.querySelector('input[name="name"]');
    const description = form.querySelector('textarea[name="description"]');
    const price = form.querySelector('input[name="price"]');
    const categoryId = form.querySelector('select[name="categoryId"]');
    const stock = form.querySelector('input[name="stock"]');
    const discount = form.querySelector('input[name="discount"]');
    const image = form.querySelector('input[type="file"]');
    const isEditForm = form.dataset.edit === 'true';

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
    function validateName(name) {
        if (name.value.trim().length < 5) {
            showError(name, 'El nombre debe tener al menos 5 caracteres');
            return false;
        }
        clearError(name);
        return true;
    }

    function validateDescription(description) {
        if (description.value.trim().length < 20) {
            showError(description, 'La descripción debe tener al menos 20 caracteres');
            return false;
        }
        clearError(description);
        return true;
    }

    function validatePrice(price) {
        const priceValue = parseFloat(price.value);
        if (isNaN(priceValue) || priceValue < 0) {
            showError(price, 'El precio debe ser un número mayor o igual a 0');
            return false;
        }
        clearError(price);
        return true;
    }

    function validateCategory(category) {
        if (!category.value) {
            showError(category, 'Seleccione una categoría');
            return false;
        }
        clearError(category);
        return true;
    }

    function validateStock(stock) {
        if (stock.value && isNaN(parseInt(stock.value))) {
            showError(stock, 'El stock debe ser un número');
            return false;
        }
        clearError(stock);
        return true;
    }

    function validateDiscount(discount) {
        if (discount.value) {
            const discountValue = parseInt(discount.value);
            if (isNaN(discountValue) || discountValue < 0 || discountValue > 100) {
                showError(discount, 'El descuento debe ser un número entre 0 y 100');
                return false;
            }
        }
        clearError(discount);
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
        } else if (!isEditForm) {
            showError(image, 'La imagen es requerida');
            return false;
        }
        
        clearError(image);
        return true;
    }

    // Event listeners
    name.addEventListener('blur', () => validateName(name));
    description.addEventListener('blur', () => validateDescription(description));
    price.addEventListener('blur', () => validatePrice(price));
    categoryId.addEventListener('change', () => validateCategory(categoryId));
    if (stock) stock.addEventListener('blur', () => validateStock(stock));
    if (discount) discount.addEventListener('blur', () => validateDiscount(discount));
    image.addEventListener('change', () => validateImage(image));

    // Form submission
    form.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const isNameValid = validateName(name);
        const isDescriptionValid = validateDescription(description);
        const isPriceValid = validatePrice(price);
        const isCategoryValid = validateCategory(categoryId);
        const isStockValid = stock ? validateStock(stock) : true;
        const isDiscountValid = discount ? validateDiscount(discount) : true;
        const isImageValid = validateImage(image);
        
        if (isNameValid && isDescriptionValid && isPriceValid && 
            isCategoryValid && isStockValid && isDiscountValid && isImageValid) {
            form.submit();
        }
    });
});
