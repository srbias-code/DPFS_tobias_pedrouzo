/**
 * Global Error Handler Middleware
 * 
 * This middleware handles errors consistently across the application.
 * It differentiates between different types of errors and formats appropriate responses.
 */

const { isCelebrateError } = require('celebrate');
const { ValidationError } = require('joi');

// Development error handler - includes stack trace
const sendErrorDev = (err, req, res) => {
  // API errors
  if (req.originalUrl.startsWith('/api')) {
    return res.status(err.statusCode).json({
      status: err.status,
      error: err,
      message: err.message,
      stack: err.stack
    });
  }
  
  // Rendered website - show error page
  console.error('ERROR 💥', err);
  
  return res.status(err.statusCode).render('error', {
    title: '¡Algo salió mal!',
    message: err.message,
    error: err,
    stack: err.stack
  });
};

// Production error handler - no stack trace
const sendErrorProd = (err, req, res) => {
  // API errors
  if (req.originalUrl.startsWith('/api')) {
    // Operational, trusted error: send message to client
    if (err.isOperational) {
      return res.status(err.statusCode).json({
        status: err.status,
        message: err.message
      });
    }
    
    // Programming or other unknown error: don't leak error details
    console.error('ERROR 💥', err);
    
    // Send generic message
    return res.status(500).json({
      status: 'error',
      message: 'Algo salió muy mal. Por favor, inténtalo de nuevo más tarde.'
    });
  }
  
  // Rendered website
  if (err.isOperational) {
    return res.status(err.statusCode).render('error', {
      title: '¡Algo salió mal!',
      message: err.message
    });
  }
  
  // Programming or other unknown error: don't leak error details
  console.error('ERROR 💥', err);
  
  // Send generic message
  return res.status(err.statusCode || 500).render('error', {
    title: '¡Algo salió mal!',
    message: 'Por favor, inténtalo de nuevo más tarde.'
  });
};

// Handle JWT errors
const handleJWTError = () => {
  const error = new Error('Token inválido. Por favor, inicia sesión nuevamente.');
  error.statusCode = 401;
  error.isOperational = true;
  return error;
};

// Handle JWT expired error
const handleJWTExpiredError = () => {
  const error = new Error('Tu sesión ha expirado. Por favor, inicia sesión nuevamente.');
  error.statusCode = 401;
  error.isOperational = true;
  return error;
};

// Handle validation errors from Joi
const handleValidationErrorDB = (err) => {
  const errors = Object.values(err.errors).map(el => el.message);
  const message = `Datos de entrada no válidos: ${errors.join('. ')}`;
  const error = new Error(message);
  error.statusCode = 400;
  error.isOperational = true;
  return error;
};

// Handle duplicate field errors
const handleDuplicateFieldsDB = (err) => {
  const value = err.errmsg.match(/(["'])(\\.|.)*?\1/)[0];
  const message = `Valor duplicado: ${value}. Por favor, utiliza otro valor.`;
  const error = new Error(message);
  error.statusCode = 400;
  error.isOperational = true;
  return error;
};

// Handle validation errors
const handleValidationError = (err) => {
  const errors = Object.values(err.errors).map(el => el.message);
  const message = `Datos de entrada no válidos: ${errors.join('. ')}`;
  const error = new Error(message);
  error.statusCode = 400;
  error.isOperational = true;
  return error;
};

// Handle file upload errors
const handleFileUploadError = (err) => {
  let message = 'Error al cargar el archivo.';
  
  if (err.code === 'LIMIT_FILE_SIZE') {
    message = 'El archivo es demasiado grande. Tamaño máximo: 5MB.';
  } else if (err.code === 'LIMIT_FILE_COUNT') {
    message = 'Demasiados archivos. Máximo 5 imágenes por producto.';
  } else if (err.code === 'LIMIT_UNEXPECTED_FILE') {
    message = 'Tipo de archivo no soportado. Solo se permiten imágenes (JPEG, JPG, PNG, WebP).';
  }
  
  const error = new Error(message);
  error.statusCode = 400;
  error.isOperational = true;
  return error;
};

// Main error handling middleware
export default (err, req, res, next) => {
  err.statusCode = err.statusCode || 500;
  err.status = err.status || 'error';
  
  let error = { ...err };
  error.message = err.message;
  
  // Handle specific error types
  if (error.name === 'JsonWebTokenError') error = handleJWTError();
  if (error.name === 'TokenExpiredError') error = handleJWTExpiredError();
  if (error.name === 'ValidationError') error = handleValidationErrorDB(error);
  if (error.code === 11000) error = handleDuplicateFieldsDB(error);
  if (isCelebrateError(error)) {
    // Handle celebrate validation errors
    const details = [];
    for (const [segment, joiError] of error.details.entries()) {
      details.push({
        segment,
        details: joiError.details.map(d => ({
          message: d.message,
          path: d.path.join('.')
        }))
      });
    }
    
    const messages = details.flatMap(d => 
      d.details.map(d => d.message)
    );
    
    error = new Error(messages.join('. '));
    error.statusCode = 400;
    error.isOperational = true;
  }
  
  // Handle file upload errors
  if (error.code && error.code.startsWith('LIMIT_')) {
    error = handleFileUploadError(error);
  }
  
  // Send appropriate error response based on environment
  if (process.env.NODE_ENV === 'development') {
    sendErrorDev(error, req, res);
  } else if (process.env.NODE_ENV === 'production') {
    sendErrorProd(error, req, res);
  }
};

// 404 Not Found Handler
export const notFoundHandler = (req, res, next) => {
  const error = new Error(`No se pudo encontrar ${req.originalUrl} en este servidor.`);
  error.statusCode = 404;
  error.isOperational = true;
  
  // Pass to the next middleware (error handler)
  next(error);
};

// Catch async errors in route handlers
export const catchAsync = (fn) => {
  return (req, res, next) => {
    fn(req, res, next).catch(next);
  };
};
