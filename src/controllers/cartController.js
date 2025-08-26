const { validationResult } = require('express-validator');
const { Cart, CartItem, Product, User } = require('../../database/models');
const { Op } = require('sequelize');

const cartController = {
  // Get user's cart
  getCart: async (req, res) => {
    try {
      if (!req.session.user) {
        req.flash('error_msg', 'Debes iniciar sesión para ver tu carrito');
        return res.redirect('/users/login');
      }

      const cart = await Cart.findOne({
        where: { 
          userId: req.session.user.id,
          status: 'active'
        },
        include: [
          {
            model: CartItem,
            as: 'items',
            include: [
              {
                model: Product,
                as: 'product',
                attributes: ['id', 'name', 'price', 'discount', 'image']
              }
            ]
          }
        ]
      });

      // If no active cart exists, create one
      if (!cart) {
        const newCart = await Cart.create({
          userId: req.session.user.id,
          status: 'active',
          total: 0
        });
        
        return res.render('cart/view', {
          title: 'Mi Carrito',
          cart: {
            ...newCart.get({ plain: true }),
            items: []
          }
        });
      }

      // Calculate total if not already calculated
      if (cart.items && cart.items.length > 0) {
        const total = cart.items.reduce((sum, item) => {
          const itemPrice = item.product.discount > 0 
            ? item.product.price * (1 - item.product.discount / 100) 
            : item.product.price;
          return sum + (itemPrice * item.quantity);
        }, 0);

        // Update cart total if different
        if (total !== cart.total) {
          await cart.update({ total });
        }
      }

      res.render('cart/view', {
        title: 'Mi Carrito',
        cart: cart.get({ plain: true })
      });

    } catch (error) {
      console.error('Error fetching cart:', error);
      req.flash('error_msg', 'Error al cargar el carrito');
      res.redirect('/');
    }
  },

  // Add item to cart
  addToCart: async (req, res) => {
    const { productId, quantity = 1 } = req.body;
    
    try {
      if (!req.session.user) {
        return res.status(401).json({ 
          success: false, 
          message: 'Debes iniciar sesión para agregar productos al carrito' 
        });
      }

      // Find or create cart
      const [cart] = await Cart.findOrCreate({
        where: { 
          userId: req.session.user.id,
          status: 'active'
        },
        defaults: {
          total: 0
        }
      });

      // Find the product
      const product = await Product.findByPk(productId);
      
      if (!product) {
        return res.status(404).json({ 
          success: false, 
          message: 'Producto no encontrado' 
        });
      }

      // Check if product is already in cart
      const [cartItem, created] = await CartItem.findOrCreate({
        where: { 
          cartId: cart.id,
          productId: product.id
        },
        defaults: {
          quantity: parseInt(quantity, 10),
          price: product.price,
          discount: product.discount || 0
        }
      });

      // If item already in cart, update quantity
      if (!created) {
        await cartItem.update({
          quantity: cartItem.quantity + parseInt(quantity, 10)
        });
      }

      // Update cart total
      await cartController.updateCartTotal(cart.id);

      res.json({ 
        success: true, 
        message: 'Producto agregado al carrito',
        cartItem: {
          ...cartItem.get({ plain: true }),
          product: product.get({ plain: true })
        }
      });

    } catch (error) {
      console.error('Error adding to cart:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Error al agregar el producto al carrito' 
      });
    }
  },

  // Update cart item quantity
  updateCartItem: async (req, res) => {
    const { itemId } = req.params;
    const { quantity } = req.body;

    try {
      if (!req.session.user) {
        return res.status(401).json({ 
          success: false, 
          message: 'No autorizado' 
        });
      }

      const cart = await Cart.findOne({
        where: { 
          userId: req.session.user.id,
          status: 'active'
        }
      });

      if (!cart) {
        return res.status(404).json({ 
          success: false, 
          message: 'Carrito no encontrado' 
        });
      }

      const cartItem = await CartItem.findOne({
        where: {
          id: itemId,
          cartId: cart.id
        },
        include: [{
          model: Product,
          as: 'product',
          attributes: ['id', 'name', 'price', 'discount', 'stock']
        }]
      });

      if (!cartItem) {
        return res.status(404).json({ 
          success: false, 
          message: 'Ítem no encontrado en el carrito' 
        });
      }

      // Check stock
      if (parseInt(quantity, 10) > cartItem.product.stock) {
        return res.status(400).json({ 
          success: false, 
          message: 'No hay suficiente stock disponible',
          maxQuantity: cartItem.product.stock
        });
      }

      // Update quantity
      await cartItem.update({ quantity: parseInt(quantity, 10) });
      
      // Update cart total
      await cartController.updateCartTotal(cart.id);

      // Get updated cart with items
      const updatedCart = await Cart.findByPk(cart.id, {
        include: [
          {
            model: CartItem,
            as: 'items',
            include: [
              {
                model: Product,
                as: 'product',
                attributes: ['id', 'name', 'price', 'discount']
              }
            ]
          }
        ]
      });

      res.json({ 
        success: true, 
        message: 'Cantidad actualizada',
        cart: updatedCart.get({ plain: true })
      });

    } catch (error) {
      console.error('Error updating cart item:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Error al actualizar el carrito' 
      });
    }
  },

  // Remove item from cart
  removeFromCart: async (req, res) => {
    const { itemId } = req.params;

    try {
      if (!req.session.user) {
        return res.status(401).json({ 
          success: false, 
          message: 'No autorizado' 
        });
      }

      const cart = await Cart.findOne({
        where: { 
          userId: req.session.user.id,
          status: 'active'
        }
      });

      if (!cart) {
        return res.status(404).json({ 
          success: false, 
          message: 'Carrito no encontrado' 
        });
      }

      // Delete the cart item
      await CartItem.destroy({
        where: {
          id: itemId,
          cartId: cart.id
        }
      });

      // Update cart total
      await cartController.updateCartTotal(cart.id);

      // Get updated cart with items
      const updatedCart = await Cart.findByPk(cart.id, {
        include: [
          {
            model: CartItem,
            as: 'items',
            include: [
              {
                model: Product,
                as: 'product',
                attributes: ['id', 'name', 'price', 'discount']
              }
            ]
          }
        ]
      });

      res.json({ 
        success: true, 
        message: 'Producto eliminado del carrito',
        cart: updatedCart.get({ plain: true })
      });

    } catch (error) {
      console.error('Error removing from cart:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Error al eliminar el producto del carrito' 
      });
    }
  },

  // Clear cart
  clearCart: async (req, res) => {
    try {
      if (!req.session.user) {
        req.flash('error_msg', 'Debes iniciar sesión para vaciar el carrito');
        return res.redirect('/users/login');
      }

      const cart = await Cart.findOne({
        where: { 
          userId: req.session.user.id,
          status: 'active'
        }
      });

      if (cart) {
        // Delete all cart items
        await CartItem.destroy({
          where: { cartId: cart.id }
        });

        // Reset cart total
        await cart.update({ total: 0 });
      }

      req.flash('success_msg', 'Carrito vaciado correctamente');
      res.redirect('/cart');

    } catch (error) {
      console.error('Error clearing cart:', error);
      req.flash('error_msg', 'Error al vaciar el carrito');
      res.redirect('/cart');
    }
  },

  // Checkout process
  checkout: async (req, res) => {
    try {
      if (!req.session.user) {
        req.flash('error_msg', 'Debes iniciar sesión para realizar el pago');
        return res.redirect('/users/login');
      }

      const cart = await Cart.findOne({
        where: { 
          userId: req.session.user.id,
          status: 'active'
        },
        include: [
          {
            model: CartItem,
            as: 'items',
            include: [
              {
                model: Product,
                as: 'product',
                attributes: ['id', 'name', 'price', 'discount', 'stock']
              }
            ]
          }
        ]
      });

      if (!cart || !cart.items || cart.items.length === 0) {
        req.flash('error_msg', 'Tu carrito está vacío');
        return res.redirect('/products');
      }

      // Check stock before checkout
      const outOfStockItems = [];
      const updates = [];

      for (const item of cart.items) {
        if (item.quantity > item.product.stock) {
          outOfStockItems.push({
            name: item.product.name,
            available: item.product.stock
          });
          
          // Adjust quantity to available stock
          if (item.product.stock > 0) {
            updates.push(
              item.update({ quantity: item.product.stock })
            );
          } else {
            updates.push(
              item.destroy()
            );
          }
        }
      }

      // If there are out of stock items, update the cart and show an error
      if (outOfStockItems.length > 0) {
        await Promise.all(updates);
        await cartController.updateCartTotal(cart.id);
        
        // Reload cart to get updated items
        const updatedCart = await Cart.findByPk(cart.id, {
          include: [
            {
              model: CartItem,
              as: 'items',
              include: [
                {
                  model: Product,
                  as: 'product',
                  attributes: ['id', 'name', 'price', 'discount']
                }
              ]
            }
          ]
        });

        return res.render('cart/checkout', {
          title: 'Finalizar Compra',
          cart: updatedCart.get({ plain: true }),
          outOfStockItems,
          showOutOfStockError: true
        });
      }

      // If we get here, all items are in stock
      // Process payment (this is a placeholder - implement your payment processing here)
      // For now, we'll just mark the cart as completed
      
      // Update stock
      const productUpdates = [];
      for (const item of cart.items) {
        productUpdates.push(
          item.product.update({
            stock: item.product.stock - item.quantity
          })
        );
      }
      
      await Promise.all(productUpdates);
      
      // Mark cart as completed
      await cart.update({
        status: 'completed',
        completedAt: new Date()
      });
      
      // Create a new empty cart for the user
      await Cart.create({
        userId: req.session.user.id,
        status: 'active',
        total: 0
      });
      
      // Redirect to order confirmation
      req.flash('success_msg', '¡Compra realizada con éxito! Pronto recibirás un correo con los detalles de tu pedido.');
      res.redirect('/orders/confirmation');

    } catch (error) {
      console.error('Error during checkout:', error);
      req.flash('error_msg', 'Error al procesar el pago. Por favor, inténtalo de nuevo.');
      res.redirect('/cart');
    }
  },

  // Helper method to update cart total
  updateCartTotal: async (cartId) => {
    try {
      const cart = await Cart.findByPk(cartId, {
        include: [
          {
            model: CartItem,
            as: 'items',
            include: [
              {
                model: Product,
                as: 'product',
                attributes: ['price', 'discount']
              }
            ]
          }
        ]
      });

      if (!cart) return;

      const total = cart.items.reduce((sum, item) => {
        const itemPrice = item.product.discount > 0 
          ? item.product.price * (1 - item.product.discount / 100) 
          : item.product.price;
        return sum + (itemPrice * item.quantity);
      }, 0);

      await cart.update({ total });
      return total;
      
    } catch (error) {
      console.error('Error updating cart total:', error);
      throw error;
    }
  }
};

module.exports = cartController;
