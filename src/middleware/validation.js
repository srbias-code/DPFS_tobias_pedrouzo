const { body, validationResult } = require('express-validator');
const createError = require('http-errors');
const { User, Category, Product } = require('../../database/models');
const path = require('path');

/**
 * Validation middleware that checks for validation errors
 * and formats them consistently
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  
  if (errors.isEmpty()) {
    return next();
  }
  
  // Format validation errors
  const extractedErrors = [];
  errors.array().map(err => extractedErrors.push({ 
    field: err.param, 
    message: err.msg,
    value: err.value
  }));
  
  // Create a 400 error with the validation errors
  const error = createError(400, 'Validation failed', {
    errors: extractedErrors,
    isOperational: true,
    status: 'fail'
  });
  
  next(error);
};

// Helper function to check file extension
const checkFileType = (file, allowedExtensions) => {
  if (!file) return true; // Skip if no file
  const extname = path.extname(file.originalname).toLowerCase();
  return allowedExtensions.includes(extname);
};

// Validation schemas
const userValidationRules = {
  // User registration validation
  register: [
    body('firstName')
      .trim()
      .notEmpty().withMessage('El nombre es requerido')
      .isLength({ min: 2 }).withMessage('El nombre debe tener al menos 2 caracteres')
      .matches(/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/).withMessage('El nombre solo puede contener letras y espacios'),
      
    body('lastName')
      .trim()
      .notEmpty().withMessage('El apellido es requerido')
      .isLength({ min: 2 }).withMessage('El apellido debe tener al menos 2 caracteres')
      .matches(/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/).withMessage('El apellido solo puede contener letras y espacios'),
      
    body('email')
      .trim()
      .notEmpty().withMessage('El correo electrónico es requerido')
      .isEmail().withMessage('Ingrese un correo electrónico válido')
      .normalizeEmail()
      .custom(async (email) => {
        const user = await User.findOne({ where: { email } });
        if (user) {
          throw new Error('El correo electrónico ya está registrado');
        }
      }),
      
    body('password')
      .isLength({ min: 8 }).withMessage('La contraseña debe tener al menos 8 caracteres')
      .matches(/[a-z]/).withMessage('La contraseña debe contener al menos una letra minúscula')
      .matches(/[A-Z]/).withMessage('La contraseña debe contener al menos una letra mayúscula')
      .matches(/\d/).withMessage('La contraseña debe contener al menos un número')
      .matches(/[!@#$%^&*(),.?":{}|<>]/).withMessage('La contraseña debe contener al menos un carácter especial'),
      
    body('confirmPassword')
      .notEmpty().withMessage('La confirmación de contraseña es requerida')
      .custom((value, { req }) => {
        if (value !== req.body.password) {
          throw new Error('Las contraseñas no coinciden');
        }
        return true;
      }),
      
    body('image')
      .custom((value, { req }) => {
        if (!req.file) return true; // Skip if no file
        const allowedExtensions = ['.jpg', '.jpeg', '.png', '.gif'];
        return checkFileType(req.file, allowedExtensions);
      })
      .withMessage('Solo se permiten imágenes con formato JPG, JPEG, PNG o GIF'),
      
    validate
  ],
  
  // User login validation
  login: [
    body('email')
      .trim()
      .notEmpty().withMessage('El correo electrónico es requerido')
      .isEmail().withMessage('Ingrese un correo electrónico válido')
      .normalizeEmail()
      .custom(async (email, { req }) => {
        const user = await User.findOne({ where: { email } });
        if (!user) {
          throw new Error('Credenciales inválidas');
        }
        req.user = user; // Attach user to request for later use
      }),
      
    body('password')
      .notEmpty().withMessage('La contraseña es requerida'),
      
    validate
  ]
};

const productValidationRules = {
  // Product creation/update validation
  save: [
    body('name')
      .trim()
      .notEmpty().withMessage('El nombre del producto es requerido')
      .isLength({ min: 5 }).withMessage('El nombre debe tener al menos 5 caracteres'),
      
    body('description')
      .trim()
      .notEmpty().withMessage('La descripción es requerida')
      .isLength({ min: 20 }).withMessage('La descripción debe tener al menos 20 caracteres'),
      
    body('price')
      .notEmpty().withMessage('El precio es requerido')
      .isNumeric().withMessage('El precio debe ser un número')
      .isFloat({ min: 0 }).withMessage('El precio no puede ser negativo'),
      
    body('categoryId')
      .notEmpty().withMessage('La categoría es requerida')
      .isInt().withMessage('ID de categoría inválido')
      .custom(async (categoryId) => {
        const category = await Category.findByPk(categoryId);
        if (!category) {
          throw new Error('La categoría seleccionada no existe');
        }
      }),
      
    body('stock')
      .optional({ nullable: true })
      .isInt({ min: 0 }).withMessage('El stock no puede ser negativo'),
      
    body('discount')
      .optional({ nullable: true })
      .isInt({ min: 0, max: 100 }).withMessage('El descuento debe estar entre 0 y 100'),
      
    body('image')
      .custom((value, { req }) => {
        if (req.method === 'PUT' && !req.file) return true; // Skip if updating and no new image
        if (!req.file) throw new Error('La imagen es requerida');
        
        const allowedExtensions = ['.jpg', '.jpeg', '.png', '.gif'];
        if (!checkFileType(req.file, allowedExtensions)) {
          throw new Error('Solo se permiten imágenes con formato JPG, JPEG, PNG o GIF');
        }
        
        // Check file size (max 5MB)
        const maxSize = 5 * 1024 * 1024; // 5MB
        if (req.file.size > maxSize) {
          throw new Error('La imagen no puede pesar más de 5MB');
        }
        
        return true;
      }),
      
    validate
  ]
};

// Export validation rules and middleware
module.exports = {
  validate,
  userValidationRules,
  productValidationRules
};
