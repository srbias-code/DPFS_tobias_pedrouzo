const { sequelize } = require('./models');
const fs = require('fs');
const path = require('path');

const reset = async () => {
  try {
    // Drop all tables
    await sequelize.drop();
    console.log('All tables dropped successfully');
    
    // Recreate the database structure
    const sql = fs.readFileSync(path.join(__dirname, 'structure.sql'), 'utf8');
    await sequelize.query(sql);
    console.log('Database structure recreated');
    
    // Import the models to create the associations
    require('./models');
    
    // Sync all models with the database
    await sequelize.sync({ force: false });
    console.log('Database synchronized');
    
    // Import sample data
    const dataSql = fs.readFileSync(path.join(__dirname, 'data.sql'), 'utf8');
    await sequelize.query(dataSql);
    
    console.log('Sample data imported successfully');
    
    process.exit(0);
  } catch (error) {
    console.error('Error resetting database:', error);
    process.exit(1);
  }
};

reset();
