const express = require('express');
const router = express.Router();
const productsController = require('../../controllers/api/productsController');
const usersController = require('../../controllers/api/usersController');
const cartController = require('../../controllers/api/cartController');

// API version
const API_PREFIX = '/v1';

// API documentation
router.get('/', (req, res) => {
  res.json({
    name: 'Aurora API',
    version: '1.0.0',
    endpoints: [
      {
        method: 'GET',
        path: `${API_PREFIX}/products`,
        description: 'Get all products (with optional query params for filtering, sorting, and pagination)'
      },
      {
        method: 'GET',
        path: `${API_PREFIX}/products/:id`,
        description: 'Get a single product by ID'
      },
      {
        method: 'GET',
        path: `${API_PREFIX}/categories`,
        description: 'Get all product categories'
      },
      {
        method: 'GET',
        path: `${API_PREFIX}/cart`,
        description: 'Get the current user\'s cart (requires authentication)'
      },
      {
        method: 'POST',
        path: `${API_PREFIX}/cart/items`,
        description: 'Add an item to the cart (requires authentication)'
      },
      {
        method: 'PUT',
        path: `${API_PREFIX}/cart/items/:itemId`,
        description: 'Update cart item quantity (requires authentication)'
      },
      {
        method: 'DELETE',
        path: `${API_PREFIX}/cart/items/:itemId`,
        description: 'Remove an item from the cart (requires authentication)'
      }
    ]
  });
});

// Products API routes
router.get(`${API_PREFIX}/products`, productsController.getAllProducts);
router.get(`${API_PREFIX}/products/:id`, productsController.getProductById);
router.get(`${API_PREFIX}/categories`, productsController.getAllCategories);

// Cart API routes (require authentication)
const authenticate = (req, res, next) => {
  if (!req.session.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  next();
};

router.get(`${API_PREFIX}/cart`, authenticate, cartController.getCart);
router.post(`${API_PREFIX}/cart/items`, authenticate, cartController.addToCart);
router.put(`${API_PREFIX}/cart/items/:itemId`, authenticate, cartController.updateCartItem);
router.delete(`${API_PREFIX}/cart/items/:itemId`, authenticate, cartController.removeFromCart);

// User authentication API routes
router.post(`${API_PREFIX}/login`, usersController.login);
router.post(`${API_PREFIX}/register`, usersController.register);
router.get(`${API_PREFIX}/me`, authenticate, usersController.getCurrentUser);

// 404 handler for API routes
router.use((req, res) => {
  res.status(404).json({ 
    error: 'Not Found',
    message: 'The requested API endpoint does not exist.'
  });
});

// Error handler for API routes
router.use((err, req, res, next) => {
  console.error('API Error:', err);
  
  const status = err.status || 500;
  const response = {
    error: err.name || 'Internal Server Error',
    message: err.message || 'An unexpected error occurred'
  };

  // Include stack trace in development
  if (process.env.NODE_ENV === 'development') {
    response.stack = err.stack;
  }

  res.status(status).json(response);
});

module.exports = router;
