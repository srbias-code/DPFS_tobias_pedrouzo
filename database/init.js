const { sequelize } = require('./models');
const fs = require('fs');
const path = require('path');

const init = async () => {
  try {
    // Create database directory if it doesn't exist
    const dbDir = path.join(__dirname, '..', 'database');
    if (!fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true });
    }

    // Test the connection
    await sequelize.authenticate();
    console.log('Connection to the database has been established successfully.');
    
    // Sync all models
    await sequelize.sync({ force: true });
    console.log('Database synchronized');
    
    // Import seed data if needed
    // await require('./seed')();
    
    console.log('Database initialization completed successfully');
    process.exit(0);
  } catch (error) {
    console.error('Error initializing database:', error);
    process.exit(1);
  }
};

init();
