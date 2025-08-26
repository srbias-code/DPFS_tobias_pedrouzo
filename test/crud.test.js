const request = require('supertest');
const app = require('../src/app');
const { User, Product, Category, Cart, CartItem, sequelize } = require('../database/models');
const bcrypt = require('bcryptjs');

// Set test timeout
jest.setTimeout(30000); // 30 second timeout for all tests

// Test data
const testUser = {
  firstName: 'Test',
  lastName: 'User',
  email: 'test@example.com',
  password: 'password123',
  role: 'user'
};

const testAdmin = {
  firstName: 'Admin',
  lastName: 'User',
  email: 'admin@example.com',
  password: 'admin123',
  role: 'admin'
};

const testCategory = {
  name: 'Test Category',
  description: 'A test category',
  image: 'test-category.jpg'
};

const testProduct = {
  name: 'Test Product',
  description: 'A test product',
  price: 99.99,
  discount: 10,
  stock: 10,
  categoryId: 1,
  images: ['test-product-1.jpg', 'test-product-2.jpg']
};

// Before all tests, sync the database and create test data
beforeAll(async () => {
  await sequelize.sync({ force: true });
  
  // Create test category
  const category = await Category.create(testCategory);
  testProduct.categoryId = category.id;
  
  // Create test user
  const hashedPassword = await bcrypt.hash(testUser.password, 10);
  const user = await User.create({ ...testUser, password: hashedPassword });
  testUser.id = user.id;
  
  // Create test admin
  const hashedAdminPassword = await bcrypt.hash(testAdmin.password, 10);
  const admin = await User.create({ ...testAdmin, password: hashedAdminPassword });
  testAdmin.id = admin.id;
  
  // Create test product
  const product = await Product.create(testProduct);
  testProduct.id = product.id;
});

// After all tests, close the database connection
afterAll(async () => {
  await sequelize.close();
});

describe('User CRUD Operations', () => {
  let authToken;
  
  test('should register a new user', async () => {
    const newUser = {
      firstName: 'New',
      lastName: 'User',
      email: 'newuser@example.com',
      password: 'newpassword123',
      confirmPassword: 'newpassword123'
    };
    
    const res = await request(app)
      .post('/users/register')
      .field('firstName', newUser.firstName)
      .field('lastName', newUser.lastName)
      .field('email', newUser.email)
      .field('password', newUser.password)
      .field('confirmPassword', newUser.confirmPassword)
      .expect(302); // Should redirect on success
    
    // Verify user was created
    const user = await User.findOne({ where: { email: newUser.email } });
    expect(user).not.toBeNull();
    expect(user.firstName).toBe(newUser.firstName);
  });
  
  test('should login an existing user', async () => {
    const res = await request(app)
      .post('/users/login')
      .send({
        email: testUser.email,
        password: testUser.password
      })
      .expect(302); // Should redirect on success
    
    // The session should be set
    expect(res.headers['set-cookie']).toBeDefined();
  });
  
  test('should get user profile', async () => {
    // First login to get session
    const agent = request.agent(app);
    await agent
      .post('/users/login')
      .send({
        email: testUser.email,
        password: testUser.password
      });
    
    // Now get profile
    const res = await agent
      .get('/users/profile')
      .expect(200);
    
    expect(res.text).toContain(testUser.firstName);
    expect(res.text).toContain(testUser.lastName);
  });
});

describe('Product CRUD Operations', () => {
  let agent;
  
  beforeAll(async () => {
    // Login as admin
    agent = request.agent(app);
    await agent
      .post('/users/login')
      .send({
        email: testAdmin.email,
        password: testAdmin.password
      });
  });
  
  test('should create a new product', async () => {
    const newProduct = {
      name: 'New Test Product',
      description: 'A new test product',
      price: '199.99',
      discount: '15',
      stock: '20',
      categoryId: '1'
    };
    
    const res = await agent
      .post('/products/admin')
      .field('name', newProduct.name)
      .field('description', newProduct.description)
      .field('price', newProduct.price)
      .field('discount', newProduct.discount)
      .field('stock', newProduct.stock)
      .field('categoryId', newProduct.categoryId)
      .attach('images', 'test/fixtures/test-product.jpg')
      .expect(302); // Should redirect on success
    
    // Verify product was created
    const product = await Product.findOne({ where: { name: newProduct.name } });
    expect(product).not.toBeNull();
    expect(parseFloat(product.price)).toBe(parseFloat(newProduct.price));
  });
  
  test('should get all products', async () => {
    const res = await request(app)
      .get('/products')
      .expect(200);
    
    expect(res.text).toContain('Test Product');
  });
  
  test('should get a single product', async () => {
    const res = await request(app)
      .get(`/products/detail/${testProduct.id}`)
      .expect(200);
    
    expect(res.text).toContain(testProduct.name);
  });
  
  test('should update a product', async () => {
    const updatedName = 'Updated Test Product';
    
    await agent
      .put(`/products/admin/${testProduct.id}`)
      .field('name', updatedName)
      .field('description', testProduct.description)
      .field('price', testProduct.price)
      .field('stock', testProduct.stock)
      .field('categoryId', testProduct.categoryId)
      .expect(302);
    
    // Verify product was updated
    const updatedProduct = await Product.findByPk(testProduct.id);
    expect(updatedProduct.name).toBe(updatedName);
  });
  
  test('should delete a product', async () => {
    // First create a product to delete
    const productToDelete = await Product.create({
      name: 'Product to Delete',
      description: 'This product will be deleted',
      price: 49.99,
      stock: 5,
      categoryId: testProduct.categoryId
    });
    
    await agent
      .delete(`/products/admin/${productToDelete.id}`)
      .expect(302);
    
    // Verify product was deleted (soft delete)
    const deletedProduct = await Product.findByPk(productToDelete.id, { paranoid: false });
    expect(deletedProduct).not.toBeNull();
    expect(deletedProduct.deletedAt).not.toBeNull();
  });
});

describe('Cart Operations', () => {
  let agent;
  
  beforeAll(async () => {
    // Login as test user
    agent = request.agent(app);
    await agent
      .post('/users/login')
      .send({
        email: testUser.email,
        password: testUser.password
      });
  });
  
  test('should add item to cart', async () => {
    const res = await agent
      .post('/cart/add')
      .send({
        productId: testProduct.id,
        quantity: 2
      })
      .expect(302);
    
    // Verify cart item was added
    const cart = await Cart.findOne({
      where: { userId: testUser.id },
      include: [{
        model: CartItem,
        where: { productId: testProduct.id }
      }]
    });
    
    expect(cart).not.toBeNull();
    expect(cart.CartItems.length).toBe(1);
    expect(cart.CartItems[0].quantity).toBe(2);
  });
  
  test('should update cart item quantity', async () => {
    // First get the cart item
    const cart = await Cart.findOne({
      where: { userId: testUser.id },
      include: [{
        model: CartItem,
        where: { productId: testProduct.id }
      }]
    });
    
    const cartItem = cart.CartItems[0];
    
    // Update quantity
    await agent
      .put(`/cart/update/${cartItem.id}`)
      .send({ quantity: 3 })
      .expect(302);
    
    // Verify quantity was updated
    const updatedCartItem = await CartItem.findByPk(cartItem.id);
    expect(updatedCartItem.quantity).toBe(3);
  });
  
  test('should remove item from cart', async () => {
    // First get the cart item
    const cart = await Cart.findOne({
      where: { userId: testUser.id },
      include: [{
        model: CartItem,
        where: { productId: testProduct.id }
      }]
    });
    
    const cartItem = cart.CartItems[0];
    
    // Remove item
    await agent
      .delete(`/cart/remove/${cartItem.id}`)
      .expect(302);
    
    // Verify item was removed
    const deletedItem = await CartItem.findByPk(cartItem.id);
    expect(deletedItem).toBeNull();
  });
  
  test('should clear cart', async () => {
    // First add an item to the cart
    await CartItem.create({
      cartId: (await Cart.findOne({ where: { userId: testUser.id } })).id,
      productId: testProduct.id,
      quantity: 1,
      price: testProduct.price
    });
    
    // Clear cart
    await agent
      .delete('/cart/clear')
      .expect(302);
    
    // Verify cart is empty
    const cart = await Cart.findOne({
      where: { userId: testUser.id },
      include: [CartItem]
    });
    
    expect(cart.CartItems.length).toBe(0);
  });
});
