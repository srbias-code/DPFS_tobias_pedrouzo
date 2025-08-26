// Middleware to check if user is authenticated
const isAuthenticated = (req, res, next) => {
  if (req.session && req.session.user) {
    return next();
  }
  
  // Store the original URL to redirect after login
  req.session.returnTo = req.originalUrl;
  
  req.flash('error', 'Debes iniciar sesión para acceder a esta página.');
  res.redirect('/users/login');
};

// Middleware to check if user is an admin
const isAdmin = (req, res, next) => {
  if (req.session && req.session.user && req.session.user.category === 'admin') {
    return next();
  }
  
  req.flash('error', 'Acceso denegado. No tienes permisos de administrador.');
  res.redirect('/');
};

// Middleware to check if user is a guest (not authenticated)
const isGuest = (req, res, next) => {
  if (!req.session || !req.session.user) {
    return next();
  }
  
  res.redirect('/users/profile');
};

// Middleware to check if user is the owner of the resource or admin
const isOwnerOrAdmin = (req, res, next) => {
  const { id } = req.params;
  
  if (req.session && req.session.user && 
      (req.session.user.id === id || req.session.user.category === 'admin')) {
    return next();
  }
  
  req.flash('error', 'No tienes permiso para realizar esta acción.');
  res.redirect('back');
};

// Middleware to check remember me cookie and auto-login
const checkRememberMe = async (req, res, next) => {
  if (req.session && req.session.user) {
    return next();
  }
  
  const rememberMeCookie = req.cookies.rememberMe;
  
  if (rememberMeCookie) {
    try {
      const users = await require('../controllers/usersController').readUsers();
      const user = users.find(u => u.email === rememberMeCookie);
      
      if (user) {
        req.session.user = {
          id: user.id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          image: user.image,
          category: user.category
        };
        
        // Refresh the cookie
        res.cookie('rememberMe', user.email, { maxAge: 30 * 24 * 60 * 60 * 1000 });
      } else {
        // Invalid cookie, clear it
        res.clearCookie('rememberMe');
      }
    } catch (error) {
      console.error('Error checking remember me cookie:', error);
      res.clearCookie('rememberMe');
    }
  }
  
  next();
};

// Middleware to make user data available to all views
const userInLocals = (req, res, next) => {
  if (req.session && req.session.user) {
    res.locals.user = req.session.user;
  } else {
    res.locals.user = null;
  }
  next();
};

module.exports = {
  isAuthenticated,
  isAdmin,
  isGuest,
  isOwnerOrAdmin,
  checkRememberMe,
  userInLocals
};
