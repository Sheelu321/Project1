-- FriendsComputer.store sample data
-- Import after schema.sql:
--   mysql -h <rds-endpoint> -u admin -p friendscomputer_db < database/seed.sql
--
-- Admin login:  admin@friendscomputer.store  /  Admin@12345
-- Change this password right after the first login in any shared environment.

SET NAMES utf8mb4;

INSERT INTO users (id, name, email, password_hash, role) VALUES
  (1, 'Store Admin', 'admin@friendscomputer.store',
   '$2a$12$jNMdegaS3i26.FaioUfKC.yuCwaZjvRVnEoQhf/NyHXmnOsQ3RZNG', 'admin');

INSERT INTO categories (id, name, slug) VALUES
  (1, 'Desktop Computers',    'desktop-computers'),
  (2, 'Laptops',              'laptops'),
  (3, 'Mobile Phones',        'mobile-phones'),
  (4, 'Mobile Accessories',   'mobile-accessories'),
  (5, 'Computer Accessories', 'computer-accessories'),
  (6, 'Monitors',             'monitors'),
  (7, 'Spare Parts',          'spare-parts');

INSERT INTO products (id, category_id, name, slug, description, specs, price, stock) VALUES
  (101, 1, 'FC Office Desktop i5', 'fc-office-desktop-i5',
   'Reliable desktop for office work, billing and study.',
   '{"Processor": "Intel Core i5, 12th Gen", "RAM": "16 GB DDR4", "Storage": "512 GB NVMe SSD", "OS": "Windows 11 Home"}',
   42999.00, 12),
  (102, 1, 'FC Creator Desktop Ryzen 7', 'fc-creator-desktop-ryzen-7',
   'Fast desktop for video editing, design and gaming.',
   '{"Processor": "AMD Ryzen 7", "RAM": "32 GB DDR5", "Storage": "1 TB NVMe SSD", "Graphics": "8 GB GPU"}',
   89999.00, 5),
  (103, 2, 'Student Laptop 15.6"', 'student-laptop-15',
   'Light everyday laptop with a full-size keyboard.',
   '{"Processor": "Intel Core i3", "RAM": "8 GB", "Storage": "512 GB SSD", "Display": "15.6-inch Full HD"}',
   36499.00, 20),
  (104, 2, 'Pro Laptop 14" OLED', 'pro-laptop-14-oled',
   'Premium thin laptop with an OLED display and all-day battery.',
   '{"Processor": "Intel Core Ultra 7", "RAM": "16 GB LPDDR5", "Storage": "1 TB SSD", "Display": "14-inch 2.8K OLED"}',
   94990.00, 6),
  (105, 3, 'Smartphone 5G 128 GB', 'smartphone-5g-128',
   'Value 5G phone with a 50 MP camera and 5000 mAh battery.',
   '{"Storage": "128 GB", "RAM": "6 GB", "Camera": "50 MP", "Battery": "5000 mAh"}',
   14999.00, 30),
  (106, 3, 'Smartphone Pro 256 GB', 'smartphone-pro-256',
   'Flagship phone with a 120 Hz display and triple camera.',
   '{"Storage": "256 GB", "RAM": "12 GB", "Camera": "Triple 50 MP", "Display": "6.7-inch 120 Hz AMOLED"}',
   54999.00, 8),
  (107, 4, '65 W Fast Charger USB-C', 'fast-charger-65w',
   'Charges phones and laptops; GaN design.',
   '{"Output": "65 W", "Ports": "2 x USB-C, 1 x USB-A"}',
   1999.00, 60),
  (108, 4, 'Wireless Earbuds', 'wireless-earbuds',
   'Bluetooth earbuds with noise cancellation and 30-hour case battery.',
   '{"Bluetooth": "5.3", "Battery": "Up to 30 hours with case", "ANC": "Yes"}',
   2799.00, 45),
  (109, 5, 'Wireless Keyboard and Mouse Combo', 'wireless-keyboard-mouse',
   'Quiet full-size keyboard with a matching mouse.',
   '{"Connection": "2.4 GHz USB receiver", "Battery": "AA x 2"}',
   1499.00, 50),
  (110, 5, 'USB-C Docking Station', 'usb-c-dock',
   'One cable for display, network and USB devices.',
   '{"Ports": "HDMI 4K, Ethernet, 3 x USB-A, SD card", "Power delivery": "100 W"}',
   4499.00, 15),
  (111, 6, '24" Full HD IPS Monitor', 'monitor-24-fhd',
   'Slim-bezel IPS monitor for office and home.',
   '{"Size": "24-inch", "Resolution": "1920 x 1080", "Refresh": "75 Hz", "Ports": "HDMI, VGA"}',
   8999.00, 18),
  (112, 6, '27" QHD 165 Hz Monitor', 'monitor-27-qhd',
   'Sharp, fast monitor for gaming and design.',
   '{"Size": "27-inch", "Resolution": "2560 x 1440", "Refresh": "165 Hz", "Ports": "HDMI, DisplayPort"}',
   19999.00, 7),
  (113, 7, '16 GB DDR4 3200 RAM', 'ram-16gb-ddr4',
   'Desktop memory upgrade module.',
   '{"Capacity": "16 GB", "Type": "DDR4 3200 MHz", "Form factor": "DIMM"}',
   3299.00, 40),
  (114, 7, '1 TB NVMe SSD', 'ssd-1tb-nvme',
   'PCIe Gen 4 SSD for fast boot and load times.',
   '{"Capacity": "1 TB", "Interface": "PCIe 4.0 x4 NVMe", "Read speed": "Up to 5000 MB/s"}',
   5999.00, 25);

-- Image keys match the files in sample-images/. Upload that folder to S3 with:
--   aws s3 cp sample-images/ s3://<bucket>/products/ --recursive
INSERT INTO product_images (product_id, s3_key, alt_text, sort_order) VALUES
  (101, 'products/101/front.png', 'FC Office Desktop i5', 0),
  (102, 'products/102/front.png', 'FC Creator Desktop Ryzen 7', 0),
  (103, 'products/103/front.png', 'Student Laptop 15.6 inch', 0),
  (104, 'products/104/front.png', 'Pro Laptop 14 inch OLED', 0),
  (105, 'products/105/front.png', 'Smartphone 5G 128 GB', 0),
  (106, 'products/106/front.png', 'Smartphone Pro 256 GB', 0),
  (107, 'products/107/front.png', '65 W fast charger', 0),
  (108, 'products/108/front.png', 'Wireless earbuds', 0),
  (109, 'products/109/front.png', 'Wireless keyboard and mouse', 0),
  (110, 'products/110/front.png', 'USB-C docking station', 0),
  (111, 'products/111/front.png', '24 inch monitor', 0),
  (112, 'products/112/front.png', '27 inch monitor', 0),
  (113, 'products/113/front.png', '16 GB RAM module', 0),
  (114, 'products/114/front.png', '1 TB NVMe SSD', 0);
