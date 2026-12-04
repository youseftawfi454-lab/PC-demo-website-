-- PC ZONE EGYPT - Seed Data
-- 11 Categories, 40 Authentic Hardware Products (2026 EGP Market Pricing), PC Parts, Benchmarks, and Initial Admin Account
-- IMPORTANT: Change the initial admin email/password immediately after first login (see DEPLOY.md Pre-Launch Checklist).

BEGIN;

-- 1. Insert 11 Categories
INSERT INTO categories (id, slug, name_ar, name_en, description_ar, description_en, icon_name, sort_order) VALUES
(1, 'laptops', 'لابتوبات', 'Laptops', 'لابتوبات الجيمنج وصناع المحتوى بأحدث كروت RTX', 'Gaming and creator laptops powered by modern GPUs', 'laptop', 1),
(2, 'prebuilt-pcs', 'تجميعات جاهزة', 'Pre-built PCs', 'تجميعات احترافية مجربة بضمان PC ZONE EGYPT', 'Benchmarked custom desktop rigs built and stress-tested', 'pc-case', 2),
(3, 'gpus', 'كروت شاشة', 'Graphics Cards', 'كروت NVIDIA GeForce RTX و AMD Radeon', 'Desktop graphics cards for 1080p, 1440p, and 4K rendering', 'gpu', 3),
(4, 'cpus', 'بروسيسورات', 'Processors', 'معالجات AMD Ryzen و Intel Core للجيمنج والشغل', 'Desktop processors from AMD Ryzen and Intel Core families', 'cpu', 4),
(5, 'motherboards', 'ماذربورد', 'Motherboards', 'لوحات أم AM4 و AM5 و LGA1700 بدعم DDR4 و DDR5', 'ATX and mATX motherboards for AMD and Intel platforms', 'circuit-board', 5),
(6, 'ram', 'رامات', 'RAM / Memory', 'ذواكر DDR4 و DDR5 عالية التردد', 'High-speed dual-channel DDR4 and DDR5 memory kits', 'memory-stick', 6),
(7, 'storage', 'هاردات', 'Storage', 'وحدات NVMe Gen4 SSD وهاردات التخزين', 'High-speed PCIe NVMe SSDs and high-capacity HDDs', 'hard-drive', 7),
(8, 'psu', 'باور', 'Power Supplies', 'مزودات طاقة أصلية بشهادات 80+ Bronze و Gold', 'Certified 80+ Bronze and Gold modular power supplies', 'zap', 8),
(9, 'cases', 'كيسات', 'PC Cases', 'كيسات Airflow احترافية ومبردات معالجات', 'High-airflow mid-tower cases and tower coolers', 'box', 9),
(10, 'monitors', 'شاشات', 'Monitors', 'شاشات جيمنج IPS بترددات 165Hz و 180Hz', 'High-refresh-rate IPS gaming and color-accurate monitors', 'monitor', 10),
(11, 'peripherals', 'كيبورد وماوس وسماعات', 'Keyboards, Mice & Headsets', 'إكسسوارات الجيمنج الميكانيكية والاحترافية', 'Mechanical keyboards, ultralight mice, and studio headsets', 'keyboard', 11)
ON CONFLICT (id) DO NOTHING;

SELECT setval('categories_id_seq', COALESCE((SELECT MAX(id) FROM categories), 1));

-- 2. Insert 40 Authentic Products (2026 Egyptian Market Pricing in EGP)
INSERT INTO products (
  id, category_id, sku, slug, name_ar, name_en, brand, price_egp, old_price_egp, stock,
  warranty_months, branch_availability_ar, branch_availability_en, delivery_estimate_ar, delivery_estimate_en,
  image_url, specs, rating, reviews_count, is_featured, is_flash_deal
) VALUES
-- Category 1: Laptops (4)
(1, 1, 'PCZ-LPT-001', 'lenovo-legion-5-pro-16-rtx4060', 'لابتوب لينوفو Legion 5 Pro 16 — i7-14700HX / RTX 4060', 'Lenovo Legion 5 Pro 16 — i7-14700HX / RTX 4060', 'Lenovo', 78500.00, 82900.00, 8, 24,
 'متوفر في فرع وسط البلد', 'Available at Downtown Branch', 'الشحن خلال 24-48 ساعة', 'Delivery in 24-48 hours',
 '/assets/images/laptop_gaming_pro_1796339388716.jpg',
 '{"cpu":"Intel Core i7-14700HX (20 Cores)","gpu":"NVIDIA RTX 4060 8GB 140W","ram":"16GB DDR5 5600MHz","storage":"1TB NVMe Gen4 SSD","display":"16\" WQXGA 240Hz IPS","weight":"2.5 kg","warranty":"24 Months Official"}',
 4.90, 42, TRUE, TRUE),

(2, 1, 'PCZ-LPT-002', 'hp-victus-15-rtx4050', 'لابتوب اتش بي Victus 15 — i5-13420H / RTX 4050', 'HP Victus 15 — i5-13420H / RTX 4050', 'HP', 43900.00, 46500.00, 14, 12,
 'متوفر في فرع وسط البلد', 'Available at Downtown Branch', 'الشحن خلال 24-48 ساعة', 'Delivery in 24-48 hours',
 '/assets/images/laptop_sleek_gaming_1796341750154.jpg',
 '{"cpu":"Intel Core i5-13420H","gpu":"NVIDIA RTX 4050 6GB","ram":"16GB DDR4 3200MHz","storage":"512GB NVMe SSD","display":"15.6\" FHD 144Hz IPS","weight":"2.29 kg","warranty":"12 Months Official"}',
 4.65, 38, TRUE, FALSE),

(3, 1, 'PCZ-LPT-003', 'asus-tuf-gaming-a15-rtx4060', 'لابتوب أسوس TUF Gaming A15 — Ryzen 7 / RTX 4060', 'ASUS TUF Gaming A15 — Ryzen 7 / RTX 4060', 'ASUS', 61500.00, 64900.00, 10, 24,
 'متوفر في فرع وسط البلد', 'Available at Downtown Branch', 'الشحن خلال 24-48 ساعة', 'Delivery in 24-48 hours',
 '/assets/images/laptop_gaming_pro_1796339388716.jpg',
 '{"cpu":"AMD Ryzen 7 7735HS","gpu":"NVIDIA RTX 4060 8GB 140W","ram":"16GB DDR5 4800MHz","storage":"1TB NVMe SSD","display":"15.6\" FHD 144Hz 100% sRGB","weight":"2.20 kg","warranty":"24 Months ASUS Egypt"}',
 4.82, 51, TRUE, FALSE),

(4, 1, 'PCZ-LPT-004', 'msi-katana-15-rtx4070', 'لابتوب ام اس اي Katana 15 — i7-13620H / RTX 4070', 'MSI Katana 15 — i7-13620H / RTX 4070', 'MSI', 84000.00, NULL, 5, 24,
 'متوفر في فرع وسط البلد', 'Available at Downtown Branch', 'الشحن خلال 24-48 ساعة', 'Delivery in 24-48 hours',
 '/assets/images/laptop_sleek_gaming_1796341750154.jpg',
 '{"cpu":"Intel Core i7-13620H","gpu":"NVIDIA RTX 4070 8GB","ram":"16GB DDR5 5200MHz","storage":"1TB NVMe Gen4 SSD","display":"15.6\" QHD 165Hz","weight":"2.25 kg","warranty":"24 Months Official"}',
 4.78, 19, FALSE, FALSE),

-- Category 2: Pre-built PCs (4)
(5, 2, 'PCZ-RIG-005', 'pczone-titan-7800x3d-rtx4070super', 'تجميعة PC ZONE Titan — Ryzen 7 7800X3D / RTX 4070 Super', 'PC ZONE Titan Build — Ryzen 7 7800X3D / RTX 4070 Super', 'ASUS', 96500.00, 102000.00, 6, 36,
 'متوفر في فرع وسط البلد', 'Available at Downtown Branch', 'الشحن خلال 24-48 ساعة', 'Delivery in 24-48 hours',
 '/assets/images/hero_custom_pc_rig_1796339387615.jpg',
 '{"cpu":"AMD Ryzen 7 7800X3D","gpu":"Gigabyte RTX 4070 Super 12GB","ram":"32GB DDR5 6000MHz","storage":"1TB Samsung 990 PRO NVMe","display":"Desktop Tower (No Monitor)","weight":"11.4 kg","warranty":"36 Months PC ZONE"}',
 4.96, 29, TRUE, TRUE),

(6, 2, 'PCZ-RIG-006', 'pczone-cairo-12400f-rtx4060', 'تجميعة PC ZONE Cairo 1080p — i5-12400F / RTX 4060', 'PC ZONE Cairo 1080p Rig — i5-12400F / RTX 4060', 'MSI', 42500.00, 44900.00, 12, 24,
 'متوفر في فرع وسط البلد', 'Available at Downtown Branch', 'الشحن خلال 24-48 ساعة', 'Delivery in 24-48 hours',
 '/assets/images/pc_tower_airflow_1796341751538.jpg',
 '{"cpu":"Intel Core i5-12400F","gpu":"MSI RTX 4060 8GB OC","ram":"16GB DDR4 3200MHz","storage":"1TB NVMe Gen4 SSD","display":"Desktop Tower","weight":"9.8 kg","warranty":"24 Months PC ZONE"}',
 4.85, 64, TRUE, FALSE),

(7, 2, 'PCZ-RIG-007', 'pczone-creator-workstation-14700k', 'تجميعة المونتاج والرندر — i7-14700K / RTX 4070 Ti Super', 'PC ZONE Creator Workstation — i7-14700K / RTX 4070 Ti Super', 'Gigabyte', 132000.00, NULL, 4, 36,
 'متوفر في فرع وسط البلد', 'Available at Downtown Branch', 'الشحن خلال 24-48 ساعة', 'Delivery in 24-48 hours',
 '/assets/images/hero_custom_pc_rig_1796339387615.jpg',
 '{"cpu":"Intel Core i7-14700K","gpu":"ASUS TUF RTX 4070 Ti Super 16GB","ram":"64GB DDR5 6000MHz","storage":"2TB NVMe Gen4 SSD","display":"Workstation Tower","weight":"13.2 kg","warranty":"36 Months Official"}',
 4.95, 15, FALSE, FALSE),

(8, 2, 'PCZ-RIG-008', 'pczone-esports-ryzen5600-rtx3060', 'تجميعة الرياضات الإلكترونية — Ryzen 5 5600 / RTX 3060 12GB', 'PC ZONE Esports Rig — Ryzen 5 5600 / RTX 3060 12GB', 'AMD', 33800.00, 36000.00, 15, 24,
 'متوفر في فرع وسط البلد', 'Available at Downtown Branch', 'الشحن خلال 24-48 ساعة', 'Delivery in 24-48 hours',
 '/assets/images/pc_tower_airflow_1796341751538.jpg',
 '{"cpu":"AMD Ryzen 5 5600","gpu":"ASUS Dual RTX 3060 12GB","ram":"16GB DDR4 3200MHz","storage":"512GB NVMe SSD","display":"Desktop Tower","weight":"9.1 kg","warranty":"24 Months PC ZONE"}',
 4.75, 47, FALSE, TRUE),

-- Category 3: GPUs (5)
(9, 3, 'PCZ-GPU-009', 'msi-rtx-4060-ventus-2x-8gb', 'كارت شاشة MSI GeForce RTX 4060 VENTUS 2X 8GB OC', 'MSI GeForce RTX 4060 VENTUS 2X 8GB OC', 'MSI', 18900.00, 20200.00, 18, 36,
 'متوفر في فرع وسط البلد', 'Available at Downtown Branch', 'الشحن خلال 24-48 ساعة', 'Delivery in 24-48 hours',
 '/assets/images/gpu_dual_fan_oc_1796341750058.jpg',
 '{"gpu":"RTX 4060 8GB GDDR6","bus":"128-bit PCIe 4.0","tdp":"115W","recommended_psu":"550W","outputs":"3x DisplayPort 1.4a, 1x HDMI 2.1a","warranty":"36 Months Official"}',
 4.80, 56, TRUE, TRUE),

(10, 3, 'PCZ-GPU-010', 'gigabyte-rtx-4070-super-gaming-oc-12gb', 'كارت شاشة Gigabyte RTX 4070 SUPER GAMING OC 12GB', 'Gigabyte GeForce RTX 4070 SUPER GAMING OC 12GB', 'Gigabyte', 39500.00, 41900.00, 9, 36,
 'متوفر في فرع وسط البلد', 'Available at Downtown Branch', 'الشحن خلال 24-48 ساعة', 'Delivery in 24-48 hours',
 '/assets/images/gpu_rtx_flagship_1796339386923.jpg',
 '{"gpu":"RTX 4070 SUPER 12GB GDDR6X","bus":"192-bit PCIe 4.0","tdp":"220W","recommended_psu":"700W","cooling":"WINDFORCE 3X","warranty":"36 Months Gamma"}',
 4.92, 34, TRUE, FALSE),

(11, 3, 'PCZ-GPU-011', 'asus-dual-rtx-3060-12gb-oc', 'كارت شاشة ASUS Dual GeForce RTX 3060 12GB OC', 'ASUS Dual GeForce RTX 3060 V2 OC 12GB', 'ASUS', 15800.00, 16900.00, 20, 36,
 'متوفر في فرع وسط البلد', 'Available at Downtown Branch', 'الشحن خلال 24-48 ساعة', 'Delivery in 24-48 hours',
 '/assets/images/gpu_dual_fan_oc_1796341750058.jpg',
 '{"gpu":"RTX 3060 12GB GDDR6","bus":"192-bit PCIe 4.0","tdp":"170W","recommended_psu":"550W","cooling":"Dual Axial-Tech Fans","warranty":"36 Months Official"}',
 4.74, 71, FALSE, FALSE),

(12, 3, 'PCZ-GPU-012', 'asus-tuf-rtx-4070-ti-super-16gb', 'كارت شاشة ASUS TUF RTX 4070 Ti SUPER 16GB', 'ASUS TUF Gaming GeForce RTX 4070 Ti SUPER 16GB', 'ASUS', 54000.00, NULL, 5, 36,
 'متوفر في فرع وسط البلد', 'Available at Downtown Branch', 'الشحن خلال 24-48 ساعة', 'Delivery in 24-48 hours',
 '/assets/images/gpu_rtx_flagship_1796339386923.jpg',
 '{"gpu":"RTX 4070 Ti SUPER 16GB GDDR6X","bus":"256-bit PCIe 4.0","tdp":"285W","recommended_psu":"750W","cooling":"Triple Axial-Tech","warranty":"36 Months Official"}',
 4.94, 18, TRUE, FALSE),

(13, 3, 'PCZ-GPU-013', 'gigabyte-rx-7800-xt-16gb', 'كارت شاشة Gigabyte Radeon RX 7800 XT 16GB', 'Gigabyte Radeon RX 7800 XT GAMING OC 16GB', 'Gigabyte', 31500.00, 33500.00, 7, 36,
 'متوفر في فرع وسط البلد', 'Available at Downtown Branch', 'الشحن خلال 24-48 ساعة', 'Delivery in 24-48 hours',
 '/assets/images/gpu_rtx_flagship_1796339386923.jpg',
 '{"gpu":"Radeon RX 7800 XT 16GB GDDR6","bus":"256-bit PCIe 4.0","tdp":"263W","recommended_psu":"700W","cooling":"WINDFORCE 3X","warranty":"36 Months Official"}',
 4.81, 22, FALSE, FALSE),

-- Category 4: CPUs (5)
(14, 4, 'PCZ-CPU-014', 'amd-ryzen-5-5600', 'بروسيسور AMD Ryzen 5 5600 (AM4)', 'AMD Ryzen 5 5600 (6-Core / 12-Thread)', 'AMD', 6850.00, 7300.00, 25, 36,
 'متوفر في فرع وسط البلد', 'Available at Downtown Branch', 'الشحن خلال 24-48 ساعة', 'Delivery in 24-48 hours',
 '/assets/images/cpu_processor_chip_1796339388774.jpg',
 '{"cpu":"6 Cores / 12 Threads up to 4.4GHz","socket":"AM4","tdp":"65W","cache":"35MB L2+L3","cooler":"Wraith Stealth Included","warranty":"36 Months"}',
 4.88, 94, TRUE, TRUE),

(15, 4, 'PCZ-CPU-015', 'intel-core-i5-12400f', 'بروسيسور Intel Core i5-12400F (LGA1700)', 'Intel Core i5-12400F (6-Core / 12-Thread)', 'Intel', 6950.00, 7500.00, 22, 36,
 'متوفر في فرع وسط البلد', 'Available at Downtown Branch', 'الشحن خلال 24-48 ساعة', 'Delivery in 24-48 hours',
 '/assets/images/cpu_processor_chip_1796339388774.jpg',
 '{"cpu":"6 P-Cores / 12 Threads up to 4.4GHz","socket":"LGA1700","tdp":"65W","ram_support":"DDR4 / DDR5","warranty":"36 Months"}',
 4.86, 88, TRUE, FALSE),

(16, 4, 'PCZ-CPU-016', 'amd-ryzen-7-7800x3d', 'بروسيسور AMD Ryzen 7 7800X3D (AM5)', 'AMD Ryzen 7 7800X3D (8-Core 3D V-Cache)', 'AMD', 24500.00, 25900.00, 11, 36,
 'متوفر في فرع وسط البلد', 'Available at Downtown Branch', 'الشحن خلال 24-48 ساعة', 'Delivery in 24-48 hours',
 '/assets/images/cpu_processor_chip_1796339388774.jpg',
 '{"cpu":"8 Cores / 16 Threads up to 5.0GHz","socket":"AM5","tdp":"120W","cache":"104MB Total Cache","ram_support":"DDR5 Only","warranty":"36 Months"}',
 4.98, 63, TRUE, FALSE),

(17, 4, 'PCZ-CPU-017', 'intel-core-i5-14400f', 'بروسيسور Intel Core i5-14400F (LGA1700)', 'Intel Core i5-14400F (10-Core / 16-Thread)', 'Intel', 10800.00, NULL, 16, 36,
 'متوفر في فرع وسط البلد', 'Available at Downtown Branch', 'الشحن خلال 24-48 ساعة', 'Delivery in 24-48 hours',
 '/assets/images/cpu_processor_chip_1796339388774.jpg',
 '{"cpu":"10 Cores (6P+4E) / 16 Threads","socket":"LGA1700","tdp":"65W","ram_support":"DDR4 / DDR5","warranty":"36 Months"}',
 4.77, 27, FALSE, FALSE),

(18, 4, 'PCZ-CPU-018', 'intel-core-i7-14700k', 'بروسيسور Intel Core i7-14700K (LGA1700)', 'Intel Core i7-14700K (20-Core / 28-Thread)', 'Intel', 22900.00, 24200.00, 9, 36,
 'متوفر في فرع وسط البلد', 'Available at Downtown Branch', 'الشحن خلال 24-48 ساعة', 'Delivery in 24-48 hours',
 '/assets/images/cpu_processor_chip_1796339388774.jpg',
 '{"cpu":"20 Cores (8P+12E) up to 5.6GHz","socket":"LGA1700","tdp":"125W","ram_support":"DDR4 / DDR5","warranty":"36 Months"}',
 4.90, 35, FALSE, FALSE),

-- Category 5: Motherboards (4)
(19, 5, 'PCZ-MB-019', 'msi-b550m-pro-vdh-wifi', 'ماذربورد MSI B550M PRO-VDH WIFI (AM4 / DDR4)', 'MSI B550M PRO-VDH WIFI (AM4 / DDR4)', 'MSI', 6400.00, NULL, 16, 36,
 'متوفر في فرع وسط البلد', 'Available at Downtown Branch', 'الشحن خلال 24-48 ساعة', 'Delivery in 24-48 hours',
 '/assets/images/motherboard_atx_pro_1796341750480.jpg',
 '{"socket":"AM4","ram_type":"DDR4 (4x DIMM)","form_factor":"Micro-ATX","m2_slots":"2x M.2","wifi":"Wi-Fi AC + Bluetooth","warranty":"36 Months"}',
 4.76, 44, FALSE, FALSE),

(20, 5, 'PCZ-MB-020', 'gigabyte-b760m-ds3h-ddr4', 'ماذربورد Gigabyte B760M DS3H DDR4 (LGA1700)', 'Gigabyte B760M DS3H DDR4 (LGA1700)', 'Gigabyte', 6900.00, 7350.00, 19, 36,
 'متوفر في فرع وسط البلد', 'Available at Downtown Branch', 'الشحن خلال 24-48 ساعة', 'Delivery in 24-48 hours',
 '/assets/images/motherboard_atx_pro_1796341750480.jpg',
 '{"socket":"LGA1700","ram_type":"DDR4 (4x DIMM)","form_factor":"Micro-ATX","m2_slots":"2x PCIe 4.0 M.2","lan":"2.5GbE LAN","warranty":"36 Months"}',
 4.72, 31, FALSE, FALSE),

(21, 5, 'PCZ-MB-021', 'asus-tuf-b650-plus-wifi', 'ماذربورد ASUS TUF GAMING B650-PLUS WIFI (AM5 / DDR5)', 'ASUS TUF GAMING B650-PLUS WIFI (AM5 / DDR5)', 'ASUS', 12800.00, 13600.00, 11, 36,
 'متوفر في فرع وسط البلد', 'Available at Downtown Branch', 'الشحن خلال 24-48 ساعة', 'Delivery in 24-48 hours',
 '/assets/images/motherboard_atx_pro_1796341750480.jpg',
 '{"socket":"AM5","ram_type":"DDR5 (4x DIMM)","form_factor":"ATX","m2_slots":"3x M.2 (1x PCIe 5.0)","wifi":"Wi-Fi 6 + 2.5Gb LAN","warranty":"36 Months"}',
 4.89, 39, TRUE, FALSE),

(22, 5, 'PCZ-MB-022', 'msi-pro-z790-p-wifi-ddr5', 'ماذربورد MSI PRO Z790-P WIFI DDR5 (LGA1700)', 'MSI PRO Z790-P WIFI DDR5 (LGA1700)', 'MSI', 13500.00, NULL, 8, 36,
 'متوفر في فرع وسط البلد', 'Available at Downtown Branch', 'الشحن خلال 24-48 ساعة', 'Delivery in 24-48 hours',
 '/assets/images/motherboard_atx_pro_1796341750480.jpg',
 '{"socket":"LGA1700","ram_type":"DDR5 (4x DIMM)","form_factor":"ATX","m2_slots":"4x PCIe 4.0 M.2","wifi":"Wi-Fi 6E + 2.5Gb LAN","warranty":"36 Months"}',
 4.84, 24, FALSE, FALSE),

-- Category 6: RAM (3)
(23, 6, 'PCZ-RAM-023', 'corsair-vengeance-lpx-16gb-ddr4-3200', 'رامات كورسير Vengeance LPX 16GB (2x8GB) DDR4 3200MHz', 'Corsair Vengeance LPX 16GB (2x8GB) DDR4 3200MHz', 'Gigabyte', 2650.00, 2900.00, 35, 60,
 'متوفر في فرع وسط البلد', 'Available at Downtown Branch', 'الشحن خلال 24-48 ساعة', 'Delivery in 24-48 hours',
 '/assets/images/ram_ddr5_ssd_kit_1796341751122.jpg',
 '{"ram":"16GB (2x8GB) DDR4","speed":"3200MHz CL16","voltage":"1.35V","warranty":"Lifetime Limited"}',
 4.83, 112, FALSE, TRUE),

(24, 6, 'PCZ-RAM-024', 'kingston-fury-beast-32gb-ddr5-6000', 'رامات كينجستون FURY Beast 32GB (2x16GB) DDR5 6000MHz', 'Kingston FURY Beast 32GB (2x16GB) DDR5 6000MHz', 'ASUS', 6800.00, 7250.00, 24, 60,
 'متوفر في فرع وسط البلد', 'Available at Downtown Branch', 'الشحن خلال 24-48 ساعة', 'Delivery in 24-48 hours',
 '/assets/images/ram_ddr5_ssd_kit_1796341751122.jpg',
 '{"ram":"32GB (2x16GB) DDR5","speed":"6000MHz CL30 EXPO/XMP","voltage":"1.35V","warranty":"Lifetime Limited"}',
 4.91, 48, TRUE, FALSE),

(25, 6, 'PCZ-RAM-025', 'gskill-trident-z5-neo-32gb-ddr5-6000', 'رامات G.Skill Trident Z5 Neo RGB 32GB DDR5 6000MHz', 'G.Skill Trident Z5 Neo RGB 32GB (2x16GB) DDR5 6000MHz', 'AMD', 7600.00, NULL, 14, 60,
 'متوفر في فرع وسط البلد', 'Available at Downtown Branch', 'الشحن خلال 24-48 ساعة', 'Delivery in 24-48 hours',
 '/assets/images/ram_ddr5_ssd_kit_1796341751122.jpg',
 '{"ram":"32GB (2x16GB) DDR5","speed":"6000MHz CL30 AMD EXPO","lighting":"Addressable RGB","warranty":"Lifetime Limited"}',
 4.93, 29, FALSE, FALSE),

-- Category 7: Storage (3)
(26, 7, 'PCZ-SSD-026', 'kingston-nv2-1tb-nvme-gen4', 'هارد SSD كينجستون NV2 1TB NVMe PCIe 4.0', 'Kingston NV2 1TB PCIe 4.0 NVMe M.2 SSD', 'MSI', 3450.00, 3800.00, 40, 36,
 'متوفر في فرع وسط البلد', 'Available at Downtown Branch', 'الشحن خلال 24-48 ساعة', 'Delivery in 24-48 hours',
 '/assets/images/ram_ddr5_ssd_kit_1796341751122.jpg',
 '{"storage":"1TB M.2 2280 NVMe","interface":"PCIe 4.0 x4","read_speed":"3500 MB/s","write_speed":"2100 MB/s","warranty":"36 Months"}',
 4.70, 105, FALSE, FALSE),

(27, 7, 'PCZ-SSD-027', 'samsung-990-pro-1tb-nvme-gen4', 'هارد SSD سامسونج 990 PRO 1TB NVMe Gen4', 'Samsung 990 PRO 1TB PCIe 4.0 NVMe M.2 SSD', 'ASUS', 5900.00, 6400.00, 18, 60,
 'متوفر في فرع وسط البلد', 'Available at Downtown Branch', 'الشحن خلال 24-48 ساعة', 'Delivery in 24-48 hours',
 '/assets/images/ram_ddr5_ssd_kit_1796341751122.jpg',
 '{"storage":"1TB M.2 2280 NVMe","interface":"PCIe 4.0 x4","read_speed":"7450 MB/s","write_speed":"6900 MB/s","warranty":"60 Months"}',
 4.96, 62, TRUE, FALSE),

(28, 7, 'PCZ-HDD-028', 'wd-blue-2tb-7200rpm-hdd', 'هارد ويسترن ديجيتال Blue 2TB 7200RPM SATA', 'Western Digital Blue 2TB 7200RPM SATA HDD', 'Gigabyte', 3600.00, NULL, 25, 24,
 'متوفر في فرع وسط البلد', 'Available at Downtown Branch', 'الشحن خلال 24-48 ساعة', 'Delivery in 24-48 hours',
 '/assets/images/ram_ddr5_ssd_kit_1796341751122.jpg',
 '{"storage":"2TB 3.5-inch SATA III","rpm":"7200 RPM","cache":"256MB","warranty":"24 Months"}',
 4.62, 41, FALSE, FALSE),

-- Category 8: Power Supplies (3)
(29, 8, 'PCZ-PSU-029', 'corsair-cx650-650w-bronze', 'باور سبلاي Corsair CX650 650W 80+ Bronze', 'Corsair CX650 650W 80+ Bronze PSU', 'Gigabyte', 3850.00, 4150.00, 22, 36,
 'متوفر في فرع وسط البلد', 'Available at Downtown Branch', 'الشحن خلال 24-48 ساعة', 'Delivery in 24-48 hours',
 '/assets/images/psu_modular_gold_1796341751127.jpg',
 '{"wattage":"650W Continuous","efficiency":"80+ Bronze","fan":"120mm Low-Noise","warranty":"36 Months"}',
 4.78, 53, FALSE, FALSE),

(30, 8, 'PCZ-PSU-030', 'msi-mag-a750gl-750w-gold-pcie5', 'باور سبلاي MSI MAG A750GL PCIE5 750W 80+ Gold', 'MSI MAG A750GL PCIE5 750W 80+ Gold Modular PSU', 'MSI', 6200.00, 6700.00, 15, 60,
 'متوفر في فرع وسط البلد', 'Available at Downtown Branch', 'الشحن خلال 24-48 ساعة', 'Delivery in 24-48 hours',
 '/assets/images/psu_modular_gold_1796341751127.jpg',
 '{"wattage":"750W ATX 3.0 / PCIe 5.0","efficiency":"80+ Gold Fully Modular","connector":"Native 12VHPWR","warranty":"60 Months"}',
 4.91, 37, TRUE, FALSE),

(31, 8, 'PCZ-PSU-031', 'gigabyte-ud850gm-850w-gold', 'باور سبلاي Gigabyte UD850GM 850W 80+ Gold', 'Gigabyte UD850GM 850W 80+ Gold Modular PSU', 'Gigabyte', 6950.00, NULL, 10, 60,
 'متوفر في فرع وسط البلد', 'Available at Downtown Branch', 'الشحن خلال 24-48 ساعة', 'Delivery in 24-48 hours',
 '/assets/images/psu_modular_gold_1796341751127.jpg',
 '{"wattage":"850W ATX 3.0","efficiency":"80+ Gold Fully Modular","protection":"OVP/OPP/SCP/UVP","warranty":"60 Months"}',
 4.82, 21, FALSE, FALSE),

-- Category 9: Cases & Coolers (3)
(32, 9, 'PCZ-CAS-032', 'lian-li-lancool-216-mesh-atx', 'كيسة Lian Li Lancool 216 Mesh Airflow ATX', 'Lian Li Lancool 216 Mesh ATX Airflow Case', 'ASUS', 5800.00, 6200.00, 12, 24,
 'متوفر في فرع وسط البلد', 'Available at Downtown Branch', 'الشحن خلال 24-48 ساعة', 'Delivery in 24-48 hours',
 '/assets/images/pc_tower_airflow_1796341751538.jpg',
 '{"form_factor":"Mid-Tower ATX / E-ATX","fans":"2x 160mm Front + 1x 140mm Rear","max_gpu":"392mm","radiator":"Up to 360mm Top","warranty":"24 Months"}',
 4.94, 49, TRUE, FALSE),

(33, 9, 'PCZ-CAS-033', 'nzxt-h5-flow-compact-atx', 'كيسة NZXT H5 Flow Compact Mid-Tower', 'NZXT H5 Flow Compact Mid-Tower Case', 'MSI', 5200.00, NULL, 14, 24,
 'متوفر في فرع وسط البلد', 'Available at Downtown Branch', 'الشحن خلال 24-48 ساعة', 'Delivery in 24-48 hours',
 '/assets/images/pc_tower_airflow_1796341751538.jpg',
 '{"form_factor":"Mid-Tower ATX","fans":"1x 120mm Angled GPU Fan + 1x 120mm Rear","max_gpu":"365mm","warranty":"24 Months"}',
 4.80, 33, FALSE, FALSE),

(34, 9, 'PCZ-CLR-034', 'deepcool-ak620-dual-tower-cooler', 'مبرد معالج DeepCool AK620 Dual Tower Air Cooler', 'DeepCool AK620 Dual Tower CPU Air Cooler', 'ASUS', 3400.00, 3750.00, 20, 24,
 'متوفر في فرع وسط البلد', 'Available at Downtown Branch', 'الشحن خلال 24-48 ساعة', 'Delivery in 24-48 hours',
 '/assets/images/pc_tower_airflow_1796341751538.jpg',
 '{"type":"Dual Tower 6-Heatpipe Air Cooler","tdp_capacity":"260W","sockets":"AM4 / AM5 / LGA1700","fans":"2x 120mm FDB PWM","warranty":"24 Months"}',
 4.89, 58, FALSE, FALSE),

-- Category 10: Monitors (3)
(35, 10, 'PCZ-MON-035', 'asus-tuf-vg27aq-27-165hz-ips', 'شاشة ASUS TUF Gaming VG27AQ 27 بوصة QHD 165Hz IPS', 'ASUS TUF Gaming VG27AQ 27" QHD 165Hz IPS Monitor', 'ASUS', 15900.00, 17200.00, 11, 36,
 'متوفر في فرع وسط البلد', 'Available at Downtown Branch', 'الشحن خلال 24-48 ساعة', 'Delivery in 24-48 hours',
 '/assets/images/monitor_gaming_ultrawide_1796339388764.jpg',
 '{"display":"27\" 2560x1440 QHD IPS","refresh_rate":"165Hz","response_time":"1ms MPRT ELMB Sync","sync":"G-SYNC Compatible","warranty":"36 Months"}',
 4.88, 67, TRUE, TRUE),

(36, 10, 'PCZ-MON-036', 'msi-g244f-e2-24-180hz-ips', 'شاشة MSI G244F E2 24 بوصة FHD 180Hz Rapid IPS', 'MSI G244F E2 24" FHD 180Hz Rapid IPS Monitor', 'MSI', 8400.00, 9100.00, 18, 36,
 'متوفر في فرع وسط البلد', 'Available at Downtown Branch', 'الشحن خلال 24-48 ساعة', 'Delivery in 24-48 hours',
 '/assets/images/monitor_gaming_ultrawide_1796339388764.jpg',
 '{"display":"23.8\" 1920x1080 FHD Rapid IPS","refresh_rate":"180Hz","response_time":"1ms GTG","color":"118% sRGB","warranty":"36 Months"}',
 4.79, 44, FALSE, FALSE),

(37, 10, 'PCZ-MON-037', 'gigabyte-m27q-27-170hz-kvm-ips', 'شاشة Gigabyte M27Q 27 بوصة QHD 170Hz KVM IPS', 'Gigabyte M27Q 27" QHD 170Hz KVM Gaming Monitor', 'Gigabyte', 16500.00, NULL, 9, 36,
 'متوفر في فرع وسط البلد', 'Available at Downtown Branch', 'الشحن خلال 24-48 ساعة', 'Delivery in 24-48 hours',
 '/assets/images/monitor_gaming_ultrawide_1796339388764.jpg',
 '{"display":"27\" 2560x1440 QHD SS IPS","refresh_rate":"170Hz","response_time":"0.5ms MPRT","extra":"Built-in KVM Switch + USB-C","warranty":"36 Months"}',
 4.90, 39, FALSE, FALSE),

-- Category 11: Peripherals (3)
(38, 11, 'PCZ-PER-038', 'razer-blackwidow-v3-mechanical', 'كيبورد Razer BlackWidow V3 ميكانيكال RGB', 'Razer BlackWidow V3 Mechanical Gaming Keyboard', 'Razer', 5400.00, 5950.00, 20, 24,
 'متوفر في فرع وسط البلد', 'Available at Downtown Branch', 'الشحن خلال 24-48 ساعة', 'Delivery in 24-48 hours',
 '/assets/images/peripherals_mech_setup_1796339389027.jpg',
 '{"switches":"Razer Green Tactile Mechanical","lighting":"Razer Chroma RGB","frame":"Aluminum Top Plate + Wrist Rest","warranty":"24 Months"}',
 4.77, 52, FALSE, FALSE),

(39, 11, 'PCZ-PER-039', 'logitech-g-pro-x-superlight-wireless', 'ماوس Logitech G Pro X Superlight لاسلكي للجيمنج', 'Logitech G Pro X Superlight Wireless Gaming Mouse', 'Logitech', 6900.00, 7400.00, 16, 24,
 'متوفر في فرع وسط البلد', 'Available at Downtown Branch', 'الشحن خلال 24-48 ساعة', 'Delivery in 24-48 hours',
 '/assets/images/peripherals_mech_setup_1796339389027.jpg',
 '{"sensor":"HERO 25K (25,600 DPI)","weight":"63g Ultralight","wireless":"LIGHTSPEED 1ms","battery":"70 Hours","warranty":"24 Months"}',
 4.95, 81, TRUE, FALSE),

(40, 11, 'PCZ-PER-040', 'logitech-g-pro-x-gaming-headset', 'سماعة Logitech G Pro X احترافية للألعاب والبث', 'Logitech G Pro X Gaming Headset with Blue VO!CE', 'Logitech', 5800.00, NULL, 15, 24,
 'متوفر في فرع وسط البلد', 'Available at Downtown Branch', 'الشحن خلال 24-48 ساعة', 'Delivery in 24-48 hours',
 '/assets/images/peripherals_mech_setup_1796339389027.jpg',
 '{"drivers":"PRO-G 50mm","microphone":"Detachable Blue VO!CE Mic","surround":"DTS Headphone:X 2.0","weight":"320g","warranty":"24 Months"}',
 4.84, 46, FALSE, FALSE)
ON CONFLICT (id) DO NOTHING;

SELECT setval('products_id_seq', COALESCE((SELECT MAX(id) FROM products), 1));

-- 3. Insert PC Parts Metadata for Interactive PC Builder Compatibility Engine
INSERT INTO pc_parts (product_id, part_type, socket, ram_type, wattage, form_factor, max_gpu_length_mm, capacity_gb) VALUES
-- CPUs
(14, 'cpu', 'AM4', 'DDR4', 65, NULL, NULL, NULL),
(15, 'cpu', 'LGA1700', NULL, 65, NULL, NULL, NULL),
(16, 'cpu', 'AM5', 'DDR5', 120, NULL, NULL, NULL),
(17, 'cpu', 'LGA1700', NULL, 65, NULL, NULL, NULL),
(18, 'cpu', 'LGA1700', NULL, 125, NULL, NULL, NULL),
-- Motherboards
(19, 'motherboard', 'AM4', 'DDR4', 45, 'mATX', NULL, NULL),
(20, 'motherboard', 'LGA1700', 'DDR4', 45, 'mATX', NULL, NULL),
(21, 'motherboard', 'AM5', 'DDR5', 55, 'ATX', NULL, NULL),
(22, 'motherboard', 'LGA1700', 'DDR5', 60, 'ATX', NULL, NULL),
-- GPUs
(9, 'gpu', NULL, NULL, 115, NULL, 242, 8),
(10, 'gpu', NULL, NULL, 220, NULL, 302, 12),
(11, 'gpu', NULL, NULL, 170, NULL, 200, 12),
(12, 'gpu', NULL, NULL, 285, NULL, 305, 16),
(13, 'gpu', NULL, NULL, 263, NULL, 302, 16),
-- RAM
(23, 'ram', NULL, 'DDR4', 10, NULL, NULL, 16),
(24, 'ram', NULL, 'DDR5', 12, NULL, NULL, 32),
(25, 'ram', NULL, 'DDR5', 14, NULL, NULL, 32),
-- SSD / Storage
(26, 'ssd', NULL, NULL, 8, 'M.2', NULL, 1000),
(27, 'ssd', NULL, NULL, 10, 'M.2', NULL, 1000),
(28, 'ssd', NULL, NULL, 12, '3.5-inch', NULL, 2000),
-- PSUs (wattage stores rated PSU output wattage)
(29, 'psu', NULL, NULL, 650, 'ATX', NULL, NULL),
(30, 'psu', NULL, NULL, 750, 'ATX', NULL, NULL),
(31, 'psu', NULL, NULL, 850, 'ATX', NULL, NULL),
-- Cases
(32, 'case', NULL, NULL, 15, 'ATX', 392, NULL),
(33, 'case', NULL, NULL, 10, 'ATX', 365, NULL),
-- Coolers
(34, 'cooler', NULL, NULL, 10, 'Tower', NULL, NULL),
-- Monitors
(35, 'monitor', NULL, NULL, 0, '27-inch', NULL, NULL),
(36, 'monitor', NULL, NULL, 0, '24-inch', NULL, NULL),
(37, 'monitor', NULL, NULL, 0, '27-inch', NULL, NULL)
ON CONFLICT (product_id) DO NOTHING;

-- 4. Insert Benchmark Scores (0 - 100) for all 40 Products
INSERT INTO product_benchmarks (product_id, gaming_score, productivity_score, rendering_score) VALUES
(1, 86, 88, 84),
(2, 68, 72, 62),
(3, 82, 80, 77),
(4, 91, 86, 87),
(5, 97, 92, 90),
(6, 79, 76, 70),
(7, 98, 99, 98),
(8, 72, 70, 64),
(9, 76, 74, 68),
(10, 93, 88, 91),
(11, 69, 68, 65),
(12, 97, 94, 96),
(13, 90, 82, 79),
(14, 72, 71, 64),
(15, 74, 73, 66),
(16, 98, 85, 82),
(17, 81, 83, 77),
(18, 93, 96, 95),
(19, 74, 75, 70),
(20, 76, 77, 72),
(21, 90, 89, 88),
(22, 91, 93, 92),
(23, 70, 72, 65),
(24, 91, 92, 90),
(25, 93, 93, 91),
(26, 74, 76, 71),
(27, 94, 96, 95),
(28, 38, 62, 55),
(29, 70, 72, 68),
(30, 89, 88, 88),
(31, 94, 93, 94),
(32, 90, 86, 86),
(33, 84, 82, 80),
(34, 88, 90, 91),
(35, 92, 89, 88),
(36, 83, 76, 70),
(37, 93, 92, 90),
(38, 86, 82, 75),
(39, 96, 84, 78),
(40, 89, 85, 80)
ON CONFLICT (product_id) DO NOTHING;

-- 5. Initial Full Admin Account (bcrypt 10-round hash — override/rotate via ADMIN_EMAIL & ADMIN_PASSWORD in .env)
INSERT INTO users (full_name, email, password_hash, role, is_active) VALUES
('Yousef Tawfik', 'youseftawfi454@gmail.com', '$2b$10$e3fQii1ULNeeqxdcmcjoQu3RP8TjAICqqnIkT5FteeXNA17666bw.', 'full_admin', TRUE)
ON CONFLICT (email) DO NOTHING;

COMMIT;
