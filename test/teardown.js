const { sequelize } = require('../database/models');
const fs = require('fs');
const path = require('path');

// Clean up after all tests
module.exports = async () => {
  try {
    // Close the database connection
    await sequelize.close();
    
    // Clean up test uploads directory
    const uploadsDir = path.join(__dirname, '../public/uploads/test');
    if (fs.existsSync(uploadsDir)) {
      // Remove all files in the test uploads directory
      const files = fs.readdirSync(uploadsDir);
      for (const file of files) {
        const filePath = path.join(uploadsDir, file);
        // Check if it's a file (not a directory)
        if (fs.lstatSync(filePath).isFile()) {
          fs.unlinkSync(filePath);
        }
      }
      // Remove the test uploads directory if it's empty
      if (fs.readdirSync(uploadsDir).length === 0) {
        fs.rmdirSync(uploadsDir);
      }
    }
    
    // Clean up test fixtures
    const fixturesDir = path.join(__dirname, 'fixtures');
    if (fs.existsSync(fixturesDir)) {
      const files = fs.readdirSync(fixturesDir);
      for (const file of files) {
        const filePath = path.join(fixturesDir, file);
        // Check if it's a file (not a directory)
        if (fs.lstatSync(filePath).isFile()) {
          fs.unlinkSync(filePath);
        }
      }
      // Remove the fixtures directory if it's empty
      if (fs.readdirSync(fixturesDir).length === 0) {
        fs.rmdirSync(fixturesDir);
      }
    }
    
    console.log('Test teardown completed successfully');
  } catch (error) {
    console.error('Error during test teardown:', error);
    process.exit(1);
  }
};
