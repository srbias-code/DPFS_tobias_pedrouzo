const { validationResult, body } = require('express-validator');
const { products } = require('../../utils/dataHandler');

// Common validation rules for both create and update
export const productValidationRules = [
  // Name validation
  body('name')
    .trim()
    .notEmpty().withMessage('El nombre del producto es requerido')
    .isLength({ min: 3, max: 100 }).withMessage('El nombre debe tener entre 3 y 100 caracteres'),
  
  // Description validation
  body('description')
    .trim()
    .notEmpty().withMessage('La descripción es requerida')
    .isLength({ min: 10, max: 2000 }).withMessage('La descripción debe tener entre 10 y 2000 caracteres'),
  
  // Price validation
  body('price')
    .notEmpty().withMessage('El precio es requerido')
    .isFloat({ min: 0.01, max: 1000000 }).withMessage('El precio debe ser un número mayor a 0 y menor a 1,000,000'),
  
  // Discount price validation (optional)
  body('discountPrice')
    .optional({ checkFalsy: true })
    .isFloat({ min: 0.01, max: 1000000 }).withMessage('El precio de descuento debe ser un número mayor a 0 y menor a 1,000,000')
    .custom((value, { req }) => {
      if (parseFloat(value) >= parseFloat(req.body.price)) {
        throw new Error('El precio de descuento debe ser menor al precio regular');
      }
      return true;
    }),
  
  // Category validation
  body('category')
    .notEmpty().withMessage('La categoría es requerida')
    .isIn(['mujer', 'hombre', 'unisex', 'accesorios', 'ofertas']).withMessage('Categoría no válida'),
  
  // Sizes validation
  body('sizes')
    .optional({ checkFalsy: true })
    .isArray({ min: 1 }).withMessage('Debe seleccionar al menos una talla')
    .custom((value) => {
      const validSizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Única'];
      const invalidSizes = value.filter(size => !validSizes.includes(size));
      if (invalidSizes.length > 0) {
        throw new Error(`Tallas no válidas: ${invalidSizes.join(', ')}`);
      }
      return true;
    }),
  
  // Colors validation
  body('colors')
    .notEmpty().withMessage('Debe especificar al menos un color')
    .isJSON().withMessage('Formato de colores inválido')
    .customSanitizer(value => {
      try {
        return JSON.parse(value);
      } catch (e) {
        return [];
      }
    })
    .isArray({ min: 1 }).withMessage('Debe especificar al menos un color')
    .custom(colors => {
      if (!Array.isArray(colors)) return false;
      return colors.every(color => {
        return color && 
               typeof color.name === 'string' && 
               color.name.trim() !== '' &&
               /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(color.code);
      });
    }).withMessage('Cada color debe tener un nombre y un código hexadecimal válido (ej: #FF0000)'),
  
  // Stock validation
  body('stock')
    .notEmpty().withMessage('El stock es requerido')
    .isInt({ min: 0, max: 100000 }).withMessage('El stock debe ser un número entero entre 0 y 100,000'),
  
  // Features validation (optional)
  body('features')
    .optional({ checkFalsy: true })
    .isArray().withMessage('Las características deben ser un arreglo')
    .custom(features => {
      if (!Array.isArray(features)) return false;
      return features.every(feature => 
        typeof feature === 'string' && feature.trim().length > 0
      );
    }).withMessage('Cada característica debe ser un texto no vacío'),
  
  // Image validation (handled by multer, but we can add additional checks)
  body('images')
    .optional()
    .isArray()
    .custom((value, { req }) => {
      if (req.files && req.files.length > 5) {
        throw new Error('No se pueden subir más de 5 imágenes');
      }
      return true;
    })
];

// Additional validation for update (e.g., check if product exists)
export const updateProductValidationRules = [
  // Check if product exists
  body().custom(async (_, { req }) => {
    const productId = req.params.id;
    const product = await products.getById(productId);
    if (!product) {
      throw new Error('Producto no encontrado');
    }
    return true;
  })
];

// Validation middleware
export const validate = (req, res, next) => {
  const errors = validationResult(req);
  
  if (errors.isEmpty()) {
    return next();
  }
  
  // Format errors for the client
  const extractedErrors = [];
  errors.array().map(err => {
    // Handle array fields with indices (e.g., colors[0].name)
    const param = err.param.replace(/\[\d+\]\./g, '.').replace(/\.\d+\./g, '.');
    
    // Only add each param once
    if (!extractedErrors.some(e => e.param === param)) {
      extractedErrors.push({ 
        param, 
        msg: err.msg,
        value: err.value 
      });
    }
  });
  
  return res.status(422).json({
    success: false,
    message: 'Error de validación',
    errors: extractedErrors
  });
};

// Middleware to check if user is admin
export const isAdmin = (req, res, next) => {
  if (req.session.user && req.session.user.role === 'admin') {
    return next();
  }
  
  if (req.xhr || req.headers.accept?.includes('application/json')) {
    return res.status(403).json({
      success: false,
      message: 'No autorizado. Se requieren privilegios de administrador.'
    });
  }
  
  req.flash('error', 'Acceso denegado. Se requieren privilegios de administrador.');
  res.redirect('/login');
};

// Middleware to handle file upload errors
export const handleFileUploadErrors = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    // A Multer error occurred when uploading
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({
        success: false,
        message: 'El archivo es demasiado grande. Tamaño máximo: 5MB por imagen.'
      });
    }
    
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(413).json({
        success: false,
        message: 'Demasiados archivos. Máximo 5 imágenes por producto.'
      });
    }
    
    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({
        success: false,
        message: 'Tipo de archivo no soportado. Solo se permiten imágenes (JPEG, JPG, PNG, WebP).'
      });
    }
  } else if (err) {
    // An unknown error occurred
    console.error('File upload error:', err);
    return res.status(500).json({
      success: false,
      message: 'Error al procesar la imagen. Por favor, inténtalo de nuevo.'
    });
  }
  
  next();
};
