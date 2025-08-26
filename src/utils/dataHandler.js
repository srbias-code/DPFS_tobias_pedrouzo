const fs = require('fs');
const path = require('path');

// Define paths to data files
const dataPath = path.join(__dirname, '../../data');
const productsPath = path.join(dataPath, 'products.json');
const usersPath = path.join(dataPath, 'users.json');

// Ensure data directory exists
if (!fs.existsSync(dataPath)) {
  fs.mkdirSync(dataPath, { recursive: true });
}

// Helper function to read and parse JSON file
const readJsonFile = (filePath) => {
  try {
    if (!fs.existsSync(filePath)) {
      return [];
    }
    const data = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error(`Error reading file ${filePath}:`, error);
    throw error;
  }
};

// Helper function to write data to JSON file
const writeJsonFile = (filePath, data) => {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
  } catch (error) {
    console.error(`Error writing to file ${filePath}:`, error);
    throw error;
  }
};

// Product operations
const products = {
  // Get all products
  getAll: () => {
    return readJsonFile(productsPath);
  },

  // Get product by ID
  getById: (id) => {
    const products = readJsonFile(productsPath);
    return products.find(product => product.id === parseInt(id));
  },

  // Create new product
  create: (productData) => {
    const products = readJsonFile(productsPath);
    const newId = products.length > 0 ? Math.max(...products.map(p => p.id)) + 1 : 1;
    const newProduct = { 
      id: newId, 
      ...productData,
      createdAt: new Date().toISOString(),
      inStock: true
    };
    products.push(newProduct);
    writeJsonFile(productsPath, products);
    return newProduct;
  },

  // Update existing product
  update: (id, productData) => {
    const products = readJsonFile(productsPath);
    const index = products.findIndex(p => p.id === parseInt(id));
    
    if (index === -1) return null;
    
    const updatedProduct = { 
      ...products[index], 
      ...productData,
      id: parseInt(id), // Ensure ID remains the same
      updatedAt: new Date().toISOString()
    };
    
    products[index] = updatedProduct;
    writeJsonFile(productsPath, products);
    return updatedProduct;
  },

  // Delete product
  delete: (id) => {
    const products = readJsonFile(productsPath);
    const index = products.findIndex(p => p.id === parseInt(id));
    
    if (index === -1) return false;
    
    products.splice(index, 1);
    writeJsonFile(productsPath, products);
    return true;
  },

  // Get products by category
  getByCategory: (category) => {
    const products = readJsonFile(productsPath);
    if (!category) return products;
    return products.filter(product => product.category === category.toLowerCase());
  },

  // Get featured products
  getFeatured: (limit = 8) => {
    const products = readJsonFile(productsPath);
    return products
      .sort((a, b) => b.rating - a.rating || b.reviews - a.reviews)
      .slice(0, limit);
  }
};

// User operations
const users = {
  // Get all users
  getAll: () => {
    return readJsonFile(usersPath);
  },

  // Get user by ID
  getById: (id) => {
    const users = readJsonFile(usersPath);
    return users.find(user => user.id === parseInt(id));
  },

  // Get user by email
  getByEmail: (email) => {
    const users = readJsonFile(usersPath);
    return users.find(user => user.email === email);
  },

  // Create new user
  create: (userData) => {
    const users = readJsonFile(usersPath);
    const newId = users.length > 0 ? Math.max(...users.map(u => u.id)) + 1 : 1;
    const newUser = { 
      id: newId, 
      ...userData,
      role: 'customer',
      isActive: true,
      createdAt: new Date().toISOString(),
      lastLogin: new Date().toISOString()
    };
    users.push(newUser);
    writeJsonFile(usersPath, users);
    return newUser;
  },

  // Update user
  update: (id, userData) => {
    const users = readJsonFile(usersPath);
    const index = users.findIndex(u => u.id === parseInt(id));
    
    if (index === -1) return null;
    
    const updatedUser = { 
      ...users[index], 
      ...userData,
      id: parseInt(id), // Ensure ID remains the same
      updatedAt: new Date().toISOString()
    };
    
    users[index] = updatedUser;
    writeJsonFile(usersPath, users);
    return updatedUser;
  },

  // Delete user (soft delete)
  delete: (id) => {
    const users = readJsonFile(usersPath);
    const index = users.findIndex(u => u.id === parseInt(id));
    
    if (index === -1) return false;
    
    // Soft delete by marking as inactive
    users[index].isActive = false;
    users[index].deletedAt = new Date().toISOString();
    
    writeJsonFile(usersPath, users);
    return true;
  }
};

module.exports = {
  products,
  users,
  readJsonFile,
  writeJsonFile
};
