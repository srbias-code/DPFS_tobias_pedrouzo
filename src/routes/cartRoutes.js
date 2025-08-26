const express = require('express');
const router = express.Router();
const { check } = require('express-validator');
const cartController = require('../controllers/cartController');

// Middleware to check if user is authenticated
const isAuthenticated = (req, res, next) => {
  if (req.session.user) {
    return next();
  }
  req.flash('error_msg', 'Por favor inicia sesión para acceder al carrito');
  res.redirect('/users/login');
};

// View cart
router.get('/', isAuthenticated, cartController.viewCart);

// Add item to cart
router.post('/add', isAuthenticated, [
  check('productId', 'ID de producto inválido').isInt({ min: 1 }),
  check('quantity', 'Cantidad inválida').isInt({ min: 1, max: 10 })
], cartController.addToCart);

// Update cart item quantity
router.put('/update/:itemId', isAuthenticated, [
  check('quantity', 'Cantidad inválida').isInt({ min: 1, max: 10 })
], cartController.updateCartItem);

// Remove item from cart
router.delete('/remove/:itemId', isAuthenticated, cartController.removeFromCart);

// Clear cart
router.delete('/clear', isAuthenticated, cartController.clearCart);

// Checkout process
router.get('/checkout', isAuthenticated, cartController.checkout);

// Process payment and create order
router.post('/process-payment', isAuthenticated, [
  check('paymentMethod', 'Método de pago inválido').isIn(['credit_card', 'debit_card', 'paypal']),
  check('shippingAddress', 'La dirección de envío es requerida').notEmpty(),
  check('billingAddress', 'La dirección de facturación es requerida').notEmpty()
], cartController.processPayment);

// Order confirmation
router.get('/confirmation/:orderId', isAuthenticated, cartController.orderConfirmation);

module.exports = router;
