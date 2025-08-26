document.addEventListener('DOMContentLoaded', function() {
  // DOM Elements
  const sortSelect = document.getElementById('sort-by');
  const productsGrid = document.querySelector('.products-grid');
  const categoryButtons = document.querySelectorAll('.category-btn');
  const wishlistButtons = document.querySelectorAll('.wishlist-btn');
  const addToCartButtons = document.querySelectorAll('.add-to-cart');
  const quickViewButtons = document.querySelectorAll('.quick-view');
  const deleteButtons = document.querySelectorAll('.delete-product');
  const modal = document.getElementById('quickViewModal');
  const deleteModal = document.getElementById('deleteConfirmModal');
  const closeModalButtons = document.querySelectorAll('.close-modal, .modal');
  const cancelDeleteBtn = document.getElementById('cancelDelete');
  const confirmDeleteBtn = document.getElementById('confirmDelete');
  
  // Current product ID for deletion
  let currentProductId = null;
  
  // Sort products
  if (sortSelect) {
    sortSelect.addEventListener('change', function() {
      const sortValue = this.value;
      const url = new URL(window.location.href);
      url.searchParams.set('sort', sortValue);
      window.location.href = url.toString();
    });
  }
  
  // Filter by category
  categoryButtons.forEach(button => {
    button.addEventListener('click', function(e) {
      e.preventDefault();
      const category = this.getAttribute('data-category');
      let url = '/products';
      
      if (category && category !== 'all') {
        url += `?category=${category}`;
      }
      
      window.location.href = url;
    });
  });
  
  // Toggle wishlist
  function toggleWishlist(button) {
    const productId = button.getAttribute('data-product-id');
    const icon = button.querySelector('i');
    const isActive = icon.classList.contains('fas');
    
    // Toggle icon
    if (isActive) {
      icon.classList.remove('fas');
      icon.classList.add('far');
      // Remove from wishlist
      removeFromWishlist(productId);
    } else {
      icon.classList.remove('far');
      icon.classList.add('fas');
      // Add to wishlist
      addToWishlist(productId);
    }
    
    // Add animation
    button.classList.add('active');
    setTimeout(() => {
      button.classList.remove('active');
    }, 300);
  }
  
  // Add to wishlist
  function addToWishlist(productId) {
    // In a real app, this would be an API call
    fetch('/api/wishlist/add', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ productId })
    })
    .then(response => response.json())
    .then(data => {
      if (data.success) {
        showNotification('Producto agregado a favoritos');
      }
    })
    .catch(error => {
      console.error('Error adding to wishlist:', error);
      showNotification('Error al agregar a favoritos', 'error');
    });
  }
  
  // Remove from wishlist
  function removeFromWishlist(productId) {
    // In a real app, this would be an API call
    fetch(`/api/wishlist/remove/${productId}`, {
      method: 'DELETE'
    })
    .then(response => response.json())
    .then(data => {
      if (data.success) {
        showNotification('Producto eliminado de favoritos');
      }
    })
    .catch(error => {
      console.error('Error removing from wishlist:', error);
      showNotification('Error al eliminar de favoritos', 'error');
    });
  }
  
  // Add to cart
  function addToCart(productId, quantity = 1) {
    // In a real app, this would be an API call
    fetch('/api/cart/add', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ productId, quantity })
    })
    .then(response => response.json())
    .then(data => {
      if (data.success) {
        updateCartCount(data.cartCount);
        showNotification('Producto agregado al carrito');
      }
    })
    .catch(error => {
      console.error('Error adding to cart:', error);
      showNotification('Error al agregar al carrito', 'error');
    });
  }
  
  // Update cart count in the header
  function updateCartCount(count) {
    const cartCount = document.querySelector('.cart-count');
    if (cartCount) {
      cartCount.textContent = count;
      cartCount.style.display = count > 0 ? 'flex' : 'none';
    }
  }
  
  // Show quick view modal
  function showQuickView(productId) {
    // In a real app, this would fetch the product details
    fetch(`/api/products/${productId}/quick-view`)
      .then(response => response.json())
      .then(data => {
        if (data.success) {
          const modalContent = document.querySelector('.quick-view-content');
          modalContent.innerHTML = `
            <div class="quick-view-container">
              <div class="quick-view-images">
                <div class="main-image">
                  <img src="${data.product.images[0]}" alt="${data.product.name}">
                </div>
                <div class="thumbnail-images">
                  ${data.product.images.slice(0, 4).map((image, index) => `
                    <div class="thumbnail ${index === 0 ? 'active' : ''}" data-image="${image}">
                      <img src="${image}" alt="Thumbnail ${index + 1}">
                    </div>
                  `).join('')}
                </div>
              </div>
              <div class="quick-view-details">
                <h2>${data.product.name}</h2>
                <div class="price">
                  ${data.product.discountPrice ? `
                    <span class="original-price">$${data.product.price.toFixed(2)}</span>
                    <span class="sale-price">$${data.product.discountPrice.toFixed(2)}</span>
                  ` : `
                    <span>$${data.product.price.toFixed(2)}</span>
                  `}
                </div>
                <div class="description">
                  <p>${data.product.description || 'No hay descripción disponible.'}</p>
                </div>
                <form class="add-to-cart-form">
                  <div class="form-group">
                    <label for="size">Talla</label>
                    <select id="size" name="size" required>
                      <option value="">Seleccionar talla</option>
                      ${data.product.sizes.map(size => `
                        <option value="${size}" ${size === 'M' ? 'selected' : ''}>${size}</option>
                      `).join('')}
                    </select>
                  </div>
                  <div class="form-group">
                    <label for="quantity">Cantidad</label>
                    <div class="quantity-selector">
                      <button type="button" class="quantity-btn minus">-</button>
                      <input type="number" id="quantity" name="quantity" value="1" min="1" max="10">
                      <button type="button" class="quantity-btn plus">+</button>
                    </div>
                  </div>
                  <button type="submit" class="btn btn-primary">
                    <i class="fas fa-shopping-cart"></i> Añadir al carrito
                  </button>
                </form>
                <div class="product-meta">
                  <div class="meta-item">
                    <span>Categoría:</span>
                    <a href="/products?category=${data.product.category}">${data.product.category}</a>
                  </div>
                  <div class="meta-item">
                    <span>Disponibilidad:</span>
                    <span class="in-stock">${data.product.inStock ? 'En stock' : 'Agotado'}</span>
                  </div>
                </div>
              </div>
            </div>
          `;
          
          // Add event listeners for the quick view modal
          const thumbnails = modalContent.querySelectorAll('.thumbnail');
          const mainImage = modalContent.querySelector('.main-image img');
          
          thumbnails.forEach(thumb => {
            thumb.addEventListener('click', function() {
              const image = this.getAttribute('data-image');
              mainImage.src = image;
              thumbnails.forEach(t => t.classList.remove('active'));
              this.classList.add('active');
            });
          });
          
          // Quantity selector
          const quantityInput = modalContent.querySelector('#quantity');
          const minusBtn = modalContent.querySelector('.quantity-btn.minus');
          const plusBtn = modalContent.querySelector('.quantity-btn.plus');
          
          minusBtn.addEventListener('click', () => {
            const currentValue = parseInt(quantityInput.value);
            if (currentValue > 1) {
              quantityInput.value = currentValue - 1;
            }
          });
          
          plusBtn.addEventListener('click', () => {
            const currentValue = parseInt(quantityInput.value);
            if (currentValue < 10) {
              quantityInput.value = currentValue + 1;
            }
          });
          
          // Add to cart form
          const addToCartForm = modalContent.querySelector('.add-to-cart-form');
          addToCartForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const quantity = parseInt(quantityInput.value);
            addToCart(data.product.id, quantity);
            closeModal(modal);
          });
          
          // Show the modal
          openModal(modal);
        }
      })
      .catch(error => {
        console.error('Error loading quick view:', error);
        showNotification('Error al cargar la vista rápida', 'error');
      });
  }
  
  // Show delete confirmation modal
  function showDeleteConfirmation(productId, productName) {
    currentProductId = productId;
    const modal = document.getElementById('deleteConfirmModal');
    const productNameEl = modal.querySelector('.product-name');
    
    if (productNameEl) {
      productNameEl.textContent = productName;
    }
    
    openModal(modal);
  }
  
  // Delete product
  function deleteProduct(productId) {
    if (!productId) return;
    
    fetch(`/products/${productId}`, {
      method: 'DELETE',
      headers: {
        'X-Requested-With': 'XMLHttpRequest',
        'Content-Type': 'application/json'
      }
    })
    .then(response => response.json())
    .then(data => {
      if (data.success) {
        showNotification('Producto eliminado correctamente');
        // Remove the product card from the DOM
        const productCard = document.querySelector(`.product-card[data-product-id="${productId}"]`);
        if (productCard) {
          productCard.style.opacity = '0';
          setTimeout(() => {
            productCard.remove();
            // If no products left, show empty state
            if (!document.querySelector('.product-card')) {
              showEmptyState();
            }
          }, 300);
        }
      } else {
        throw new Error(data.message || 'Error al eliminar el producto');
      }
    })
    .catch(error => {
      console.error('Error deleting product:', error);
      showNotification('Error al eliminar el producto', 'error');
    });
  }
  
  // Show empty state when no products are left
  function showEmptyState() {
    const emptyState = document.createElement('div');
    emptyState.className = 'no-products';
    emptyState.innerHTML = `
      <i class="fas fa-box-open"></i>
      <h3>No hay productos</h3>
      <p>No hay productos disponibles en esta categoría en este momento.</p>
      <a href="/products" class="btn btn-primary">Ver todos los productos</a>
    `;
    
    const productsGrid = document.querySelector('.products-grid');
    if (productsGrid) {
      productsGrid.innerHTML = '';
      productsGrid.appendChild(emptyState);
    }
  }
  
  // Show notification
  function showNotification(message, type = 'success') {
    // Create notification element if it doesn't exist
    let notification = document.querySelector('.notification');
    
    if (!notification) {
      notification = document.createElement('div');
      notification.className = `notification ${type}`;
      document.body.appendChild(notification);
    } else {
      notification.className = `notification ${type}`;
    }
    
    notification.textContent = message;
    notification.classList.add('show');
    
    // Hide after 3 seconds
    setTimeout(() => {
      notification.classList.remove('show');
      setTimeout(() => {
        notification.remove();
      }, 300);
    }, 3000);
  }
  
  // Open modal
  function openModal(modal) {
    if (!modal) return;
    
    document.body.style.overflow = 'hidden';
    modal.style.display = 'flex';
    setTimeout(() => {
      modal.classList.add('active');
    }, 10);
  }
  
  // Close modal
  function closeModal(modal) {
    if (!modal) return;
    
    modal.classList.remove('active');
    setTimeout(() => {
      modal.style.display = 'none';
      document.body.style.overflow = '';
    }, 300);
  }
  
  // Event Delegation for dynamically added elements
  document.addEventListener('click', function(e) {
    // Wishlist button
    if (e.target.closest('.wishlist-btn')) {
      e.preventDefault();
      const button = e.target.closest('.wishlist-btn');
      toggleWishlist(button);
    }
    
    // Add to cart button
    if (e.target.closest('.add-to-cart')) {
      e.preventDefault();
      const button = e.target.closest('.add-to-cart');
      const productId = button.getAttribute('data-product-id');
      addToCart(productId);
    }
    
    // Quick view button
    if (e.target.closest('.quick-view')) {
      e.preventDefault();
      const button = e.target.closest('.quick-view');
      const productId = button.getAttribute('data-product-id');
      showQuickView(productId);
    }
    
    // Delete product button
    if (e.target.closest('.delete-product')) {
      e.preventDefault();
      const button = e.target.closest('.delete-product');
      const productId = button.getAttribute('data-product-id');
      const productCard = button.closest('.product-card');
      const productName = productCard ? productCard.querySelector('.product-title').textContent.trim() : 'este producto';
      showDeleteConfirmation(productId, productName);
    }
    
    // Close modal when clicking outside content
    if (e.target.classList.contains('modal')) {
      closeModal(e.target);
    }
  });
  
  // Close modal with close button
  closeModalButtons.forEach(button => {
    button.addEventListener('click', function() {
      const modal = this.closest('.modal');
      closeModal(modal);
    });
  });
  
  // Cancel delete
  if (cancelDeleteBtn) {
    cancelDeleteBtn.addEventListener('click', function() {
      closeModal(deleteModal);
    });
  }
  
  // Confirm delete
  if (confirmDeleteBtn) {
    confirmDeleteBtn.addEventListener('click', function() {
      if (currentProductId) {
        deleteProduct(currentProductId);
        closeModal(deleteModal);
        currentProductId = null;
      }
    });
  }
  
  // Close modal with Escape key
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
      const openModal = document.querySelector('.modal.active');
      if (openModal) {
        closeModal(openModal);
      }
    }
  });
  
  // Initialize tooltips
  const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
  tooltipTriggerList.map(function (tooltipTriggerEl) {
    return new bootstrap.Tooltip(tooltipTriggerEl);
  });
});
