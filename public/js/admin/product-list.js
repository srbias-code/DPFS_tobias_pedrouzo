document.addEventListener('DOMContentLoaded', function() {
  // Initialize tooltips
  const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
  tooltipTriggerList.map(function (tooltipTriggerEl) {
    return new bootstrap.Tooltip(tooltipTriggerEl);
  });
  
  // Toggle product status
  const toggleStatusButtons = document.querySelectorAll('.toggle-status');
  
  toggleStatusButtons.forEach(button => {
    button.addEventListener('change', function() {
      const productId = this.getAttribute('data-product-id');
      const isActive = this.checked;
      
      // Show loading state
      const originalHTML = this.outerHTML;
      this.outerHTML = '<div class="spinner-border spinner-border-sm" role="status"><span class="visually-hidden">Cargando...</span></div>';
      
      // Send API request to update status
      fetch(`/api/admin/products/${productId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        },
        body: JSON.stringify({ isActive })
      })
      .then(response => {
        if (!response.ok) {
          throw new Error('Error al actualizar el estado del producto');
        }
        return response.json();
      })
      .then(data => {
        // Show success message
        showToast(
          '¡Estado actualizado!', 
          `El producto ha sido ${isActive ? 'activado' : 'desactivado'} correctamente.`,
          'success'
        );
      })
      .catch(error => {
        console.error('Error:', error);
        // Revert the toggle
        this.checked = !isActive;
        
        // Show error message
        showToast(
          'Error', 
          'No se pudo actualizar el estado del producto. Por favor, inténtalo de nuevo.',
          'danger'
        );
      })
      .finally(() => {
        // Restore the original button
        this.outerHTML = originalHTML;
        
        // Re-attach event listener
        const newButton = document.querySelector(`.toggle-status[data-product-id="${productId}"]`);
        if (newButton) {
          newButton.checked = isActive;
          newButton.addEventListener('change', arguments.callee);
        }
      });
    });
  });
  
  // Delete product confirmation
  const deleteButtons = document.querySelectorAll('.delete-product');
  const deleteProductModal = new bootstrap.Modal(document.getElementById('deleteProductModal'));
  const productNameToDelete = document.getElementById('productNameToDelete');
  const deleteProductForm = document.getElementById('deleteProductForm');
  
  deleteButtons.forEach(button => {
    button.addEventListener('click', function() {
      const productId = this.getAttribute('data-product-id');
      const productName = this.getAttribute('data-product-name');
      
      // Update modal content
      productNameToDelete.textContent = `"${productName}"`;
      deleteProductForm.action = `/admin/products/delete/${productId}`;
      
      // Show modal
      deleteProductModal.show();
    });
  });
  
  // Handle form submission for delete
  if (deleteProductForm) {
    deleteProductForm.addEventListener('submit', function(e) {
      e.preventDefault();
      
      const submitButton = this.querySelector('button[type="submit"]');
      const originalButtonText = submitButton.innerHTML;
      
      // Show loading state
      submitButton.disabled = true;
      submitButton.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Eliminando...';
      
      // Submit the form
      fetch(this.action, {
        method: 'POST',
        headers: {
          'X-Requested-With': 'XMLHttpRequest'
        },
        body: new FormData(this)
      })
      .then(response => {
        if (!response.ok) {
          throw new Error('Error al eliminar el producto');
        }
        return response.json();
      })
      .then(data => {
        // Close the modal
        deleteProductModal.hide();
        
        // Show success message
        showToast(
          '¡Producto eliminado!', 
          'El producto ha sido eliminado correctamente.',
          'success'
        );
        
        // Remove the row from the table
        const row = document.querySelector(`.delete-product[data-product-id="${data.productId}"]`).closest('tr');
        if (row) {
          row.style.transition = 'all 0.3s ease';
          row.style.opacity = '0';
          setTimeout(() => {
            row.remove();
            
            // If no more products, show empty state
            const tbody = document.querySelector('tbody');
            if (tbody && tbody.children.length === 0) {
              const emptyRow = document.createElement('tr');
              emptyRow.innerHTML = `
                <td colspan="7" class="text-center py-4">
                  <div class="text-muted">
                    <i class="bi bi-inbox display-6 d-block mb-2"></i>
                    No se encontraron productos que coincidan con los filtros seleccionados.
                  </div>
                  <a href="/admin/products" class="btn btn-primary mt-3">
                    <i class="bi bi-arrow-counterclockwise me-1"></i> Restablecer filtros
                  </a>
                </td>
              `;
              tbody.appendChild(emptyRow);
            }
          }, 300);
        } else {
          // If we can't find the row, just reload the page
          window.location.reload();
        }
      })
      .catch(error => {
        console.error('Error:', error);
        
        // Show error message
        showToast(
          'Error', 
          'No se pudo eliminar el producto. Por favor, inténtalo de nuevo.',
          'danger'
        );
        
        // Reset button
        submitButton.disabled = false;
        submitButton.innerHTML = originalButtonText;
      });
    });
  }
  
  // Filter form submission with enter key
  const filterForm = document.getElementById('filterForm');
  if (filterForm) {
    const inputs = filterForm.querySelectorAll('input, select');
    
    inputs.forEach(input => {
      input.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          filterForm.submit();
        }
      });
    });
  }
  
  // Show toast notification
  function showToast(title, message, type = 'info') {
    // Check if toast container exists, if not create it
    let toastContainer = document.getElementById('toast-container');
    if (!toastContainer) {
      toastContainer = document.createElement('div');
      toastContainer.id = 'toast-container';
      toastContainer.style.position = 'fixed';
      toastContainer.style.top = '20px';
      toastContainer.style.right = '20px';
      toastContainer.style.zIndex = '1100';
      document.body.appendChild(toastContainer);
    }
    
    // Create toast element
    const toastId = 'toast-' + Date.now();
    const toast = document.createElement('div');
    toast.id = toastId;
    toast.className = `toast align-items-center text-white bg-${type} border-0`;
    toast.role = 'alert';
    toast.setAttribute('aria-live', 'assertive');
    toast.setAttribute('aria-atomic', 'true');
    
    toast.innerHTML = `
      <div class="d-flex">
        <div class="toast-body">
          <strong>${title}</strong><br>
          ${message}
        </div>
        <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
      </div>
    `;
    
    // Add to container
    toastContainer.appendChild(toast);
    
    // Initialize and show toast
    const bsToast = new bootstrap.Toast(toast, {
      autohide: true,
      delay: 5000
    });
    
    // Remove from DOM after hide
    toast.addEventListener('hidden.bs.toast', function() {
      toast.remove();
    });
    
    bsToast.show();
  }
  
  // Handle bulk actions
  const selectAllCheckbox = document.getElementById('selectAll');
  const productCheckboxes = document.querySelectorAll('.product-checkbox');
  const bulkActionSelect = document.getElementById('bulkAction');
  const applyBulkActionBtn = document.getElementById('applyBulkAction');
  
  if (selectAllCheckbox) {
    selectAllCheckbox.addEventListener('change', function() {
      const isChecked = this.checked;
      productCheckboxes.forEach(checkbox => {
        checkbox.checked = isChecked;
      });
      updateBulkActionButton();
    });
  }
  
  if (productCheckboxes.length > 0) {
    productCheckboxes.forEach(checkbox => {
      checkbox.addEventListener('change', updateBulkActionButton);
    });
  }
  
  function updateBulkActionButton() {
    const checkedBoxes = document.querySelectorAll('.product-checkbox:checked');
    if (checkedBoxes.length > 0) {
      applyBulkActionBtn.disabled = false;
      applyBulkActionBtn.textContent = `Aplicar a ${checkedBoxes.length} productos`;
    } else {
      applyBulkActionBtn.disabled = true;
      applyBulkActionBtn.textContent = 'Aplicar acción';
    }
  }
  
  if (applyBulkActionBtn && bulkActionSelect) {
    applyBulkActionBtn.addEventListener('click', function() {
      const action = bulkActionSelect.value;
      const selectedProducts = [];
      
      document.querySelectorAll('.product-checkbox:checked').forEach(checkbox => {
        selectedProducts.push(checkbox.value);
      });
      
      if (selectedProducts.length === 0) {
        showToast('Error', 'Selecciona al menos un producto', 'danger');
        return;
      }
      
      if (action === 'delete') {
        if (!confirm(`¿Estás seguro de que deseas eliminar ${selectedProducts.length} productos seleccionados?`)) {
          return;
        }
      }
      
      // Show loading state
      const originalText = this.innerHTML;
      this.disabled = true;
      this.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Procesando...';
      
      // Send bulk action request
      fetch('/admin/products/bulk-action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        },
        body: JSON.stringify({
          action,
          productIds: selectedProducts
        })
      })
      .then(response => {
        if (!response.ok) {
          throw new Error('Error al procesar la acción masiva');
        }
        return response.json();
      })
      .then(data => {
        // Show success message
        let message = '';
        
        switch(action) {
          case 'publish':
            message = `${data.count} productos publicados correctamente`;
            break;
          case 'unpublish':
            message = `${data.count} productos ocultados correctamente`;
            break;
          case 'delete':
            message = `${data.count} productos eliminados correctamente`;
            break;
          default:
            message = 'Acción completada correctamente';
        }
        
        showToast('¡Acción completada!', message, 'success');
        
        // Reload the page to reflect changes
        setTimeout(() => {
          window.location.reload();
        }, 1500);
      })
      .catch(error => {
        console.error('Error:', error);
        showToast('Error', 'No se pudo completar la acción. Por favor, inténtalo de nuevo.', 'danger');
      })
      .finally(() => {
        // Reset button
        this.disabled = false;
        this.innerHTML = originalText;
      });
    });
  }
});
