const path = require('path');
const bcrypt = require('bcryptjs');
const { validationResult } = require('express-validator');
const { User } = require('../../database/models');
const { Op } = require('sequelize');

// User controller methods
const usersController = {
  // Render register form
  register: (req, res) => {
    res.render('users/register', { 
      title: 'Registro de Usuario',
      user: req.session.user || null
    });
  },

  // Process registration
  processRegister: async (req, res) => {
    const errors = validationResult(req);
    
    if (!errors.isEmpty()) {
      return res.render('users/register', { 
        title: 'Registro de Usuario',
        errors: errors.mapped(),
        oldData: req.body,
        user: req.session.user || null
      });
    }
    
    try {
      // Check if user already exists
      const existingUser = await User.findOne({
        where: { email: req.body.email }
      });
      
      if (existingUser) {
        req.flash('error_msg', 'El correo electrónico ya está registrado');
        return res.redirect('/users/register');
      }
      
      // Create new user
      const newUser = await User.create({
        firstName: req.body.firstName,
        lastName: req.body.lastName,
        email: req.body.email,
        password: req.body.password, // Password will be hashed by the model hook
        image: req.file ? req.file.filename : null
      });
      
      req.flash('success_msg', '¡Registro exitoso! Por favor inicia sesión.');
      res.redirect('/users/login');
      
    } catch (error) {
      console.error('Error during registration:', error);
      req.flash('error_msg', 'Error al registrar el usuario');
      res.redirect('/users/register');
    }
  },

  // Render login form
  login: (req, res) => {
    res.render('users/login', { 
      title: 'Iniciar Sesión',
      user: req.session.user || null
    });
  },

  // Process login
  loginProcess: async (req, res) => {
    const errors = validationResult(req);
    
    if (!errors.isEmpty()) {
      return res.render('users/login', { 
        title: 'Iniciar Sesión',
        errors: errors.mapped(),
        oldData: req.body,
        user: req.session.user || null
      });
    }
    
    try {
      const user = await User.findOne({
        where: { email: req.body.email }
      });
      
      if (user) {
        const isPasswordValid = await user.validPassword(req.body.password);
        
        if (isPasswordValid) {
          // Remove sensitive data before storing in session
          const userData = user.get({ plain: true });
          delete userData.password;
          
          req.session.user = userData;
          
          // Set remember me cookie if checked
          if (req.body.remember) {
            res.cookie('remember_me', userData.id, { 
              maxAge: 1000 * 60 * 60 * 24 * 30, // 30 days
              httpOnly: true
            });
          }
          
          req.flash('success_msg', `¡Bienvenido/a de nuevo, ${userData.firstName}!`);
          return res.redirect('/');
        }
      }
      
      // If we get here, authentication failed
      req.flash('error_msg', 'Credenciales inválidas');
      res.redirect('/users/login');
      
    } catch (error) {
      console.error('Login error:', error);
      req.flash('error_msg', 'Error al iniciar sesión');
      res.redirect('/users/login');
    }
  },

  // User profile
  profile: async (req, res) => {
    if (!req.session.user) {
      req.flash('error_msg', 'Debes iniciar sesión para ver tu perfil');
      return res.redirect('/users/login');
    }
    
    try {
      const user = await User.findByPk(req.session.user.id, {
        attributes: { exclude: ['password'] }
      });
      
      if (!user) {
        req.flash('error_msg', 'Usuario no encontrado');
        return res.redirect('/');
      }
      
      res.render('users/profile', { 
        title: 'Mi Perfil',
        user: user.get({ plain: true })
      });
      
    } catch (error) {
      console.error('Error fetching user profile:', error);
      req.flash('error_msg', 'Error al cargar el perfil');
      res.redirect('/');
    }
  },

  // Update profile
  updateProfile: async (req, res) => {
    if (!req.session.user) {
      req.flash('error_msg', 'Debes iniciar sesión para actualizar tu perfil');
      return res.redirect('/users/login');
    }
    
    const errors = validationResult(req);
    
    if (!errors.isEmpty()) {
      return res.render('users/profile', { 
        title: 'Mi Perfil',
        errors: errors.mapped(),
        user: { ...req.session.user, ...req.body }
      });
    }
    
    try {
      const user = await User.findByPk(req.session.user.id);
      
      if (!user) {
        req.flash('error_msg', 'Usuario no encontrado');
        return res.redirect('/users/logout');
      }
      
      // Check if email is being changed and if it's already taken
      if (req.body.email !== user.email) {
        const emailExists = await User.findOne({
          where: {
            email: req.body.email,
            id: { [Op.ne]: user.id }
          }
        });
        
        if (emailExists) {
          req.flash('error_msg', 'El correo electrónico ya está en uso');
          return res.redirect('/users/profile');
        }
      }
      
      // Prepare update data
      const updateData = {
        firstName: req.body.firstName,
        lastName: req.body.lastName,
        email: req.body.email,
        phone: req.body.phone || null,
        addressStreet: req.body.address_street,
        addressCity: req.body.address_city,
        addressState: req.body.address_state,
        addressPostalCode: req.body.address_postal_code
      };
      
      // Handle password change if provided
      if (req.body.currentPassword && req.body.newPassword) {
        const isMatch = await user.validPassword(req.body.currentPassword);
        
        if (!isMatch) {
          req.flash('error_msg', 'La contraseña actual es incorrecta');
          return res.redirect('/users/profile');
        }
        
        updateData.password = req.body.newPassword; // Will be hashed by the model hook
      }
      
      // Handle profile image upload
      if (req.file) {
        updateData.image = req.file.filename;
      } else if (req.body.removeImage === 'true') {
        updateData.image = null;
      }
      
      // Update user
      await user.update(updateData);
      
      // Update session with fresh user data
      const updatedUser = await User.findByPk(user.id, {
        attributes: { exclude: ['password'] },
        raw: true
      });
      
      req.session.user = updatedUser;
      
      req.flash('success_msg', 'Perfil actualizado correctamente');
      res.redirect('/users/profile');
      
    } catch (error) {
      console.error('Error updating profile:', error);
      req.flash('error_msg', 'Error al actualizar el perfil');
      res.redirect('/users/profile');
    }
  },

  // Logout
  logout: (req, res) => {
    // Clear session
    req.session.destroy(err => {
      if (err) {
        console.error('Error destroying session:', err);
      }
      // Clear remember me cookie
      res.clearCookie('remember_me');
      res.redirect('/');
    });
  }
};

module.exports = usersController;
