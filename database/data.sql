-- Insert sample categories
INSERT INTO categories (name, description, image) VALUES
('Remeras', 'Remeras de algodón de alta calidad', 'remeras.jpg'),
('Pantalones', 'Pantalones de diversos estilos y talles', 'pantalones.jpg'),
('Vestidos', 'Vestidos elegantes y casuales', 'vestidos.jpg'),
('Abrigos', 'Abrigos para todas las estaciones', 'abrigos.jpg'),
('Accesorios', 'Accesorios para complementar tu estilo', 'accesorios.jpg');

-- Insert admin user (password: Admin123!)
INSERT INTO users (firstName, lastName, email, password, role) VALUES
('Admin', 'Sistema', 'admin@aurora.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin');

-- Insert regular user (password: User123!)
INSERT INTO users (firstName, lastName, email, password, phone, address_street, address_city, address_state, address_postalCode) VALUES
('Usuario', 'Prueba', 'usuario@ejemplo.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '1122334455', 'Calle Falsa 123', 'Buenos Aires', 'Buenos Aires', 'C1405');

-- Insert sample products
INSERT INTO products (name, description, price, discount, stock, categoryId, image, images, featured, userId) VALUES
('Remera Básica Blanca', 'Remera de algodón 100% de alta calidad', 29.99, 0, 100, 1, 'remera-blanca.jpg', '["remera-blanca-1.jpg", "remera-blanca-2.jpg"]', TRUE, 1),
('Jeans Slim Fit', 'Jeans ajustados de corte moderno', 59.99, 10, 50, 2, 'jeans-slim.jpg', '["jeans-slim-1.jpg", "jeans-slim-2.jpg"]', TRUE, 1),
('Vestido Floral', 'Vestido de verano con estampado floral', 49.99, 0, 30, 3, 'vestido-floral.jpg', '["vestido-floral-1.jpg", "vestido-floral-2.jpg"]', FALSE, 1),
('Campera de Cuero', 'Campera de cuero sintético con cierre', 89.99, 15, 25, 4, 'campera-cuero.jpg', '["campera-cuero-1.jpg", "campera-cuero-2.jpg"]', TRUE, 1),
('Bufanda de Lana', 'Bufanda de lana suave y abrigada', 24.99, 5, 80, 5, 'bufanda-lana.jpg', '["bufanda-lana-1.jpg"]', FALSE, 1);

-- Create a cart for the test user
INSERT INTO carts (userId, status) VALUES (2, 'active');

-- Add items to the cart
INSERT INTO cart_items (cartId, productId, quantity, price) VALUES
(1, 1, 2, 29.99),
(1, 3, 1, 49.99);

-- Update cart total
UPDATE carts SET total = (SELECT SUM(quantity * price) FROM cart_items WHERE cartId = 1) WHERE id = 1;
