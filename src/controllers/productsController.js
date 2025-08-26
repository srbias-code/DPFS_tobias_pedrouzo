const { validationResult } = require('express-validator');
const path = require('path');
const fs = require('fs').promises;
const { v4: uuidv4 } = require('uuid');
const { Product, Category, User } = require('../../database/models');
const { Op } = require('sequelize');

// Helper function to handle file uploads
const handleFileUploads = (files, uploadDir) => {
  if (!files || files.length === 0) return [];
  
  return files.map(file => {
    const ext = path.extname(file.originalname).toLowerCase();
    const filename = `${uuidv4()}${ext}`;
    const filepath = path.join(uploadDir, filename);
    
    // Move the file to the uploads directory
    return new Promise((resolve, reject) => {
      fs.rename(file.path, filepath)
        .then(() => resolve(path.join('uploads', 'products', filename)))
        .catch(err => {
          console.error('Error moving file:', err);
          // Try to delete the temp file if moving failed
          fs.unlink(file.path).catch(() => {});
          reject(err);
        });
    });
  });
};

// Helper function to clean up files on error
const cleanupFiles = async (filePaths) => {
  if (!filePaths || filePaths.length === 0) return;
  
  await Promise.allSettled(
    filePaths.map(filePath => {
      const fullPath = path.join(__dirname, '../../public', filePath);
      return fs.unlink(fullPath).catch(err => {
        console.error('Error deleting file:', err);
      });
    })
  );
};

const productsController = {
  // List all products (public)
  list: async (req, res) => {
    try {
      const products = await Product.findAll({
        where: { isActive: true },
        include: [
          { model: Category, as: 'category' },
          { model: User, as: 'user', attributes: ['id', 'firstName', 'lastName'] }
        ],
        order: [['createdAt', 'DESC']]
      });

      res.render('products/list', { 
        title: 'Catálogo de Productos',
        products,
        user: req.session.user || null
      });
    } catch (error) {
      console.error('Error fetching products:', error);
      req.flash('error_msg', 'Error al cargar los productos');
      res.redirect('/');
    }
  },
  // Search products
  search: async (req, res) => {
    try {
      const { q } = req.query;
      
      if (!q || q.trim() === '') {
        return res.redirect('/products');
      }
      
      const products = await Product.findAll({
        where: {
          [Op.or]: [
            { name: { [Op.like]: `%${q}%` } },
            { description: { [Op.like]: `%${q}%` } }
          ],
          isActive: true
        },
        include: [
          { model: Category, as: 'category' },
          { model: User, as: 'user', attributes: ['id', 'firstName', 'lastName'] }
        ],
        order: [['name', 'ASC']]
      });
      
      res.render('products/list', {
        title: `Resultados para: ${q}`,
        products,
        searchQuery: q,
        user: req.session.user || null
      });
    } catch (error) {
      console.error('Error searching products:', error);
      req.flash('error_msg', 'Error al buscar productos');
      res.redirect('/products');
    }
  },
  
  // Get all products with optional filtering and sorting
  getAllProducts: async (req, res) => {
    try {
      const { category, search, sort, page = 1, limit = 12 } = req.query;
      const offset = (page - 1) * limit;
      
      const where = {};
      
      // Filter by category
      if (category && category !== 'all') {
        where.categoryId = category;
      }
      
      // Search by name or description
      if (search) {
        where[Op.or] = [
          { name: { [Op.like]: `%${search}%` } },
          { description: { [Op.like]: `%${search}%` } }
        ];
      }
      
      // Sorting
      let order = [['createdAt', 'DESC']];
      if (sort === 'price-asc') order = [['price', 'ASC']];
      if (sort === 'price-desc') order = [['price', 'DESC']];
      if (sort === 'name-asc') order = [['name', 'ASC']];
      if (sort === 'name-desc') order = [['name', 'DESC']];
      if (sort === 'newest') order = [['createdAt', 'DESC']];
      
      const { count, rows: products } = await Product.findAndCountAll({
        where,
        include: [
          { model: Category, as: 'category', attributes: ['id', 'name'] },
          { model: User, as: 'seller', attributes: ['id', 'firstName', 'lastName'] }
        ],
        order,
        limit: parseInt(limit),
        offset: parseInt(offset),
        distinct: true
      });
      
      const totalPages = Math.ceil(count / limit);
      
      res.render('products/list', {
        title: 'Productos',
        products,
        currentPage: parseInt(page),
        totalPages,
        totalProducts: count,
        search,
        sort,
        category: category || 'all'
      });
      
    } catch (error) {
      console.error('Error fetching products:', error);
      res.status(500).render('error', {
        title: 'Error',
        message: 'Error al cargar los productos'
      });
    }
  },
  
  // Get product details
  getProductDetail: async (req, res, next) => {
    try {
      const { id } = req.params;
      
      const product = await Product.findByPk(id, {
        include: [
          { model: Category, as: 'category', attributes: ['id', 'name'] },
          { 
            model: User, 
            as: 'seller', 
            attributes: ['id', 'firstName', 'lastName', 'email']
          }
        ]
      });
      
      if (!product) {
        return res.status(404).render('error', {
          title: 'Producto no encontrado',
          message: 'El producto que estás buscando no existe o ha sido eliminado.'
        });
      }
      
      // Get related products (same category, excluding current product)
      const relatedProducts = await Product.findAll({
        where: {
          categoryId: product.categoryId,
          id: { [Op.ne]: product.id }
        },
        limit: 4,
        include: [
          { model: Category, as: 'category', attributes: ['id', 'name'] }
        ]
      });
      
      res.render('products/detail', {
        title: product.name,
        product: product.get({ plain: true }),
        relatedProducts
      });
      
    } catch (error) {
      console.error('Error fetching product details:', error);
      next(error);
    }
  },
  
  // Admin: List all products
  adminListProducts: async (req, res) => {
    try {
      const products = await Product.findAll({
        include: [
          { model: Category, as: 'category', attributes: ['id', 'name'] },
          { model: User, as: 'seller', attributes: ['id', 'firstName', 'lastName'] }
        ],
        order: [['createdAt', 'DESC']]
      });
      
      res.render('admin/products/list', {
        title: 'Administrar Productos',
        products
      });
      
    } catch (error) {
      console.error('Error fetching products for admin:', error);
      req.flash('error_msg', 'Error al cargar los productos');
      res.redirect('/admin');
    }
  },
  
  // Admin: Show create product form
  showCreateForm: async (req, res) => {
    try {
      const categories = await Category.findAll();
      
      res.render('admin/products/create', {
        title: 'Crear Producto',
        categories
      });
      
    } catch (error) {
      console.error('Error loading create form:', error);
      req.flash('error_msg', 'Error al cargar el formulario');
      res.redirect('/admin/products');
    }
  },
  
  // Admin: Create new product
  createProduct: async (req, res) => {
    const errors = validationResult(req);
    const uploadDir = path.join(__dirname, '../../public/uploads/products');
    
    // Create uploads directory if it doesn't exist
    if (!fsSync.existsSync(uploadDir)) {
      fsSync.mkdirSync(uploadDir, { recursive: true });
    }
    
    try {
      if (!errors.isEmpty()) {
        const categories = await Category.findAll();
        return res.status(400).render('admin/products/create', {
          title: 'Crear Producto',
          categories,
          errors: errors.mapped(),
          oldData: req.body
        });
      }
      
      // Handle file uploads
      let imagePaths = [];
      if (req.files && req.files.images) {
        const files = Array.isArray(req.files.images) ? req.files.images : [req.files.images];
        imagePaths = await Promise.all(handleFileUploads(files, uploadDir));
      }
      
      // Create product
      const productData = {
        name: req.body.name,
        description: req.body.description,
        price: parseFloat(req.body.price),
        discount: req.body.discount ? parseFloat(req.body.discount) : 0,
        stock: parseInt(req.body.stock, 10) || 0,
        categoryId: req.body.category,
        userId: req.session.user.id,
        images: imagePaths.length > 0 ? imagePaths : null,
        isActive: req.body.isActive === 'on'
      };
      
      const newProduct = await Product.create(productData);
      
      req.flash('success_msg', 'Producto creado exitosamente');
      res.redirect(`/admin/products/edit/${newProduct.id}`);
      
    } catch (error) {
      console.error('Error creating product:', error);
      
      // Clean up uploaded files if there was an error
      if (req.files && req.files.images) {
        const files = Array.isArray(req.files.images) ? req.files.images : [req.files.images];
        await cleanupFiles(files.map(file => file.path));
      }
      
      req.flash('error_msg', 'Error al crear el producto');
      res.redirect('/admin/products/create');
    }
  },
  
  // Admin: Show edit product form
  showEditForm: async (req, res) => {
    try {
      const { id } = req.params;
      
      const [product, categories] = await Promise.all([
        Product.findByPk(id),
        Category.findAll()
      ]);
      
      if (!product) {
        req.flash('error_msg', 'Producto no encontrado');
        return res.redirect('/admin/products');
      }
      
      res.render('admin/products/edit', {
        title: 'Editar Producto',
        product: product.get({ plain: true }),
        categories
      });
      
    } catch (error) {
      console.error('Error loading edit form:', error);
      req.flash('error_msg', 'Error al cargar el formulario de edición');
      res.redirect('/admin/products');
    }
  },
  
  // Admin: Update product
  updateProduct: async (req, res) => {
    const { id } = req.params;
    const errors = validationResult(req);
    const uploadDir = path.join(__dirname, '../../public/uploads/products');
    
    try {
      const product = await Product.findByPk(id);
      
      if (!product) {
        req.flash('error_msg', 'Producto no encontrado');
        return res.redirect('/admin/products');
      }
      
      if (!errors.isEmpty()) {
        const categories = await Category.findAll();
        return res.status(400).render('admin/products/edit', {
          title: 'Editar Producto',
          product: product.get({ plain: true }),
          categories,
          errors: errors.mapped(),
          oldData: req.body
        });
      }
      
      // Handle file uploads
      let imagePaths = product.images ? [...product.images] : [];
      if (req.files && req.files.images) {
        const files = Array.isArray(req.files.images) ? req.files.images : [req.files.images];
        const newImages = await Promise.all(handleFileUploads(files, uploadDir));
        imagePaths = [...imagePaths, ...newImages];
      }
      
      // Handle image deletions
      if (req.body.deletedImages) {
        const deletedImages = Array.isArray(req.body.deletedImages) 
          ? req.body.deletedImages 
          : [req.body.deletedImages];
        
        // Remove deleted images from the array
        imagePaths = imagePaths.filter(img => !deletedImages.includes(img));
        
        // Delete the actual files
        await cleanupFiles(deletedImages);
      }
      
      // Update product
      const updateData = {
        name: req.body.name,
        description: req.body.description,
        price: parseFloat(req.body.price),
        discount: req.body.discount ? parseFloat(req.body.discount) : 0,
        stock: parseInt(req.body.stock, 10) || 0,
        categoryId: req.body.category,
        images: imagePaths.length > 0 ? imagePaths : null,
        isActive: req.body.isActive === 'on'
      };
      
      await product.update(updateData);
      
      req.flash('success_msg', 'Producto actualizado exitosamente');
      res.redirect(`/admin/products/edit/${id}`);
      
    } catch (error) {
      console.error('Error updating product:', error);
      
      // Clean up uploaded files if there was an error
      if (req.files && req.files.images) {
        const files = Array.isArray(req.files.images) ? req.files.images : [req.files.images];
        await cleanupFiles(files.map(file => file.path));
      }
      
      req.flash('error_msg', 'Error al actualizar el producto');
      res.redirect(`/admin/products/edit/${id}`);
    }
  },
  
  // Admin: Delete product
  deleteProduct: async (req, res) => {
    const { id } = req.params;
    
    try {
      const product = await Product.findByPk(id);
      
      if (!product) {
        req.flash('error_msg', 'Producto no encontrado');
        return res.redirect('/admin/products');
      }
      
      // Delete associated images
      if (product.images && product.images.length > 0) {
        await cleanupFiles(product.images);
      }
      
      // Delete the product
      await product.destroy();
      
      req.flash('success_msg', 'Producto eliminado exitosamente');
      res.redirect('/admin/products');
      
    } catch (error) {
      console.error('Error deleting product:', error);
      req.flash('error_msg', 'Error al eliminar el producto');
      res.redirect('/admin/products');
    }
  },
  
  // Admin: Delete product image
  deleteProductImage: async (req, res) => {
    const { id, imageUrl } = req.params;
    
    try {
      const product = await Product.findByPk(id);
      
      if (!product) {
        return res.status(404).json({ success: false, message: 'Producto no encontrado' });
      }
      
      if (!product.images || !product.images.includes(imageUrl)) {
        return res.status(404).json({ success: false, message: 'Imagen no encontrada' });
      }
      
      // Remove the image from the array
      const updatedImages = product.images.filter(img => img !== imageUrl);
      
      await product.update({ 
        images: updatedImages.length > 0 ? updatedImages : null 
      });
      
      // Delete the actual file
      await cleanupFiles([imageUrl]);
      
      res.json({ success: true });
      
    } catch (error) {
      console.error('Error deleting product image:', error);
      res.status(500).json({ success: false, message: 'Error al eliminar la imagen' });
    }
  }
};

module.exports = productsController;
