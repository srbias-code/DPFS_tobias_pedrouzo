const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { productValidationRules } = require('../middleware/validation');
const productsController = require('../controllers/productsController');

// Middleware to check if user is admin
const isAdmin = (req, res, next) => {
  if (req.session.user && req.session.user.role === 'admin') {
    return next();
  }
  req.flash('error_msg', 'Acceso denegado. Se requieren privilegios de administrador.');
  res.redirect('/');
};

// Ensure uploads directory exists
const uploadDir = path.join(__dirname, '../../public/uploads/products');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const filename = `product-${Date.now()}${ext}`;
    cb(null, filename);
  }
});

// File filter for images
const imageFilter = (req, file, cb) => {
  const filetypes = /jpeg|jpg|png|webp/;
  const mimetype = filetypes.test(file.mimetype);
  const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
  
  if (mimetype && extname) {
    return cb(null, true);
  }
  
  cb(new Error('Solo se permiten imágenes (JPEG, JPG, PNG, WebP)'));
};

// Configure multer for file uploads
const upload = multer({ 
  storage: storage,
  limits: { 
    fileSize: 5 * 1024 * 1024, // 5MB per file
    files: 5 // Max 5 files
  },
  fileFilter: imageFilter
});

// Middleware to handle file upload errors
const handleFileUploadErrors = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'El archivo es demasiado grande. Tamaño máximo: 5MB' });
    } else if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({ error: 'Se excedió el número máximo de archivos permitidos (5)' });
    } else if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({ error: 'Demasiados archivos cargados. Máximo 5 archivos permitidos' });
    }
    return res.status(400).json({ error: err.message });
  } else if (err) {
    return res.status(400).json({ error: err.message });
  }
  next();
};

// Import validation rules
const validation = require('../middleware/validation');
const { save: saveProductRules, update: updateProductRules } = validation.productValidationRules;

// Middleware to check if user is authenticated
const isAuthenticated = (req, res, next) => {
  if (req.session.user) {
    return next();
  }
  req.flash('error_msg', 'Por favor inicia sesión para acceder a esta página');
  res.redirect('/users/login');
};

// Product listing page (public)
router.get('/', productsController.list);

// Search products
router.get('/search', productsController.search);

// Product detail page (public)
router.get('/detail/:id', productsController.detail);

// Shopping cart page (requires authentication)
router.get('/cart', isAuthenticated, productsController.viewCart);

// Add to cart (requires authentication)
router.post('/cart/add', isAuthenticated, [
  check('productId', 'ID de producto inválido').isInt({ min: 1 }),
  check('quantity', 'Cantidad inválida').isInt({ min: 1, max: 10 })
], productsController.addToCart);

// Update cart item quantity (requires authentication)
router.put('/cart/update/:itemId', isAuthenticated, [
  check('quantity', 'Cantidad inválida').isInt({ min: 1, max: 10 })
], productsController.updateCartItem);

// Remove item from cart (requires authentication)
router.delete('/cart/remove/:itemId', isAuthenticated, productsController.removeFromCart);

// Checkout process (requires authentication)
router.post('/checkout', isAuthenticated, productsController.checkout);

// ====================
// ADMIN ROUTES
// ====================

// Admin product list (requires admin)
router.get('/admin', isAdmin, productsController.adminList);

// Show create product form (requires admin)
router.get('/admin/create', isAdmin, productsController.showCreateForm);

// Create new product (requires admin)
router.post('/admin', 
  isAdmin, 
  upload.array('images', 5), 
  productValidationRules,
  handleFileUploadErrors, 
  productsController.create
);

// Show edit product form (requires admin)
router.get('/admin/:id/edit', isAdmin, productsController.showEditForm);

// Update product (requires admin)
router.put('/admin/:id', 
  isAdmin, 
  upload.array('images', 5), 
  updateProductValidationRules, 
  handleFileUploadErrors, 
  productsController.update
);

// Delete product (requires admin)
router.delete('/admin/:id', isAdmin, productsController.delete);

// Toggle product status (active/inactive) (requires admin)
router.patch('/admin/:id/toggle-status', isAdmin, productsController.toggleStatus);

// Product detail page (admin view)
router.get('/admin/:id', isAdmin, productsController.adminDetail);

// Handle image deletion (admin)
router.delete('/:productId/images/:imageIndex', 
  isAdmin, 
  async (req, res, next) => {
    try {
      const { productId, imageIndex } = req.params;
      const product = await productsController.products.getById(productId);
      
      if (!product) {
        return res.status(404).json({ 
          success: false, 
          message: 'Producto no encontrado' 
        });
      }
      
      // Remove the image from the array
      const imageIndexNum = parseInt(imageIndex);
      if (isNaN(imageIndexNum) || imageIndexNum < 0 || imageIndexNum >= product.images.length) {
        return res.status(400).json({ 
          success: false, 
          message: 'Índice de imagen no válido' 
        });
      }
      
      // Get the image path to delete the file
      const imageUrl = product.images[imageIndexNum];
      const imagePath = path.join(uploadDir, path.basename(imageUrl));
      
      // Remove the image from the array
      product.images.splice(imageIndexNum, 1);
      
      // Update the product
      await productsController.products.update(productId, { 
        images: product.images 
      });
      
      // Delete the file
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
      
      res.json({ 
        success: true, 
        message: 'Imagen eliminada correctamente' 
      });
      
    } catch (error) {
      console.error('Error deleting image:', error);
      next(error);
    }
  });

// Export the router
module.exports = router;
