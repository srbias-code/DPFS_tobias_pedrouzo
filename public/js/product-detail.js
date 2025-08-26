document.addEventListener('DOMContentLoaded', function() {
  // DOM Elements
  const mainImage = document.getElementById('main-product-image');
  const thumbnails = document.querySelectorAll('.thumbnail');
  const colorOptions = document.querySelectorAll('.color-option');
  const sizeOptions = document.querySelectorAll('.size-option');
  const quantityInput = document.querySelector('.quantity-input');
  const minusBtn = document.querySelector('.quantity-btn.minus');
  const plusBtn = document.querySelector('.quantity-btn.plus');
  const addToCartBtn = document.querySelector('.btn-add-to-cart');
  const wishlistBtn = document.querySelector('.btn-wishlist');
  const tabHeaders = document.querySelectorAll('.tab-header');
  const tabPanes = document.querySelectorAll('.tab-pane');
  const shareButtons = document.querySelectorAll('.share-btn');
  
  // Current product state
  let selectedColor = '';
  let selectedSize = '';
  let quantity = 1;
  let isInWishlist = false;
  
  // Initialize
  function init() {
    // Set initial selected color if exists
    const activeColor = document.querySelector('.color-option.active');
    if (activeColor) {
      selectedColor = activeColor.getAttribute('data-color');
      updateSelectedColor(selectedColor);
    }
    
    // Set initial selected size if exists
    const activeSize = document.querySelector('.size-option.active');
    if (activeSize) {
      selectedSize = activeSize.getAttribute('data-size');
    }
    
    // Set initial quantity
    if (quantityInput) {
      quantity = parseInt(quantityInput.value) || 1;
    }
    
    // Check if product is in wishlist (this would come from the server in a real app)
    if (wishlistBtn && wishlistBtn.classList.contains('active')) {
      isInWishlist = true;
    }
    
    // Initialize tabs
    if (tabPanes.length > 0) {
      tabPanes[0].classList.add('active');
    }
    
    // Add event listeners
    addEventListeners();
    updateAddToCartButton();
  }
  
  // Add all event listeners
  function addEventListeners() {
    // Thumbnail click
    thumbnails.forEach(thumb => {
      thumb.addEventListener('click', handleThumbnailClick);
    });
    
    // Color selection
    colorOptions.forEach(option => {
      option.addEventListener('click', handleColorSelect);
    });
    
    // Size selection
    sizeOptions.forEach(option => {
      if (!option.classList.contains('out-of-stock')) {
        option.addEventListener('click', handleSizeSelect);
      }
    });
    
    // Quantity controls
    if (minusBtn) minusBtn.addEventListener('click', decreaseQuantity);
    if (plusBtn) plusBtn.addEventListener('click', increaseQuantity);
    if (quantityInput) {
      quantityInput.addEventListener('change', handleQuantityChange);
      quantityInput.addEventListener('keydown', preventNonNumericInput);
    }
    
    // Add to cart
    if (addToCartBtn) {
      addToCartBtn.addEventListener('click', handleAddToCart);
    }
    
    // Wishlist toggle
    if (wishlistBtn) {
      wishlistBtn.addEventListener('click', toggleWishlist);
    }
    
    // Tab switching
    tabHeaders.forEach((header, index) => {
      header.addEventListener('click', () => switchTab(index));
    });
    
    // Share buttons
    shareButtons.forEach(btn => {
      btn.addEventListener('click', handleShare);
    });
  }
  
  // Handle thumbnail click
  function handleThumbnailClick(e) {
    const thumbnail = e.currentTarget;
    const imageSrc = thumbnail.getAttribute('data-image');
    
    if (mainImage && imageSrc) {
      // Update main image
      mainImage.style.opacity = 0;
      
      // Wait for fade out
      setTimeout(() => {
        mainImage.src = imageSrc;
        mainImage.style.opacity = 1;
      }, 200);
      
      // Update active thumbnail
      thumbn.forEach(t => t.classList.remove('active'));
      thumbnail.classList.add('active');
    }
  }
  
  // Handle color selection
  function handleColorSelect(e) {
    const option = e.currentTarget;
    const color = option.getAttribute('data-color');
    
    if (color !== selectedColor) {
      // Update selected color
      selectedColor = color;
      
      // Update UI
      colorOptions.forEach(opt => opt.classList.remove('active'));
      option.classList.add('active');
      
      // Update selected color text if exists
      const selectedColorText = document.getElementById('selected-color');
      if (selectedColorText) {
        selectedColorText.textContent = color;
      }
      
      // In a real app, you would fetch the appropriate image for the selected color
      updateProductVariant();
      updateAddToCartButton();
    }
  }
  
  // Handle size selection
  function handleSizeSelect(e) {
    const option = e.currentTarget;
    const size = option.getAttribute('data-size');
    
    if (size !== selectedSize) {
      // Update selected size
      selectedSize = size;
      
      // Update UI
      sizeOptions.forEach(opt => opt.classList.remove('active'));
      option.classList.add('active');
      
      updateAddToCartButton();
    }
  }
  
  // Update product variant (e.g., change images, price, etc.)
  function updateProductVariant() {
    // In a real app, this would fetch variant data from the server
    // and update the UI accordingly (images, price, availability, etc.)
    console.log('Selected variant:', { color: selectedColor, size: selectedSize });
    
    // Example: Update main image based on color
    // This is a simplified example - in a real app, you'd have a mapping of color to images
    if (mainImage && selectedColor) {
      const currentSrc = mainImage.src;
      const newSrc = currentSrc.replace(/_\w+\.(jpg|jpeg|png|webp)/i, `_${selectedColor.toLowerCase()}.$1`);
      
      // Fade out current image
      mainImage.style.opacity = 0;
      
      // Load new image
      const img = new Image();
      img.onload = function() {
        // Update image source and fade in
        mainImage.src = newSrc;
        mainImage.style.opacity = 1;
      };
      img.src = newSrc;
    }
  }
  
  // Quantity controls
  function decreaseQuantity() {
    if (quantity > 1) {
      quantity--;
      updateQuantityInput();
    }
  }
  
  function increaseQuantity() {
    const max = parseInt(quantityInput.getAttribute('max')) || 10;
    if (quantity < max) {
      quantity++;
      updateQuantityInput();
    }
  }
  
  function handleQuantityChange(e) {
    const value = parseInt(e.target.value) || 1;
    const max = parseInt(e.target.getAttribute('max')) || 10;
    quantity = Math.min(Math.max(1, value), max);
    updateQuantityInput();
  }
  
  function updateQuantityInput() {
    if (quantityInput) {
      quantityInput.value = quantity;
      quantityInput.dispatchEvent(new Event('change'));
    }
  }
  
  // Prevent non-numeric input in quantity field
  function preventNonNumericInput(e) {
    // Allow: backspace, delete, tab, escape, enter, decimal point
    if ([46, 8, 9, 27, 13, 110, 190].includes(e.keyCode) ||
        // Allow: Ctrl+A, Command+A
        (e.keyCode === 65 && (e.ctrlKey === true || e.metaKey === true)) ||
        // Allow: home, end, left, right, down, up
        (e.keyCode >= 35 && e.keyCode <= 40)) {
      return;
    }
    
    // Ensure that it is a number and stop the keypress
    if ((e.shiftKey || (e.keyCode < 48 || e.keyCode > 57)) && (e.keyCode < 96 || e.keyCode > 105)) {
      e.preventDefault();
    }
  }
  
  // Update add to cart button state
  function updateAddToCartButton() {
    if (!addToCartBtn) return;
    
    // Check if all required options are selected
    const hasColorOptions = colorOptions.length === 0 || selectedColor;
    const hasSizeOptions = sizeOptions.length === 0 || selectedSize;
    
    if (hasColorOptions && hasSizeOptions) {
      addToCartBtn.disabled = false;
      addToCartBtn.title = '';
    } else {
      addToCartBtn.disabled = true;
      
      // Set appropriate tooltip
      if (!selectedColor && colorOptions.length > 0) {
        addToCartBtn.title = 'Por favor selecciona un color';
      } else if (!selectedSize && sizeOptions.length > 0) {
        addToCartBtn.title = 'Por favor selecciona una talla';
      }
    }
  }
  
  // Handle add to cart
  function handleAddToCart(e) {
    e.preventDefault();
    
    // In a real app, this would send a request to the server
    console.log('Adding to cart:', {
      productId: addToCartBtn.getAttribute('data-product-id'),
      color: selectedColor,
      size: selectedSize,
      quantity: quantity
    });
    
    // Show success message
    showNotification('Producto agregado al carrito', 'success');
    
    // Update cart count in header
    updateCartCount();
  }
  
  // Toggle wishlist
  function toggleWishlist() {
    isInWishlist = !isInWishlist;
    
    // Update UI
    if (wishlistBtn) {
      if (isInWishlist) {
        wishlistBtn.classList.add('active');
        wishlistBtn.innerHTML = '<i class="fas fa-heart"></i> En tu lista de deseos';
        showNotification('Agregado a tu lista de deseos', 'success');
      } else {
        wishlistBtn.classList.remove('active');
        wishlistBtn.innerHTML = '<i class="far fa-heart"></i> Añadir a la lista de deseos';
        showNotification('Eliminado de tu lista de deseos', 'info');
      }
    }
    
    // In a real app, this would send a request to the server
    console.log(isInWishlist ? 'Added to wishlist' : 'Removed from wishlist');
  }
  
  // Switch between tabs
  function switchTab(index) {
    // Update tab headers
    tabHeaders.forEach((header, i) => {
      if (i === index) {
        header.classList.add('active');
      } else {
        header.classList.remove('active');
      }
    });
    
    // Update tab panes
    tabPanes.forEach((pane, i) => {
      if (i === index) {
        pane.classList.add('active');
      } else {
        pane.classList.remove('active');
      }
    });
  }
  
  // Handle share button clicks
  function handleShare(e) {
    e.preventDefault();
    const platform = e.currentTarget.getAttribute('data-platform');
    const url = encodeURIComponent(window.location.href);
    const title = encodeURIComponent(document.title);
    const image = document.querySelector('meta[property="og:image"]')?.content || '';
    
    let shareUrl = '';
    
    switch (platform) {
      case 'facebook':
        shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${url}`;
        break;
      case 'twitter':
        shareUrl = `https://twitter.com/intent/tweet?url=${url}&text=${title}`;
        break;
      case 'pinterest':
        shareUrl = `https://pinterest.com/pin/create/button/?url=${url}&media=${image}&description=${title}`;
        break;
      case 'whatsapp':
        shareUrl = `https://wa.me/?text=${title}%20${url}`;
        break;
      case 'email':
        shareUrl = `mailto:?subject=${title}&body=Mira%20este%20producto:%20${url}`;
        break;
      default:
        return;
    }
    
    // Open share dialog in a popup for social networks
    if (platform !== 'email') {
      const width = 600;
      const height = 400;
      const left = (window.innerWidth - width) / 2;
      const top = (window.innerHeight - height) / 2;
      
      window.open(
        shareUrl,
        'Share',
        `width=${width},height=${height},top=${top},left=${left}`
      );
    } else {
      // For email, just open the default mail client
      window.location.href = shareUrl;
    }
  }
  
  // Update cart count in header
  function updateCartCount() {
    // In a real app, this would fetch the current cart count from the server
    const cartCount = document.querySelector('.cart-count');
    if (cartCount) {
      const currentCount = parseInt(cartCount.textContent) || 0;
      const newCount = currentCount + quantity;
      
      cartCount.textContent = newCount;
      cartCount.style.display = newCount > 0 ? 'flex' : 'none';
      
      // Add animation
      cartCount.classList.add('bounce');
      setTimeout(() => {
        cartCount.classList.remove('bounce');
      }, 300);
    }
  }
  
  // Show notification
  function showNotification(message, type = 'info') {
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
  
  // Initialize the product detail page
  init();
});
