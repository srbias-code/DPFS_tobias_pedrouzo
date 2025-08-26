const db = require('../db');
const User = require('./User');
const Category = require('./Category');
const Product = require('./Product');
const Cart = require('./Cart');
const CartItem = require('./CartItem');

// Define relationships

// User has many Products (as seller)
User.hasMany(Product, {
  foreignKey: 'userId',
  as: 'products'
});
Product.belongsTo(User, {
  foreignKey: 'userId',
  as: 'seller'
});

// Category has many Products
Category.hasMany(Product, {
  foreignKey: 'categoryId',
  as: 'products'
});
Product.belongsTo(Category, {
  foreignKey: 'categoryId',
  as: 'category'
});

// User has many Carts
User.hasMany(Cart, {
  foreignKey: 'userId',
  as: 'carts'
});
Cart.belongsTo(User, {
  foreignKey: 'userId',
  as: 'user'
});

// Cart has many CartItems
Cart.hasMany(CartItem, {
  foreignKey: 'cartId',
  as: 'items'
});
CartItem.belongsTo(Cart, {
  foreignKey: 'cartId',
  as: 'cart'
});

// Product has many CartItems
Product.hasMany(CartItem, {
  foreignKey: 'productId',
  as: 'cartItems'
});
CartItem.belongsTo(Product, {
  foreignKey: 'productId',
  as: 'product'
});

// Export all models
module.exports = {
  sequelize: db,
  User,
  Category,
  Product,
  Cart,
  CartItem
};
