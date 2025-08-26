-- Create the database if it doesn't exist
CREATE DATABASE IF NOT EXISTS aurora;

-- Create a user with all privileges on the aurora database
CREATE USER IF NOT EXISTS 'root'@'localhost' IDENTIFIED BY 'yourpassword';
GRANT ALL PRIVILEGES ON aurora.* TO 'root'@'localhost';
FLUSH PRIVILEGES;

-- Create test database
CREATE DATABASE IF NOT EXISTS aurora_test;
GRANT ALL PRIVILEGES ON aurora_test.* TO 'root'@'localhost';
FLUSH PRIVILEGES;
