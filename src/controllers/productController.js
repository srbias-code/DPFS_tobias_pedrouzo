const { products, users } = require('../utils/dataHandler');
const path = require('path');
const fs = require('fs').promises;
const fsSync = require('fs');
const { v4: uuidv4 } = require('uuid');

// Helper function to handle file uploads
const handleFileUploads = (files, uploadDir) => {
  if (!files || files.length === 0) return [];
  
  return files.map(file => {
    // Create a unique filename
    const ext = path.extname(file.originalname).toLowerCase();
    const filename = `${uuidv4()}${ext}`;
    const filepath = path.join(uploadDir, filename);
    
    // Move the file to the uploads directory
    return new Promise((resolve, reject) => {
      fsSync.rename(file.path, filepath, err => {
        if (err) {
          console.error('Error moving file:', err);
          // Try to delete the temp file if moving failed
          fsSync.unlink(file.path, () => {});
          return reject(err);
        }
        
        // Return relative path for database storage
        resolve(path.join('uploads', 'products', filename));
      });
    });
  });
};

// Helper function to clean up files on error
const cleanupFiles = async (filePaths) => {
  if (!filePaths || filePaths.length === 0) return;
  
  await Promise.allSettled(
    filePaths.map(filePath => {
      const fullPath = path.join(__dirname, '../public', filePath);
      return fs.unlink(fullPath).catch(err => {
        console.error('Error deleting file:', err);
      });
    })
  );
};

// Get all products with optional filtering and sorting
exports.getAllProducts = async (req, res) => {
  try {
    const { category, sort, search, page = 1, limit = 12 } = req.query;
    let allProducts = await products.getAll();
    
    // Filter by category if provided
    if (category) {
      allProducts = allProducts.filter(p => p.category === category);
    }
    
    // Search functionality
    if (search) {
      const searchTerm = search.toLowerCase();
      allProducts = allProducts.filter(p => 
        p.name.toLowerCase().includes(searchTerm) ||
        p.description.toLowerCase().includes(searchTerm) ||
        p.category.toLowerCase().includes(searchTerm)
      );
    }
    
    // Sort products
    if (sort === 'price-asc') {
      allProducts.sort((a, b) => a.price - b.price);
    } else if (sort === 'price-desc') {
      allProducts.sort((a, b) => b.price - a.price);
    } else if (sort === 'newest') {
      allProducts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    } else if (sort === 'popular') {
      allProducts.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    }
    
    // Pagination
    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;
    const totalPages = Math.ceil(allProducts.length / limit);
    const paginatedProducts = allProducts.slice(startIndex, endIndex);
    
    // Get unique categories for filter
    const categories = [...new Set((await products.getAll()).map(p => p.category))];
    
    res.render('products/list', {
      title: 'Productos - Aurora',
      products: paginatedProducts,
      categories,
      selectedCategory: category,
      selectedSort: sort || 'featured',
      searchQuery: search || '',
      currentPage: parseInt(page),
      totalPages,
      hasNextPage: endIndex < allProducts.length,
      hasPreviousPage: startIndex > 0,
      user: req.session.user
    });
  } catch (error) {
    console.error('Error getting products:', error);
    req.flash('error', 'Error al cargar los productos');
    res.redirect('/');
  }
};

// Get product details
exports.getProductDetail = async (req, res, next) => {
  try {
    const product = await products.getById(req.params.id);
    if (!product) {
      const error = new Error('Producto no encontrado');
      error.statusCode = 404;
      return next(error);
    }
    
    // Get related products (same category, excluding current)
    const relatedProducts = (await products.getAll())
      .filter(p => p.category === product.category && p.id !== product.id)
      .slice(0, 4);
    
    res.render('products/detail', {
      title: `${product.name} - Aurora`,
      product,
      relatedProducts,
      user: req.session.user
    });
  } catch (error) {
    console.error('Error getting product details:', error);
    next(error);
  }
};

// Admin: List all products
exports.adminListProducts = async (req, res, next) => {
  try {
    const allProducts = await products.getAll();
    res.render('admin/products/list', {
      title: 'Administrar Productos - Aurora',
      products: allProducts,
      user: req.session.user,
      success: req.flash('success'),
      error: req.flash('error')
    });
  } catch (error) {
    console.error('Error in admin product list:', error);
    next(error);
  }
};

// Admin: Show create product form
exports.showCreateForm = (req, res, next) => {
  try {
    res.render('admin/products/form', {
      title: 'Crear Producto - Aurora',
      product: null,
      isEdit: false,
      user: req.session.user,
      success: req.flash('success'),
      error: req.flash('error')
    });
  } catch (error) {
    next(error);
  }
};

// Admin: Create new product
exports.createProduct = async (req, res, next) => {
  const uploadDir = path.join(__dirname, '../public/uploads/products');
  let savedFilePaths = [];
  
  try {
    // Ensure upload directory exists
    await fs.mkdir(uploadDir, { recursive: true });
    
    // Handle file uploads
    const fileUploadPromises = handleFileUploads(req.files, uploadDir);
    savedFilePaths = await Promise.all(fileUploadPromises);
    
    const { 
      name, 
      description, 
      price, 
      discountPrice, 
      category, 
      stock, 
      features,
      colors: colorsJson,
      sizes: sizesJson
    } = req.body;
    
    // Parse colors and sizes
    const colors = typeof colorsJson === 'string' ? JSON.parse(colorsJson) : colorsJson || [];
    const sizes = typeof sizesJson === 'string' ? JSON.parse(sizesJson) : sizesJson || [];
    
    // Process features (ensure it's an array)
    let featuresArray = [];
    if (Array.isArray(features)) {
      featuresArray = features.filter(f => f && f.trim() !== '');
    } else if (features && typeof features === 'string' && features.trim() !== '') {
      featuresArray = [features.trim()];
    }
    
    const newProduct = {
      name: name.trim(),
      description: description.trim(),
      price: parseFloat(price),
      discountPrice: discountPrice ? parseFloat(discountPrice) : null,
      category,
      stock: parseInt(stock, 10) || 0,
      colors,
      sizes,
      features: featuresArray,
      images: savedFilePaths,
      rating: 0,
      reviews: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    // Save the product
    await products.create(newProduct);
    
    req.flash('success', 'Producto creado exitosamente');
    res.redirect('/admin/products');
    
  } catch (error) {
    console.error('Error creating product:', error);
    
    // Clean up uploaded files if there was an error
    if (savedFilePaths.length > 0) {
      await cleanupFiles(savedFilePaths);
    }
    
    // If it's a validation error, pass it to the error handler
    if (error.name === 'ValidationError' || error.name === 'ValidatorError') {
      error.statusCode = 400;
      return next(error);
    }
    
    // For other errors, redirect back with a message
    req.flash('error', 'Error al crear el producto. Por favor, inténtalo de nuevo.');
    res.redirect('/admin/products/create');
  }
};

// Admin: Show edit product form
exports.showEditForm = async (req, res, next) => {
  try {
    const product = await products.getById(req.params.id);
    if (!product) {
      const error = new Error('Producto no encontrado');
      error.statusCode = 404;
      return next(error);
    }
    
    res.render('admin/products/form', {
      title: `Editar ${product.name} - Aurora`,
      product,
      isEdit: true,
      user: req.session.user,
      success: req.flash('success'),
      error: req.flash('error')
    });
  } catch (error) {
    next(error);
  }
};

// Admin: Update product
exports.updateProduct = async (req, res, next) => {
  const uploadDir = path.join(__dirname, '../public/uploads/products');
  let savedFilePaths = [];
  
  try {
    const { id } = req.params;
    
    // Get existing product
    const existingProduct = await products.getById(id);
    if (!existingProduct) {
      const error = new Error('Producto no encontrado');
      error.statusCode = 404;
      return next(error);
    }
    
    // Handle new file uploads
    if (req.files && req.files.length > 0) {
      savedFilePaths = await Promise.all(handleFileUploads(req.files, uploadDir));
    }
    
    const { 
      name, 
      description, 
      price, 
      discountPrice, 
      category, 
      stock, 
      features,
      colors: colorsJson,
      sizes: sizesJson,
      existingImages: existingImagesJson
    } = req.body;
    
    // Parse colors, sizes, and existing images
    const colors = typeof colorsJson === 'string' ? JSON.parse(colorsJson) : colorsJson || [];
    const sizes = typeof sizesJson === 'string' ? JSON.parse(sizesJson) : sizesJson || [];
    const existingImages = typeof existingImagesJson === 'string' ? JSON.parse(existingImagesJson) : [];
    
    // Process features (ensure it's an array)
    let featuresArray = [];
    if (Array.isArray(features)) {
      featuresArray = features.filter(f => f && f.trim() !== '');
    } else if (features && typeof features === 'string' && features.trim() !== '') {
      featuresArray = [features.trim()];
    }
    
    // Combine existing images with new ones
    const updatedImages = [...existingImages, ...savedFilePaths];
    
    // Prepare updated product data
    const updatedProduct = {
      ...existingProduct,
      name: name.trim(),
      description: description.trim(),
      price: parseFloat(price),
      discountPrice: discountPrice ? parseFloat(discountPrice) : null,
      category,
      stock: parseInt(stock, 10) || 0,
      colors,
      sizes,
      features: featuresArray,
      images: updatedImages,
      updatedAt: new Date().toISOString()
    };
    
    // Update the product
    await products.update(id, updatedProduct);
    
    req.flash('success', 'Producto actualizado exitosamente');
    res.redirect('/admin/products');
    
  } catch (error) {
    console.error('Error updating product:', error);
    
    // Clean up uploaded files if there was an error
    if (savedFilePaths.length > 0) {
      await cleanupFiles(savedFilePaths);
    }
    
    // If it's a validation error, pass it to the error handler
    if (error.name === 'ValidationError' || error.name === 'ValidatorError') {
      error.statusCode = 400;
      return next(error);
    }
    
    // For other errors, redirect back with a message
    req.flash('error', 'Error al actualizar el producto. Por favor, inténtalo de nuevo.');
    res.redirect(`/admin/products/edit/${req.params.id}`);
  }
};

// Admin: Delete product
exports.deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const product = await products.getById(id);
    
    if (!product) {
      const error = new Error('Producto no encontrado');
      error.statusCode = 404;
      return next(error);
    }
    
    // Delete associated images
    if (product.images && product.images.length > 0) {
      await cleanupFiles(product.images);
    }
    
    // Delete the product
    await products.delete(id);
    
    if (req.xhr || req.headers.accept?.includes('application/json')) {
      return res.json({ 
        success: true, 
        message: 'Producto eliminado exitosamente' 
      });
    }
    
    req.flash('success', 'Producto eliminado exitosamente');
    res.redirect('/admin/products');
    
  } catch (error) {
    console.error('Error deleting product:', error);
    
    if (req.xhr || req.headers.accept?.includes('application/json')) {
      return res.status(500).json({ 
        success: false, 
        message: 'Error al eliminar el producto',
        error: req.app.get('env') === 'development' ? error.message : undefined
      });
    }
    
    req.flash('error', 'Error al eliminar el producto');
    res.redirect('/admin/products');
  }
};

// Admin: Delete product image
exports.deleteProductImage = async (req, res, next) => {
  try {
    const { productId, imageIndex } = req.params;
    const product = await products.getById(productId);
    
    if (!product) {
      return res.status(404).json({ 
        success: false, 
        message: 'Producto no encontrado' 
      });
    }
    
    // Validate image index
    const index = parseInt(imageIndex, 10);
    if (isNaN(index) || index < 0 || index >= product.images.length) {
      return res.status(400).json({ 
        success: false, 
        message: 'Índice de imagen no válido' 
      });
    }
    
    // Get the image path to delete the file
    const imagePath = product.images[index];
    const fullPath = path.join(__dirname, '../public', imagePath);
    
    // Remove the image from the array
    product.images.splice(index, 1);
    
    // Update the product
    await products.update(productId, { images: product.images });
    
    // Delete the file
    try {
      await fs.unlink(fullPath);
    } catch (err) {
      console.error('Error deleting image file:', err);
      // Continue even if file deletion fails
    }
    
    res.json({ 
      success: true, 
      message: 'Imagen eliminada correctamente' 
    });
    
  } catch (error) {
    console.error('Error deleting product image:', error);
    
    res.status(500).json({ 
      success: false, 
      message: 'Error al eliminar la imagen',
      error: req.app.get('env') === 'development' ? error.message : undefined
    });
  }
};

// Make products available to routes
module.exports.products = products;

// Show create product form (admin only)
exports.showCreateForm = (req, res) => {
  if (!req.session.user || req.session.user.role !== 'admin') {
    return res.redirect('/login?redirectTo=/admin/products/create');
  }
  
  res.render('products/create', { 
    title: 'Crear Producto',
    user: req.session.user
  });
};

// Create new product (admin only)
exports.createProduct = (req, res) => {
  try {
    if (!req.session.user || req.session.user.role !== 'admin') {
      return res.status(403).json({ 
        success: false,
        message: 'No autorizado'
      });
    }

    const { 
      name, 
      description, 
      price, 
      category, 
      sizes, 
      colors,
      stock,
      features
    } = req.body;

    // Process form data
    const productData = {
      name,
      description,
      price: parseFloat(price),
      category: category.toLowerCase(),
      sizes: Array.isArray(sizes) ? sizes : [sizes].filter(Boolean),
      colors: typeof colors === 'string' 
        ? JSON.parse(colors) 
        : colors.map(color => ({
            name: color.name || 'Sin nombre',
            code: color.code || '#000000'
          })),
      stock: parseInt(stock) || 0,
      inStock: parseInt(stock) > 0,
      features: Array.isArray(features) ? features : [features].filter(Boolean),
      rating: 0,
      reviews: 0,
      images: req.files ? req.files.map(file => `/uploads/${file.filename}`) : []
    };

    // Create product
    const newProduct = products.create(productData);
    
    req.flash('success', 'Producto creado exitosamente');
    res.redirect(`/products/${newProduct.id}`);
  } catch (error) {
    console.error('Error creating product:', error);
    req.flash('error', 'Error al crear el producto');
    res.redirect('back');
  }
};

// Show edit product form (admin only)
exports.showEditForm = (req, res) => {
  try {
    if (!req.session.user || req.session.user.role !== 'admin') {
      return res.redirect('/login?redirectTo=' + req.originalUrl);
    }
    
    const product = products.getById(req.params.id);
    
    if (!product) {
      return res.status(404).render('error', { 
        message: 'Producto no encontrado',
        error: { status: 404 }
      });
    }
    
    res.render('products/edit', { 
      title: `Editar: ${product.name}`,
      product,
      user: req.session.user
    });
  } catch (error) {
    console.error('Error showing edit form:', error);
    res.status(500).render('error', { 
      message: 'Error al cargar el formulario de edición',
      error: process.env.NODE_ENV === 'development' ? error : {}
    });
  }
};

// Update product (admin only)
exports.updateProduct = (req, res) => {
  try {
    if (!req.session.user || req.session.user.role !== 'admin') {
      return res.status(403).json({ 
        success: false,
        message: 'No autorizado'
      });
    }
    
    const { id } = req.params;
    const existingProduct = products.getById(id);
    
    if (!existingProduct) {
      return res.status(404).json({ 
        success: false,
        message: 'Producto no encontrado'
      });
    }
    
    const { 
      name, 
      description, 
      price, 
      category, 
      sizes, 
      colors,
      stock,
      features
    } = req.body;
    
    // Process form data
    const updateData = {
      name,
      description,
      price: parseFloat(price),
      category: category.toLowerCase(),
      sizes: Array.isArray(sizes) ? sizes : [sizes].filter(Boolean),
      colors: typeof colors === 'string' 
        ? JSON.parse(colors) 
        : colors.map(color => ({
            name: color.name || 'Sin nombre',
            code: color.code || '#000000'
          })),
      stock: parseInt(stock) || 0,
      inStock: parseInt(stock) > 0,
      features: Array.isArray(features) ? features : [features].filter(Boolean)
    };
    
    // Handle new images if uploaded
    if (req.files && req.files.length > 0) {
      updateData.images = [
        ...(existingProduct.images || []),
        ...req.files.map(file => `/uploads/${file.filename}`)
      ];
    }
    
    // Update product
    const updatedProduct = products.update(id, updateData);
    
    if (!updatedProduct) {
      return res.status(404).json({ 
        success: false,
        message: 'Error al actualizar el producto'
      });
    }
    
    req.flash('success', 'Producto actualizado exitosamente');
    res.redirect(`/products/${id}`);
  } catch (error) {
    console.error('Error updating product:', error);
    req.flash('error', 'Error al actualizar el producto');
    res.redirect('back');
  }
};

// Delete product (admin only)
exports.deleteProduct = (req, res) => {
  try {
    if (!req.session.user || req.session.user.role !== 'admin') {
      return res.status(403).json({ 
        success: false,
        message: 'No autorizado'
      });
    }
    
    const { id } = req.params;
    const success = products.delete(id);
    
    if (!success) {
      return res.status(404).json({ 
        success: false,
        message: 'Producto no encontrado'
      });
    }
    
    req.flash('success', 'Producto eliminado exitosamente');
    res.redirect('/products');
  } catch (error) {
    console.error('Error deleting product:', error);
    res.status(500).json({ 
      success: false,
      message: 'Error al eliminar el producto',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Admin product list (admin only)
exports.adminListProducts = (req, res) => {
  try {
    if (!req.session.user || req.session.user.role !== 'admin') {
      return res.redirect('/login?redirectTo=/admin/products');
    }
    
    const allProducts = products.getAll();
    
    res.render('admin/products', { 
      title: 'Administrar Productos',
      products: allProducts,
      user: req.session.user
    });
  } catch (error) {
    console.error('Error getting admin product list:', error);
    res.status(500).render('error', { 
      message: 'Error al cargar la lista de productos',
      error: process.env.NODE_ENV === 'development' ? error : {}
    });
  }
};
