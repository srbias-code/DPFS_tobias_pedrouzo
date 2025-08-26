const express = require('express');
const router = express.Router();
const path = require('path');

// Import route modules
const userRoutes = require('./userRoutes');
const productRoutes = require('./productRoutes');
const cartRoutes = require('./cartRoutes');
const apiRoutes = require('./api'); // For future API routes

// Middleware to make user data available to all views
router.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  next();
});

// Home page
router.get('/', (req, res) => {
  res.render('index', { 
    title: 'Inicio - Aurora',
    activePage: 'home'
  });
});

// About page
router.get('/about', (req, res) => {
  res.render('about', { 
    title: 'Sobre Nosotros - Aurora',
    activePage: 'about'
  });
});

// Contact page
router.get('/contact', (req, res) => {
  res.render('contact', { 
    title: 'Contacto - Aurora',
    activePage: 'contact'
  });
});

// Mount route modules
router.use('/users', userRoutes);
router.use('/products', productRoutes);
router.use('/cart', cartRoutes);
router.use('/api', apiRoutes);

// 404 handler
router.use((req, res) => {
  res.status(404).render('error', {
    title: 'Página no encontrada - Aurora',
    message: 'Lo sentimos, la página que buscas no existe.',
    status: 404
  });
});

// Error handler
router.use((err, req, res, next) => {
  console.error('Error:', err.stack);
  const status = err.status || 500;
  
  // Set locals, only providing error in development
  res.locals.message = err.message;
  res.locals.error = req.app.get('env') === 'development' ? err : {};

  // Render the error page
  res.status(status).render('error', {
    title: 'Error - Aurora',
    message: err.message || 'Algo salió mal en el servidor',
    status: status
  });
});

module.exports = router;
