// Middleware to redirect authenticated users away from guest-only routes (like login/register)
const guestMiddleware = (req, res, next) => {
  if (req.session && req.session.user) {
    // If user is already logged in, redirect to their profile
    req.flash('info', 'Ya has iniciado sesión.');
    return res.redirect('/users/profile');
  }
  next();
};

module.exports = guestMiddleware;
