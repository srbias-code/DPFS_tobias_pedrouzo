const express = require('express');
const router = express.Router();
const { check, body } = require('express-validator');
const multer = require('multer');
const path = require('path');
const { userValidationRules } = require('../middleware/validation');
const usersController = require('../controllers/usersController');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../../public/images/users');
    // Create directory if it doesn't exist
    require('fs').mkdirSync(uploadDir, { recursive: true });
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'user-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  fileFilter: (req, file, cb) => {
    const filetypes = /jpeg|jpg|png|gif/;
    const mimetype = filetypes.test(file.mimetype);
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    
    if (mimetype && extname) {
      return cb(null, true);
    }
    cb(new Error('Solo se permiten imágenes (jpeg, jpg, png, gif)'));
  },
  limits: { fileSize: 2 * 1024 * 1024 } // 2MB limit
});

// Middleware to check if user is authenticated
const isAuthenticated = (req, res, next) => {
  if (req.session.user) {
    return next();
  }
  req.flash('error_msg', 'Por favor inicia sesión para acceder a esta página');
  res.redirect('/users/login');
};

// Middleware to check if user is not authenticated
const isNotAuthenticated = (req, res, next) => {
  if (!req.session.user) {
    return next();
  }
  res.redirect('/');
};

// Login routes
router.get('/login', isNotAuthenticated, (req, res) => {
  res.render('users/login', { 
    title: 'Iniciar Sesión - Aurora',
    activePage: 'login'
  });
});

// Use validation middleware for login
router.post('/login', userValidationRules.login, usersController.loginProcess);

// Registration routes
router.get('/register', isNotAuthenticated, usersController.register);

// Use validation middleware for registration
router.post('/register', [
  upload.single('image'),
  ...userValidationRules.register
], usersController.processRegister);

// Profile routes
router.get('/profile', isAuthenticated, usersController.profile);

router.put('/profile', [
  isAuthenticated,
  upload.single('image'),
  check('firstName', 'El nombre es requerido').notEmpty(),
  check('lastName', 'El apellido es requerido').notEmpty(),
  check('email', 'Por favor ingresa un correo electrónico válido').isEmail(),
  body('currentPassword').custom((value, { req }) => {
    // Only validate password if new password is provided
    if (req.body.newPassword && !value) {
      throw new Error('La contraseña actual es requerida para cambiar la contraseña');
    }
    return true;
  }),
  body('newPassword').custom((value, { req }) => {
    // Only validate if current password is provided
    if (req.body.currentPassword && !value) {
      throw new Error('La nueva contraseña es requerida');
    }
    if (value && value.length < 6) {
      throw new Error('La nueva contraseña debe tener al menos 6 caracteres');
    }
    return true;
  })
], usersController.updateProfile);

// Logout
router.get('/logout', usersController.logout);

module.exports = router;
