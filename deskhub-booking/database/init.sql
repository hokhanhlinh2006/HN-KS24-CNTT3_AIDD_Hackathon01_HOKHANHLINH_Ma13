-- Reset the whole database (also removes tables you created yourself), then reload sample data.
-- Stop the backend before running this file, start it again afterwards.
DROP DATABASE IF EXISTS deskhub_db;
CREATE DATABASE deskhub_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE deskhub_db;

CREATE TABLE zones (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  zone_type VARCHAR(10) NOT NULL,
  seat_count INT NOT NULL,
  daily_rate INT NOT NULL,
  deposit INT NOT NULL
);

CREATE TABLE bookings (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  zone_id BIGINT NOT NULL,
  customer_name VARCHAR(100) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  booking_fee INT NOT NULL,
  deposit INT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'RESERVED',
  extension_count INT NOT NULL DEFAULT 0,
  extension_fee INT NOT NULL DEFAULT 0,
  overstay_fee INT NOT NULL DEFAULT 0,
  card_fee INT NOT NULL DEFAULT 0,
  refund_amount INT NOT NULL DEFAULT 0,
  extra_charge INT NOT NULL DEFAULT 0,
  checkout_date DATE NULL,
  CONSTRAINT fk_bookings_zone FOREIGN KEY (zone_id) REFERENCES zones(id)
);

-- Default system date (DESKHUB_TODAY): 2026-12-15

INSERT INTO zones (id, name, zone_type, seat_count, daily_rate, deposit) VALUES
  (1, 'Open Hall A', 'OPEN', 4, 120000, 300000),
  (2, 'Open Hall B', 'OPEN', 3, 100000, 200000),
  (3, 'Quiet Room 1', 'QUIET', 2, 150000, 400000),
  (4, 'Quiet Room 2', 'QUIET', 2, 180000, 500000),
  (5, 'Private Booth 1', 'PRIVATE', 1, 300000, 800000),
  (6, 'Private Booth 2', 'PRIVATE', 1, 250000, 600000);

INSERT INTO bookings (id, zone_id, customer_name, start_date, end_date, booking_fee, deposit, status, extension_count, extension_fee, overstay_fee, card_fee, refund_amount, extra_charge, checkout_date) VALUES
  ( 1, 1, 'Nguyen Minh Anh', '2026-12-15', '2026-12-19', 600000, 300000, 'RESERVED', 0, 0, 0, 0, 0, 0, NULL),
  ( 2, 3, 'Tran Quoc Bao', '2026-12-17', '2026-12-20', 600000, 400000, 'RESERVED', 0, 0, 0, 0, 0, 0, NULL),
  ( 3, 5, 'Pham Gia Huy', '2026-12-10', '2026-12-16', 2100000, 800000, 'ACTIVE', 0, 0, 0, 0, 0, 0, NULL),
  ( 4, 5, 'Le Thu Ha', '2026-12-18', '2026-12-22', 1500000, 800000, 'RESERVED', 0, 0, 0, 0, 0, 0, NULL),
  ( 5, 2, 'Vo Lan Chi', '2026-12-08', '2026-12-14', 700000, 200000, 'ACTIVE', 0, 0, 0, 0, 0, 0, NULL),
  ( 6, 4, 'Hoang Duc Anh', '2026-12-01', '2026-12-10', 1800000, 500000, 'ACTIVE', 0, 0, 0, 0, 0, 0, NULL),
  ( 7, 1, 'Nguyen Minh Anh', '2026-12-22', '2026-12-31', 1200000, 300000, 'RESERVED', 0, 0, 0, 0, 0, 0, NULL),
  ( 8, 3, 'Bui Thanh Mai', '2026-12-12', '2026-12-15', 600000, 400000, 'ACTIVE', 0, 0, 0, 0, 0, 0, NULL),
  ( 9, 6, 'Dang Quang Vinh', '2026-12-11', '2026-12-18', 750000, 600000, 'ACTIVE', 3, 1250000, 0, 0, 0, 0, NULL),
  (10, 2, 'Ngo Bao Chau', '2026-12-14', '2026-12-20', 700000, 200000, 'ACTIVE', 0, 0, 0, 0, 0, 0, NULL),
  (11, 4, 'Ly Hoang Yen', '2026-12-16', '2026-12-19', 720000, 500000, 'RESERVED', 0, 0, 0, 0, 0, 0, NULL),
  (12, 4, 'Ly Hoang Yen', '2026-12-20', '2026-12-31', 2160000, 500000, 'CANCELLED', 0, 0, 0, 0, 0, 0, NULL),
  (13, 3, 'Mai Phuong Thao', '2026-11-02', '2026-11-06', 750000, 400000, 'COMPLETED', 0, 0, 0, 0, 400000, 0, '2026-11-06'),
  (14, 5, 'Cao Minh Tri', '2026-11-10', '2026-11-14', 1500000, 800000, 'COMPLETED', 0, 0, 600000, 0, 200000, 0, '2026-11-16'),
  (15, 1, 'Phan Ngoc Han', '2026-11-20', '2026-11-26', 480000, 300000, 'COMPLETED', 1, 360000, 0, 200000, 100000, 0, '2026-11-26'),
  (16, 2, 'Duong Thu Trang', '2026-12-01', '2026-12-05', 500000, 200000, 'COMPLETED', 0, 0, 0, 0, 200000, 0, '2026-12-05'),
  (17, 6, 'Kieu Anh Tuan', '2026-12-02', '2026-12-06', 1250000, 600000, 'COMPLETED', 0, 0, 750000, 0, 0, 150000, '2026-12-10'),
  (18, 4, 'Ha Thi Lan', '2026-11-25', '2026-11-28', 720000, 500000, 'CANCELLED', 0, 0, 0, 0, 0, 0, NULL),
  (19, 3, 'Lam Quoc Viet', '2026-12-03', '2026-12-09', 600000, 400000, 'COMPLETED', 1, 450000, 0, 0, 400000, 0, '2026-12-09'),
  (20, 2, 'To Gia Bao', '2026-12-20', '2026-12-24', 500000, 200000, 'RESERVED', 0, 0, 0, 0, 0, 0, NULL),
  (21, 1, 'Tran Quoc Bao', '2026-12-09', '2026-12-13', 600000, 300000, 'RESERVED', 0, 0, 0, 0, 0, 0, NULL),
  (22, 2, 'Bui Thanh Mai', '2026-11-16', '2026-11-18', 300000, 200000, 'COMPLETED', 0, 0, 0, 0, 200000, 0, '2026-11-18');
