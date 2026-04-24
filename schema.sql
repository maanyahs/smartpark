CREATE DATABASE IF NOT EXISTS smartpark;
USE smartpark;

CREATE TABLE users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    role ENUM('admin', 'user') DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE parking_lots (
    lot_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    address TEXT NOT NULL,
    gps_lat DECIMAL(10, 8),
    gps_lng DECIMAL(11, 8),
    total_slots INT,
    price_per_hour DECIMAL(10, 2),
    image_url VARCHAR(255)
);

CREATE TABLE parking_slots (
    slot_id INT AUTO_INCREMENT PRIMARY KEY,
    lot_id INT,
    slot_number VARCHAR(10) NOT NULL,
    slot_type ENUM('Car', 'Bike', 'Truck', 'Scooter') DEFAULT 'Car',
    is_available BOOLEAN DEFAULT TRUE,
    FOREIGN KEY (lot_id) REFERENCES parking_lots(lot_id) ON DELETE CASCADE
);

CREATE TABLE bookings (
    booking_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    slot_id INT,
    lot_id INT,
    vehicle_number VARCHAR(20) NOT NULL,
    booked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    arrive_after TIME,
    exit_before TIME,
    duration_hours INT,
    status ENUM('active', 'completed', 'cancelled') DEFAULT 'active',
    parked_gps_lat DECIMAL(10, 8),
    parked_gps_lng DECIMAL(11, 8),
    FOREIGN KEY (user_id) REFERENCES users(user_id),
    FOREIGN KEY (slot_id) REFERENCES parking_slots(slot_id),
    FOREIGN KEY (lot_id) REFERENCES parking_lots(lot_id)
);

CREATE TABLE vehicles (
    vehicle_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    vehicle_number VARCHAR(20),
    vehicle_type ENUM('Car', 'Bike', 'Truck', 'Scooter'),
    FOREIGN KEY (user_id) REFERENCES users(user_id)
);

INSERT INTO users (name, email, password_hash, phone, role) VALUES
('Admin User', 'admin@smartpark.com', 'admin123', '9999999999', 'admin'),
('John Doe', 'john@gmail.com', 'user123', '9876543210', 'user'),
('Jane Smith', 'jane@gmail.com', 'user123', '9123456789', 'user'),
('Mike Ross', 'mike@gmail.com', 'user123', '9000011111', 'user'),
('Harvey Specter', 'harvey@gmail.com', 'user123', '9000022222', 'user');

INSERT INTO parking_lots (name, address, gps_lat, gps_lng, total_slots, price_per_hour) VALUES
('Teal Plaza Parking', '123 Downtown Street, City Center', 40.71280000, -74.00600000, 20, 5.00),
('Coral Heights Garage', '456 Uptown Avenue, North District', 40.73060000, -73.93520000, 15, 7.50),
('Metro Central Garage', '789 Central Boulevard, Midtown', 40.75890000, -73.98510000, 50, 4.00),
('Green Park Lot', '101 Eco Way, East Side', 40.78290000, -73.96540000, 10, 3.00),
('Skyline Deck', '202 Vista Point, West End', 40.74840000, -73.98570000, 30, 6.00);

INSERT INTO parking_slots (lot_id, slot_number, slot_type, is_available) VALUES
(1, 'A-01', 'Car', TRUE), (1, 'A-02', 'Car', TRUE), (1, 'A-03', 'Car', TRUE),
(1, 'A-04', 'Bike', TRUE), (1, 'A-05', 'Bike', TRUE),
(2, 'B-01', 'Car', TRUE), (2, 'B-02', 'Car', TRUE), (2, 'B-03', 'Truck', TRUE),
(3, 'C-01', 'Car', TRUE), (3, 'C-02', 'Car', TRUE), (3, 'C-03', 'Scooter', TRUE),
(4, 'D-01', 'Car', TRUE), (4, 'D-02', 'Bike', TRUE),
(5, 'E-01', 'Car', TRUE), (5, 'E-02', 'Car', TRUE), (5, 'E-03', 'Truck', TRUE);