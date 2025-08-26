document.addEventListener('DOMContentLoaded', function() {
  // Form validation
  (function () {
    'use strict'
    
    // Fetch all the forms we want to apply custom Bootstrap validation styles to
    const forms = document.querySelectorAll('.needs-validation')
    
    // Loop over them and prevent submission
    Array.from(forms).forEach(form => {
      form.addEventListener('submit', event => {
        if (!form.checkValidity()) {
          event.preventDefault()
          event.stopPropagation()
        }
        
        form.classList.add('was-validated')
      }, false)
    })
  })()
  
  // Image preview functionality
  const imageInput = document.getElementById('productImages');
  const imagePreviewContainer = document.getElementById('imagePreviewContainer');
  
  if (imageInput) {
    imageInput.addEventListener('change', function(e) {
      const files = e.target.files;
      
      // Clear existing previews except for existing images
      const existingImages = imagePreviewContainer.querySelectorAll('input[type="hidden"]');
      let previews = '';
      
      // Keep existing images
      existingImages.forEach(img => {
        const imgSrc = img.value;
        previews += `
          <div class="col-4 col-md-3 position-relative">
            <img 
              src="/${imgSrc}" 
              class="img-thumbnail mb-2" 
              alt="Imagen del producto"
              style="height: 100px; width: 100%; object-fit: cover;"
            >
            <button 
              type="button" 
              class="btn btn-sm btn-danger position-absolute top-0 end-0 m-1 rounded-circle"
              style="width: 24px; height: 24px; padding: 0; display: flex; align-items: center; justify-content: center;"
              data-bs-toggle="modal" 
              data-bs-target="#deleteImageModal"
              data-index="${img.getAttribute('data-index') || ''}"
            >
              &times;
            </button>
            <input type="hidden" name="existingImages[]" value="${imgSrc}">
          </div>
        `;
      });
      
      // Add new images
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        
        if (!file.type.match('image.*')) {
          continue;
        }
        
        const reader = new FileReader();
        
        reader.onload = function(e) {
          const img = document.createElement('img');
          img.src = e.target.result;
          img.className = 'img-thumbnail mb-2';
          img.style.height = '100px';
          img.style.width = '100%';
          img.style.objectFit = 'cover';
          
          const col = document.createElement('div');
          col.className = 'col-4 col-md-3';
          col.appendChild(img);
          
          imagePreviewContainer.appendChild(col);
        }
        
        reader.readAsDataURL(file);
      }
      
      // If no existing images and no new images, show placeholder
      if (existingImages.length === 0 && files.length === 0) {
        previews = `
          <div class="col-12 text-center py-4 text-muted border rounded">
            <i class="bi bi-images fs-1 d-block mb-2"></i>
            <span>Vista previa de las imágenes del producto</span>
          </div>
        `;
      }
      
      imagePreviewContainer.innerHTML = previews;
    });
  }
  
  // Color management
  const colorContainer = document.getElementById('colorContainer');
  const colorsInput = document.getElementById('colors');
  let colorIndex = colorContainer ? colorContainer.querySelectorAll('.color-option').length : 0;
  
  // Update colors hidden input
  function updateColorsInput() {
    if (!colorContainer) return;
    
    const colorOptions = colorContainer.querySelectorAll('.color-option');
    const colors = [];
    
    colorOptions.forEach(option => {
      const colorInput = option.querySelector('input[type="color"]');
      const nameInput = option.querySelector('input[type="text"]');
      
      if (colorInput && nameInput) {
        colors.push({
          name: nameInput.value || 'Color sin nombre',
          code: colorInput.value
        });
      }
    });
    
    if (colorsInput) {
      colorsInput.value = JSON.stringify(colors);
    }
  }
  
  // Add new color
  const addColorBtn = document.getElementById('addColor');
  if (addColorBtn) {
    addColorBtn.addEventListener('click', function() {
      colorIndex++;
      
      const colorHtml = `
        <div class="color-option mb-2 d-flex align-items-center">
          <input 
            type="color" 
            class="form-control form-control-color me-2" 
            value="#000000" 
            title="Elige un color"
            data-color-index="${colorIndex}"
            style="width: 40px; height: 40px;"
          >
          <input 
            type="text" 
            class="form-control me-2" 
            placeholder="Nombre del color" 
            data-color-index="${colorIndex}"
            required
          >
          <button type="button" class="btn btn-outline-danger remove-color">
            <i class="bi bi-trash"></i>
          </button>
        </div>
      `;
      
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = colorHtml.trim();
      const newColor = tempDiv.firstChild;
      
      colorContainer.insertBefore(newColor, this);
      
      // Enable remove button on all but the first color
      const removeButtons = colorContainer.querySelectorAll('.remove-color');
      if (removeButtons.length > 1) {
        removeButtons.forEach(btn => btn.disabled = false);
      }
      
      // Add event listeners
      newColor.querySelector('input[type="color"]').addEventListener('change', updateColorsInput);
      newColor.querySelector('input[type="text"]').addEventListener('input', updateColorsInput);
      newColor.querySelector('.remove-color').addEventListener('click', removeColor);
      
      updateColorsInput();
    });
  }
  
  // Remove color
  function removeColor(e) {
    const colorOption = e.target.closest('.color-option');
    if (colorOption && colorContainer.querySelectorAll('.color-option').length > 1) {
      colorOption.remove();
      updateColorsInput();
      
      // Disable remove button if only one color remains
      const removeButtons = colorContainer.querySelectorAll('.remove-color');
      if (removeButtons.length === 1) {
        removeButtons[0].disabled = true;
      }
    }
  }
  
  // Initialize color event listeners
  if (colorContainer) {
    colorContainer.querySelectorAll('.color-option').forEach(option => {
      const colorInput = option.querySelector('input[type="color"]');
      const nameInput = option.querySelector('input[type="text"]');
      const removeBtn = option.querySelector('.remove-color');
      
      if (colorInput) colorInput.addEventListener('change', updateColorsInput);
      if (nameInput) nameInput.addEventListener('input', updateColorsInput);
      if (removeBtn) removeBtn.addEventListener('click', removeColor);
    });
  }
  
  // Size management
  const sizeCheckboxes = document.querySelectorAll('.size-checkbox');
  const sizesInput = document.getElementById('sizes');
  
  function updateSizesInput() {
    if (!sizesInput) return;
    
    const selectedSizes = [];
    
    sizeCheckboxes.forEach(checkbox => {
      if (checkbox.checked) {
        selectedSizes.push(checkbox.value);
      }
    });
    
    sizesInput.value = JSON.stringify(selectedSizes);
  }
  
  if (sizeCheckboxes.length > 0) {
    sizeCheckboxes.forEach(checkbox => {
      checkbox.addEventListener('change', updateSizesInput);
    });
  }
  
  // Feature management
  const featuresContainer = document.getElementById('featuresContainer');
  const addFeatureBtn = document.getElementById('addFeature');
  
  function updateFeatureButtons() {
    const featureInputs = featuresContainer.querySelectorAll('.feature-input');
    const removeButtons = featuresContainer.querySelectorAll('.remove-feature');
    
    // Enable/disable remove buttons
    removeButtons.forEach((btn, index) => {
      btn.disabled = featureInputs.length <= 1;
    });
  }
  
  function removeFeature(e) {
    const featureInput = e.target.closest('.feature-input');
    if (featureInput && featuresContainer.querySelectorAll('.feature-input').length > 1) {
      featureInput.remove();
      updateFeatureButtons();
    }
  }
  
  if (addFeatureBtn) {
    addFeatureBtn.addEventListener('click', function() {
      const featureHtml = `
        <div class="input-group mb-2 feature-input">
          <input 
            type="text" 
            class="form-control" 
            name="features[]" 
            placeholder="Ej: 100% Algodón"
          >
          <button class="btn btn-outline-danger remove-feature" type="button">
            <i class="bi bi-trash"></i>
          </button>
        </div>
      `;
      
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = featureHtml.trim();
      const newFeature = tempDiv.firstChild;
      
      featuresContainer.appendChild(newFeature);
      
      // Add event listener to the new remove button
      newFeature.querySelector('.remove-feature').addEventListener('click', removeFeature);
      
      updateFeatureButtons();
    });
  }
  
  // Initialize feature event listeners
  if (featuresContainer) {
    featuresContainer.querySelectorAll('.remove-feature').forEach(btn => {
      btn.addEventListener('click', removeFeature);
    });
    
    updateFeatureButtons();
  }
  
  // Image deletion
  const deleteImageModal = document.getElementById('deleteImageModal');
  const confirmDeleteImageBtn = document.getElementById('confirmDeleteImage');
  
  if (deleteImageModal && confirmDeleteImageBtn) {
    let imageToDelete = null;
    
    deleteImageModal.addEventListener('show.bs.modal', function(event) {
      const button = event.relatedTarget;
      imageToDelete = button.closest('.position-relative');
    });    
    
    confirmDeleteImageBtn.addEventListener('click', function() {
      if (imageToDelete) {
        // If it's an existing image, add a hidden input to mark it for deletion
        const hiddenInput = imageToDelete.querySelector('input[type="hidden"]');
        if (hiddenInput) {
          const deleteInput = document.createElement('input');
          deleteInput.type = 'hidden';
          deleteInput.name = 'deletedImages[]';
          deleteInput.value = hiddenInput.value;
          document.getElementById('productForm').appendChild(deleteInput);
        }
        
        imageToDelete.remove();
        
        // If no images left, show placeholder
        if (!imagePreviewContainer.querySelector('img')) {
          imagePreviewContainer.innerHTML = `
            <div class="col-12 text-center py-4 text-muted border rounded">
              <i class="bi bi-images fs-1 d-block mb-2"></i>
              <span>Vista previa de las imágenes del producto</span>
            </div>
          `;
        }
        
        // Close the modal
        const modal = bootstrap.Modal.getInstance(deleteImageModal);
        modal.hide();
      }
    });
  }
  
  // Form dirty state tracking
  const form = document.getElementById('productForm');
  const cancelButton = document.querySelector('[data-bs-target="#cancelModal"]');
  
  if (form) {
    let formIsDirty = false;
    
    // Track form changes
    const formInputs = form.querySelectorAll('input, select, textarea');
    formInputs.forEach(input => {
      const inputType = input.type.toLowerCase();
      
      if (inputType === 'checkbox' || inputType === 'radio') {
        input.addEventListener('change', () => {
          formIsDirty = true;
        });
      } else {
        input.addEventListener('input', () => {
          formIsDirty = true;
        });
      }
    });
    
    // Handle form submission
    form.addEventListener('submit', () => {
      formIsDirty = false;
    });
    
    // Handle window unload
    window.addEventListener('beforeunload', (e) => {
      if (formIsDirty) {
        e.preventDefault();
        e.returnValue = 'Tienes cambios sin guardar. ¿Estás seguro de que deseas salir?';
        return e.returnValue;
      }
    });
    
    // Handle cancel button
    if (cancelButton) {
      cancelButton.addEventListener('click', (e) => {
        if (formIsDirty) {
          e.preventDefault();
          const modal = new bootstrap.Modal(document.getElementById('cancelModal'));
          modal.show();
        }
      });
    }
  }
  
  // Price validation
  const priceInput = document.getElementById('price');
  const discountPriceInput = document.getElementById('discountPrice');
  
  if (priceInput && discountPriceInput) {
    function validatePrices() {
      const price = parseFloat(priceInput.value);
      const discountPrice = parseFloat(discountPriceInput.value);
      
      if (discountPrice && !isNaN(price) && !isNaN(discountPrice) && discountPrice >= price) {
        discountPriceInput.setCustomValidity('El precio de oferta debe ser menor que el precio normal');
      } else {
        discountPriceInput.setCustomValidity('');
      }
    }
    
    priceInput.addEventListener('input', validatePrices);
    discountPriceInput.addEventListener('input', validatePrices);
  }
  
  // Initialize tooltips
  const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
  tooltipTriggerList.map(function (tooltipTriggerEl) {
    return new bootstrap.Tooltip(tooltipTriggerEl);
  });
  
  // Initialize popovers
  const popoverTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="popover"]'));
  popoverTriggerList.map(function (popoverTriggerEl) {
    return new bootstrap.Popover(popoverTriggerEl);
  });
});
