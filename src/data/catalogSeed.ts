import type { Category, Governorate, PcPart, Product } from '../types';

export const IMG_HERO_RIG = '/src/assets/images/hero_custom_pc_rig_1796339387615.jpg';
export const IMG_TOWER_AIRFLOW = '/src/assets/images/pc_tower_airflow_1796341751538.jpg';
export const IMG_GPU = '/src/assets/images/gpu_rtx_flagship_1796339386923.jpg';
export const IMG_GPU_DUAL = '/src/assets/images/gpu_dual_fan_oc_1796341750058.jpg';
export const IMG_LAPTOP = '/src/assets/images/laptop_gaming_pro_1796339388716.jpg';
export const IMG_LAPTOP_SLEEK = '/src/assets/images/laptop_sleek_gaming_1796341750154.jpg';
export const IMG_CPU = '/src/assets/images/cpu_processor_chip_1796339388774.jpg';
export const IMG_MOTHERBOARD = '/src/assets/images/motherboard_atx_pro_1796341750480.jpg';
export const IMG_RAM_SSD = '/src/assets/images/ram_ddr5_ssd_kit_1796341751122.jpg';
export const IMG_PSU = '/src/assets/images/psu_modular_gold_1796341751127.jpg';
export const IMG_MONITOR = '/src/assets/images/monitor_gaming_ultrawide_1796339388764.jpg';
export const IMG_PERIPHERALS = '/src/assets/images/peripherals_mech_setup_1796339389027.jpg';

export const EGYPT_GOVERNORATES: Governorate[] = [
  { id: 'cairo', name_ar: 'القاهرة', name_en: 'Cairo', shipping_egp: 75 },
  { id: 'giza', name_ar: 'الجيزة', name_en: 'Giza', shipping_egp: 75 },
  { id: 'alexandria', name_ar: 'الإسكندرية', name_en: 'Alexandria', shipping_egp: 95 },
  { id: 'qalyubia', name_ar: 'القليوبية', name_en: 'Qalyubia', shipping_egp: 85 },
  { id: 'dakahlia', name_ar: 'الدقهلية', name_en: 'Dakahlia', shipping_egp: 110 },
  { id: 'sharqia', name_ar: 'الشرقية', name_en: 'Sharqia', shipping_egp: 110 },
  { id: 'gharbia', name_ar: 'الغربية', name_en: 'Gharbia', shipping_egp: 110 },
  { id: 'monufia', name_ar: 'المنوفية', name_en: 'Monufia', shipping_egp: 105 },
  { id: 'beheira', name_ar: 'البحيرة', name_en: 'Beheira', shipping_egp: 115 },
  { id: 'kafr-el-sheikh', name_ar: 'كفر الشيخ', name_en: 'Kafr El Sheikh', shipping_egp: 115 },
  { id: 'damietta', name_ar: 'دمياط', name_en: 'Damietta', shipping_egp: 115 },
  { id: 'port-said', name_ar: 'بورسعيد', name_en: 'Port Said', shipping_egp: 115 },
  { id: 'ismailia', name_ar: 'الإسماعيلية', name_en: 'Ismailia', shipping_egp: 110 },
  { id: 'suez', name_ar: 'السويس', name_en: 'Suez', shipping_egp: 110 },
  { id: 'fayoum', name_ar: 'الفيوم', name_en: 'Fayoum', shipping_egp: 120 },
  { id: 'beni-suef', name_ar: 'بني سويف', name_en: 'Beni Suef', shipping_egp: 125 },
  { id: 'minya', name_ar: 'المنيا', name_en: 'Minya', shipping_egp: 135 },
  { id: 'asyut', name_ar: 'أسيوط', name_en: 'Asyut', shipping_egp: 145 },
  { id: 'sohag', name_ar: 'سوهاج', name_en: 'Sohag', shipping_egp: 150 },
  { id: 'qena', name_ar: 'قنا', name_en: 'Qena', shipping_egp: 160 },
  { id: 'luxor', name_ar: 'الأقصر', name_en: 'Luxor', shipping_egp: 165 },
  { id: 'aswan', name_ar: 'أسوان', name_en: 'Aswan', shipping_egp: 180 },
  { id: 'red-sea', name_ar: 'البحر الأحمر', name_en: 'Red Sea', shipping_egp: 175 },
  { id: 'matrouh', name_ar: 'مطروح', name_en: 'Matrouh', shipping_egp: 170 },
  { id: 'north-sinai', name_ar: 'شمال سيناء', name_en: 'North Sinai', shipping_egp: 185 },
  { id: 'south-sinai', name_ar: 'جنوب سيناء', name_en: 'South Sinai', shipping_egp: 185 },
  { id: 'new-valley', name_ar: 'الوادي الجديد', name_en: 'New Valley', shipping_egp: 195 },
];

export const SEED_CATEGORIES: Category[] = [
  { id: 1, slug: 'laptops', name_ar: 'لابتوبات', name_en: 'Laptops', icon_name: 'laptop', sort_order: 1 },
  { id: 2, slug: 'prebuilt-pcs', name_ar: 'تجميعات جاهزة', name_en: 'Pre-built PCs', icon_name: 'pc-case', sort_order: 2 },
  { id: 3, slug: 'gpus', name_ar: 'كروت شاشة', name_en: 'Graphics Cards', icon_name: 'gpu', sort_order: 3 },
  { id: 4, slug: 'cpus', name_ar: 'بروسيسورات', name_en: 'Processors', icon_name: 'cpu', sort_order: 4 },
  { id: 5, slug: 'motherboards', name_ar: 'ماذربورد', name_en: 'Motherboards', icon_name: 'circuit-board', sort_order: 5 },
  { id: 6, slug: 'ram', name_ar: 'رامات', name_en: 'RAM / Memory', icon_name: 'memory-stick', sort_order: 6 },
  { id: 7, slug: 'storage', name_ar: 'هاردات', name_en: 'Storage', icon_name: 'hard-drive', sort_order: 7 },
  { id: 8, slug: 'psu', name_ar: 'باور', name_en: 'Power Supplies', icon_name: 'zap', sort_order: 8 },
  { id: 9, slug: 'cases', name_ar: 'كيسات', name_en: 'PC Cases', icon_name: 'box', sort_order: 9 },
  { id: 10, slug: 'monitors', name_ar: 'شاشات', name_en: 'Monitors', icon_name: 'monitor', sort_order: 10 },
  { id: 11, slug: 'peripherals', name_ar: 'كيبورد وماوس وسماعات', name_en: 'Keyboards, Mice & Headsets', icon_name: 'keyboard', sort_order: 11 },
];

type RawSeed = [
  number, number, string, string, string, string, string, number, number | null, number, number, string, Record<string, string>, number, number, boolean, boolean, number, number, number
];

const RAW_PRODUCTS: RawSeed[] = [
  [1, 1, 'PCZ-LPT-001', 'lenovo-legion-5-pro-16-rtx4060', 'لابتوب لينوفو Legion 5 Pro 16 — i7-14700HX / RTX 4060', 'Lenovo Legion 5 Pro 16 — i7-14700HX / RTX 4060', 'Lenovo', 78500, 82900, 8, 24, IMG_LAPTOP, { cpu: 'Intel Core i7-14700HX', gpu: 'NVIDIA RTX 4060 8GB 140W', ram: '16GB DDR5 5600MHz', storage: '1TB NVMe Gen4 SSD', display: '16" WQXGA 240Hz IPS', weight: '2.5 kg', warranty: '24 Months Official' }, 4.9, 42, true, true, 86, 88, 84],
  [2, 1, 'PCZ-LPT-002', 'hp-victus-15-rtx4050', 'لابتوب اتش بي Victus 15 — i5-13420H / RTX 4050', 'HP Victus 15 — i5-13420H / RTX 4050', 'HP', 43900, 46500, 14, 12, IMG_LAPTOP_SLEEK, { cpu: 'Intel Core i5-13420H', gpu: 'NVIDIA RTX 4050 6GB', ram: '16GB DDR4 3200MHz', storage: '512GB NVMe SSD', display: '15.6" FHD 144Hz IPS', weight: '2.29 kg', warranty: '12 Months Official' }, 4.65, 38, true, false, 68, 72, 62],
  [3, 1, 'PCZ-LPT-003', 'asus-tuf-gaming-a15-rtx4060', 'لابتوب أسوس TUF Gaming A15 — Ryzen 7 / RTX 4060', 'ASUS TUF Gaming A15 — Ryzen 7 / RTX 4060', 'ASUS', 61500, 64900, 10, 24, IMG_LAPTOP, { cpu: 'AMD Ryzen 7 7735HS', gpu: 'NVIDIA RTX 4060 8GB 140W', ram: '16GB DDR5 4800MHz', storage: '1TB NVMe SSD', display: '15.6" FHD 144Hz IPS', weight: '2.20 kg', warranty: '24 Months ASUS Egypt' }, 4.82, 51, true, false, 82, 80, 77],
  [4, 1, 'PCZ-LPT-004', 'msi-katana-15-rtx4070', 'لابتوب ام اس اي Katana 15 — i7-13620H / RTX 4070', 'MSI Katana 15 — i7-13620H / RTX 4070', 'MSI', 84000, null, 5, 24, IMG_LAPTOP_SLEEK, { cpu: 'Intel Core i7-13620H', gpu: 'NVIDIA RTX 4070 8GB', ram: '16GB DDR5 5200MHz', storage: '1TB NVMe Gen4 SSD', display: '15.6" QHD 165Hz', weight: '2.25 kg', warranty: '24 Months Official' }, 4.78, 19, false, false, 91, 86, 87],

  [5, 2, 'PCZ-RIG-005', 'pczone-titan-7800x3d-rtx4070super', 'تجميعة PC ZONE Titan — Ryzen 7 7800X3D / RTX 4070 Super', 'PC ZONE Titan Build — Ryzen 7 7800X3D / RTX 4070 Super', 'ASUS', 96500, 102000, 6, 36, IMG_HERO_RIG, { cpu: 'AMD Ryzen 7 7800X3D', gpu: 'Gigabyte RTX 4070 Super 12GB', ram: '32GB DDR5 6000MHz', storage: '1TB Samsung 990 PRO NVMe', display: 'Desktop Tower', weight: '11.4 kg', warranty: '36 Months PC ZONE' }, 4.96, 29, true, true, 97, 92, 90],
  [6, 2, 'PCZ-RIG-006', 'pczone-cairo-12400f-rtx4060', 'تجميعة PC ZONE Cairo 1080p — i5-12400F / RTX 4060', 'PC ZONE Cairo 1080p Rig — i5-12400F / RTX 4060', 'MSI', 42500, 44900, 12, 24, IMG_TOWER_AIRFLOW, { cpu: 'Intel Core i5-12400F', gpu: 'MSI RTX 4060 8GB OC', ram: '16GB DDR4 3200MHz', storage: '1TB NVMe Gen4 SSD', display: 'Desktop Tower', weight: '9.8 kg', warranty: '24 Months PC ZONE' }, 4.85, 64, true, false, 79, 76, 70],
  [7, 2, 'PCZ-RIG-007', 'pczone-creator-workstation-14700k', 'تجميعة المونتاج والرندر — i7-14700K / RTX 4070 Ti Super', 'PC ZONE Creator Workstation — i7-14700K / RTX 4070 Ti Super', 'Gigabyte', 132000, null, 4, 36, IMG_HERO_RIG, { cpu: 'Intel Core i7-14700K', gpu: 'ASUS TUF RTX 4070 Ti Super 16GB', ram: '64GB DDR5 6000MHz', storage: '2TB NVMe Gen4 SSD', display: 'Workstation Tower', weight: '13.2 kg', warranty: '36 Months Official' }, 4.95, 15, false, false, 98, 99, 98],
  [8, 2, 'PCZ-RIG-008', 'pczone-esports-ryzen5600-rtx3060', 'تجميعة الرياضات الإلكترونية — Ryzen 5 5600 / RTX 3060 12GB', 'PC ZONE Esports Rig — Ryzen 5 5600 / RTX 3060 12GB', 'AMD', 33800, 36000, 15, 24, IMG_TOWER_AIRFLOW, { cpu: 'AMD Ryzen 5 5600', gpu: 'ASUS Dual RTX 3060 12GB', ram: '16GB DDR4 3200MHz', storage: '512GB NVMe SSD', display: 'Desktop Tower', weight: '9.1 kg', warranty: '24 Months PC ZONE' }, 4.75, 47, false, true, 72, 70, 64],

  [9, 3, 'PCZ-GPU-009', 'msi-rtx-4060-ventus-2x-8gb', 'كارت شاشة MSI GeForce RTX 4060 VENTUS 2X 8GB OC', 'MSI GeForce RTX 4060 VENTUS 2X 8GB OC', 'MSI', 18900, 20200, 18, 36, IMG_GPU_DUAL, { gpu: 'RTX 4060 8GB GDDR6', bus: '128-bit PCIe 4.0', tdp: '115W', recommended_psu: '550W', warranty: '36 Months Official' }, 4.8, 56, true, true, 76, 74, 68],
  [10, 3, 'PCZ-GPU-010', 'gigabyte-rtx-4070-super-gaming-oc-12gb', 'كارت شاشة Gigabyte RTX 4070 SUPER GAMING OC 12GB', 'Gigabyte GeForce RTX 4070 SUPER GAMING OC 12GB', 'Gigabyte', 39500, 41900, 9, 36, IMG_GPU, { gpu: 'RTX 4070 SUPER 12GB GDDR6X', bus: '192-bit PCIe 4.0', tdp: '220W', recommended_psu: '700W', warranty: '36 Months Gamma' }, 4.92, 34, true, false, 93, 88, 91],
  [11, 3, 'PCZ-GPU-011', 'asus-dual-rtx-3060-12gb-oc', 'كارت شاشة ASUS Dual GeForce RTX 3060 12GB OC', 'ASUS Dual GeForce RTX 3060 V2 OC 12GB', 'ASUS', 15800, 16900, 20, 36, IMG_GPU_DUAL, { gpu: 'RTX 3060 12GB GDDR6', bus: '192-bit PCIe 4.0', tdp: '170W', recommended_psu: '550W', warranty: '36 Months Official' }, 4.74, 71, false, false, 69, 68, 65],
  [12, 3, 'PCZ-GPU-012', 'asus-tuf-rtx-4070-ti-super-16gb', 'كارت شاشة ASUS TUF RTX 4070 Ti SUPER 16GB', 'ASUS TUF Gaming GeForce RTX 4070 Ti SUPER 16GB', 'ASUS', 54000, null, 5, 36, IMG_GPU, { gpu: 'RTX 4070 Ti SUPER 16GB GDDR6X', bus: '256-bit PCIe 4.0', tdp: '285W', recommended_psu: '750W', warranty: '36 Months Official' }, 4.94, 18, true, false, 97, 94, 96],
  [13, 3, 'PCZ-GPU-013', 'gigabyte-rx-7800-xt-16gb', 'كارت شاشة Gigabyte Radeon RX 7800 XT 16GB', 'Gigabyte Radeon RX 7800 XT GAMING OC 16GB', 'Gigabyte', 31500, 33500, 7, 36, IMG_GPU, { gpu: 'Radeon RX 7800 XT 16GB GDDR6', bus: '256-bit PCIe 4.0', tdp: '263W', recommended_psu: '700W', warranty: '36 Months Official' }, 4.81, 22, false, false, 90, 82, 79],

  [14, 4, 'PCZ-CPU-014', 'amd-ryzen-5-5600', 'بروسيسور AMD Ryzen 5 5600 (AM4)', 'AMD Ryzen 5 5600 (6-Core / 12-Thread)', 'AMD', 6850, 7300, 25, 36, IMG_CPU, { cpu: '6 Cores / 12 Threads up to 4.4GHz', socket: 'AM4', tdp: '65W', cache: '35MB L2+L3', warranty: '36 Months' }, 4.88, 94, true, true, 72, 71, 64],
  [15, 4, 'PCZ-CPU-015', 'intel-core-i5-12400f', 'بروسيسور Intel Core i5-12400F (LGA1700)', 'Intel Core i5-12400F (6-Core / 12-Thread)', 'Intel', 6950, 7500, 22, 36, IMG_CPU, { cpu: '6 P-Cores / 12 Threads up to 4.4GHz', socket: 'LGA1700', tdp: '65W', ram_support: 'DDR4 / DDR5', warranty: '36 Months' }, 4.86, 88, true, false, 74, 73, 66],
  [16, 4, 'PCZ-CPU-016', 'amd-ryzen-7-7800x3d', 'بروسيسور AMD Ryzen 7 7800X3D (AM5)', 'AMD Ryzen 7 7800X3D (8-Core 3D V-Cache)', 'AMD', 24500, 25900, 11, 36, IMG_CPU, { cpu: '8 Cores / 16 Threads up to 5.0GHz', socket: 'AM5', tdp: '120W', cache: '104MB Total Cache', warranty: '36 Months' }, 4.98, 63, true, false, 98, 85, 82],
  [17, 4, 'PCZ-CPU-017', 'intel-core-i5-14400f', 'بروسيسور Intel Core i5-14400F (LGA1700)', 'Intel Core i5-14400F (10-Core / 16-Thread)', 'Intel', 10800, null, 16, 36, IMG_CPU, { cpu: '10 Cores (6P+4E) / 16 Threads', socket: 'LGA1700', tdp: '65W', warranty: '36 Months' }, 4.77, 27, false, false, 81, 83, 77],
  [18, 4, 'PCZ-CPU-018', 'intel-core-i7-14700k', 'بروسيسور Intel Core i7-14700K (LGA1700)', 'Intel Core i7-14700K (20-Core / 28-Thread)', 'Intel', 22900, 24200, 9, 36, IMG_CPU, { cpu: '20 Cores (8P+12E) up to 5.6GHz', socket: 'LGA1700', tdp: '125W', warranty: '36 Months' }, 4.9, 35, false, false, 93, 96, 95],

  [19, 5, 'PCZ-MB-019', 'msi-b550m-pro-vdh-wifi', 'ماذربورد MSI B550M PRO-VDH WIFI (AM4 / DDR4)', 'MSI B550M PRO-VDH WIFI (AM4 / DDR4)', 'MSI', 6400, null, 16, 36, IMG_MOTHERBOARD, { socket: 'AM4', ram_type: 'DDR4 (4x DIMM)', form_factor: 'Micro-ATX', wifi: 'Wi-Fi AC', warranty: '36 Months' }, 4.76, 44, false, false, 74, 75, 70],
  [20, 5, 'PCZ-MB-020', 'gigabyte-b760m-ds3h-ddr4', 'ماذربورد Gigabyte B760M DS3H DDR4 (LGA1700)', 'Gigabyte B760M DS3H DDR4 (LGA1700)', 'Gigabyte', 6900, 7350, 19, 36, IMG_MOTHERBOARD, { socket: 'LGA1700', ram_type: 'DDR4 (4x DIMM)', form_factor: 'Micro-ATX', lan: '2.5GbE LAN', warranty: '36 Months' }, 4.72, 31, false, false, 76, 77, 72],
  [21, 5, 'PCZ-MB-021', 'asus-tuf-b650-plus-wifi', 'ماذربورد ASUS TUF GAMING B650-PLUS WIFI (AM5 / DDR5)', 'ASUS TUF GAMING B650-PLUS WIFI (AM5 / DDR5)', 'ASUS', 12800, 13600, 11, 36, IMG_MOTHERBOARD, { socket: 'AM5', ram_type: 'DDR5 (4x DIMM)', form_factor: 'ATX', wifi: 'Wi-Fi 6', warranty: '36 Months' }, 4.89, 39, true, false, 90, 89, 88],
  [22, 5, 'PCZ-MB-022', 'msi-pro-z790-p-wifi-ddr5', 'ماذربورد MSI PRO Z790-P WIFI DDR5 (LGA1700)', 'MSI PRO Z790-P WIFI DDR5 (LGA1700)', 'MSI', 13500, null, 8, 36, IMG_MOTHERBOARD, { socket: 'LGA1700', ram_type: 'DDR5 (4x DIMM)', form_factor: 'ATX', wifi: 'Wi-Fi 6E', warranty: '36 Months' }, 4.84, 24, false, false, 91, 93, 92],

  [23, 6, 'PCZ-RAM-023', 'corsair-vengeance-lpx-16gb-ddr4-3200', 'رامات كورسير Vengeance LPX 16GB (2x8GB) DDR4 3200MHz', 'Corsair Vengeance LPX 16GB (2x8GB) DDR4 3200MHz', 'Gigabyte', 2650, 2900, 35, 60, IMG_RAM_SSD, { ram: '16GB (2x8GB) DDR4', speed: '3200MHz CL16', warranty: 'Lifetime Limited' }, 4.83, 112, false, true, 70, 72, 65],
  [24, 6, 'PCZ-RAM-024', 'kingston-fury-beast-32gb-ddr5-6000', 'رامات كينجستون FURY Beast 32GB (2x16GB) DDR5 6000MHz', 'Kingston FURY Beast 32GB (2x16GB) DDR5 6000MHz', 'ASUS', 6800, 7250, 24, 60, IMG_RAM_SSD, { ram: '32GB (2x16GB) DDR5', speed: '6000MHz CL30', warranty: 'Lifetime Limited' }, 4.91, 48, true, false, 91, 92, 90],
  [25, 6, 'PCZ-RAM-025', 'gskill-trident-z5-neo-32gb-ddr5-6000', 'رامات G.Skill Trident Z5 Neo RGB 32GB DDR5 6000MHz', 'G.Skill Trident Z5 Neo RGB 32GB (2x16GB) DDR5 6000MHz', 'AMD', 7600, null, 14, 60, IMG_RAM_SSD, { ram: '32GB (2x16GB) DDR5', speed: '6000MHz CL30 EXPO', warranty: 'Lifetime Limited' }, 4.93, 29, false, false, 93, 93, 91],

  [26, 7, 'PCZ-SSD-026', 'kingston-nv2-1tb-nvme-gen4', 'هارد SSD كينجستون NV2 1TB NVMe PCIe 4.0', 'Kingston NV2 1TB PCIe 4.0 NVMe M.2 SSD', 'MSI', 3450, 3800, 40, 36, IMG_RAM_SSD, { storage: '1TB M.2 2280 NVMe', read_speed: '3500 MB/s', warranty: '36 Months' }, 4.7, 105, false, false, 74, 76, 71],
  [27, 7, 'PCZ-SSD-027', 'samsung-990-pro-1tb-nvme-gen4', 'هارد SSD سامسونج 990 PRO 1TB NVMe Gen4', 'Samsung 990 PRO 1TB PCIe 4.0 NVMe M.2 SSD', 'ASUS', 5900, 6400, 18, 60, IMG_RAM_SSD, { storage: '1TB M.2 2280 NVMe', read_speed: '7450 MB/s', warranty: '60 Months' }, 4.96, 62, true, false, 94, 96, 95],
  [28, 7, 'PCZ-HDD-028', 'wd-blue-2tb-7200rpm-hdd', 'هارد ويسترن ديجيتال Blue 2TB 7200RPM SATA', 'Western Digital Blue 2TB 7200RPM SATA HDD', 'Gigabyte', 3600, null, 25, 24, IMG_RAM_SSD, { storage: '2TB 3.5-inch SATA III', rpm: '7200 RPM', warranty: '24 Months' }, 4.62, 41, false, false, 38, 62, 55],

  [29, 8, 'PCZ-PSU-029', 'corsair-cx650-650w-bronze', 'باور سبلاي Corsair CX650 650W 80+ Bronze', 'Corsair CX650 650W 80+ Bronze PSU', 'Gigabyte', 3850, 4150, 22, 36, IMG_PSU, { wattage: '650W Continuous', efficiency: '80+ Bronze', warranty: '36 Months' }, 4.78, 53, false, false, 70, 72, 68],
  [30, 8, 'PCZ-PSU-030', 'msi-mag-a750gl-750w-gold-pcie5', 'باور سبلاي MSI MAG A750GL PCIE5 750W 80+ Gold', 'MSI MAG A750GL PCIE5 750W 80+ Gold Modular PSU', 'MSI', 6200, 6700, 15, 60, IMG_PSU, { wattage: '750W ATX 3.0 / PCIe 5.0', efficiency: '80+ Gold Modular', warranty: '60 Months' }, 4.91, 37, true, false, 89, 88, 88],
  [31, 8, 'PCZ-PSU-031', 'gigabyte-ud850gm-850w-gold', 'باور سبلاي Gigabyte UD850GM 850W 80+ Gold', 'Gigabyte UD850GM 850W 80+ Gold Modular PSU', 'Gigabyte', 6950, null, 10, 60, IMG_PSU, { wattage: '850W ATX 3.0', efficiency: '80+ Gold Modular', warranty: '60 Months' }, 4.82, 21, false, false, 94, 93, 94],

  [32, 9, 'PCZ-CAS-032', 'lian-li-lancool-216-mesh-atx', 'كيسة Lian Li Lancool 216 Mesh Airflow ATX', 'Lian Li Lancool 216 Mesh ATX Airflow Case', 'ASUS', 5800, 6200, 12, 24, IMG_TOWER_AIRFLOW, { form_factor: 'Mid-Tower ATX', max_gpu: '392mm', warranty: '24 Months' }, 4.94, 49, true, false, 90, 86, 86],
  [33, 9, 'PCZ-CAS-033', 'nzxt-h5-flow-compact-atx', 'كيسة NZXT H5 Flow Compact Mid-Tower', 'NZXT H5 Flow Compact Mid-Tower Case', 'MSI', 5200, null, 14, 24, IMG_TOWER_AIRFLOW, { form_factor: 'Mid-Tower ATX', max_gpu: '365mm', warranty: '24 Months' }, 4.8, 33, false, false, 84, 82, 80],
  [34, 9, 'PCZ-CLR-034', 'deepcool-ak620-dual-tower-cooler', 'مبرد معالج DeepCool AK620 Dual Tower Air Cooler', 'DeepCool AK620 Dual Tower CPU Air Cooler', 'ASUS', 3400, 3750, 20, 24, IMG_TOWER_AIRFLOW, { type: 'Dual Tower 6-Heatpipe', tdp_capacity: '260W', warranty: '24 Months' }, 4.89, 58, false, false, 88, 90, 91],

  [35, 10, 'PCZ-MON-035', 'asus-tuf-vg27aq-27-165hz-ips', 'شاشة ASUS TUF Gaming VG27AQ 27 بوصة QHD 165Hz IPS', 'ASUS TUF Gaming VG27AQ 27" QHD 165Hz IPS Monitor', 'ASUS', 15900, 17200, 11, 36, IMG_MONITOR, { display: '27" 2560x1440 QHD IPS', refresh_rate: '165Hz', response_time: '1ms MPRT', warranty: '36 Months' }, 4.88, 67, true, true, 92, 89, 88],
  [36, 10, 'PCZ-MON-036', 'msi-g244f-e2-24-180hz-ips', 'شاشة MSI G244F E2 24 بوصة FHD 180Hz Rapid IPS', 'MSI G244F E2 24" FHD 180Hz Rapid IPS Monitor', 'MSI', 8400, 9100, 18, 36, IMG_MONITOR, { display: '23.8" 1920x1080 FHD IPS', refresh_rate: '180Hz', response_time: '1ms GTG', warranty: '36 Months' }, 4.79, 44, false, false, 83, 76, 70],
  [37, 10, 'PCZ-MON-037', 'gigabyte-m27q-27-170hz-kvm-ips', 'شاشة Gigabyte M27Q 27 بوصة QHD 170Hz KVM IPS', 'Gigabyte M27Q 27" QHD 170Hz KVM Gaming Monitor', 'Gigabyte', 16500, null, 9, 36, IMG_MONITOR, { display: '27" 2560x1440 QHD SS IPS', refresh_rate: '170Hz', extra: 'KVM Switch + USB-C', warranty: '36 Months' }, 4.9, 39, false, false, 93, 92, 90],

  [38, 11, 'PCZ-PER-038', 'razer-blackwidow-v3-mechanical', 'كيبورد Razer BlackWidow V3 ميكانيكال RGB', 'Razer BlackWidow V3 Mechanical Gaming Keyboard', 'Razer', 5400, 5950, 20, 24, IMG_PERIPHERALS, { switches: 'Razer Green Tactile', lighting: 'Chroma RGB', warranty: '24 Months' }, 4.77, 52, false, false, 86, 82, 75],
  [39, 11, 'PCZ-PER-039', 'logitech-g-pro-x-superlight-wireless', 'ماوس Logitech G Pro X Superlight لاسلكي للجيمنج', 'Logitech G Pro X Superlight Wireless Gaming Mouse', 'Logitech', 6900, 7400, 16, 24, IMG_PERIPHERALS, { sensor: 'HERO 25K', weight: '63g Ultralight', battery: '70 Hours', warranty: '24 Months' }, 4.95, 81, true, false, 96, 84, 78],
  [40, 11, 'PCZ-PER-040', 'logitech-g-pro-x-gaming-headset', 'سماعة Logitech G Pro X احترافية للألعاب والبث', 'Logitech G Pro X Gaming Headset with Blue VO!CE', 'Logitech', 5800, null, 15, 24, IMG_PERIPHERALS, { drivers: 'PRO-G 50mm', mic: 'Detachable Blue VO!CE', weight: '320g', warranty: '24 Months' }, 4.84, 46, false, false, 89, 85, 80],
];

const catMap = new Map(SEED_CATEGORIES.map((c) => [c.id, c]));

export const SEED_PRODUCTS: Product[] = RAW_PRODUCTS.map((r) => {
  const cat = catMap.get(r[1])!;
  return {
    id: r[0],
    category_id: r[1],
    category_slug: cat.slug,
    category_name_ar: cat.name_ar,
    category_name_en: cat.name_en,
    sku: r[2],
    slug: r[3],
    name_ar: r[4],
    name_en: r[5],
    brand: r[6],
    price_egp: r[7],
    old_price_egp: r[8],
    stock: r[9],
    warranty_months: r[10],
    branch_availability_ar: 'متوفر في فرع وسط البلد',
    branch_availability_en: 'Available at Downtown Branch',
    delivery_estimate_ar: 'الشحن خلال 24-48 ساعة',
    delivery_estimate_en: 'Delivery in 24-48 hours',
    image_url: r[11],
    specs: r[12],
    rating: r[13],
    reviews_count: r[14],
    is_featured: r[15],
    is_flash_deal: r[16],
    gaming_score: r[17],
    productivity_score: r[18],
    rendering_score: r[19],
  };
});

const PART_META: Record<number, Omit<PcPart, keyof Product>> = {
  14: { part_type: 'cpu', socket: 'AM4', ram_type: 'DDR4', wattage: 65, form_factor: null, max_gpu_length_mm: null, capacity_gb: null },
  15: { part_type: 'cpu', socket: 'LGA1700', ram_type: null, wattage: 65, form_factor: null, max_gpu_length_mm: null, capacity_gb: null },
  16: { part_type: 'cpu', socket: 'AM5', ram_type: 'DDR5', wattage: 120, form_factor: null, max_gpu_length_mm: null, capacity_gb: null },
  17: { part_type: 'cpu', socket: 'LGA1700', ram_type: null, wattage: 65, form_factor: null, max_gpu_length_mm: null, capacity_gb: null },
  18: { part_type: 'cpu', socket: 'LGA1700', ram_type: null, wattage: 125, form_factor: null, max_gpu_length_mm: null, capacity_gb: null },
  19: { part_type: 'motherboard', socket: 'AM4', ram_type: 'DDR4', wattage: 45, form_factor: 'mATX', max_gpu_length_mm: null, capacity_gb: null },
  20: { part_type: 'motherboard', socket: 'LGA1700', ram_type: 'DDR4', wattage: 45, form_factor: 'mATX', max_gpu_length_mm: null, capacity_gb: null },
  21: { part_type: 'motherboard', socket: 'AM5', ram_type: 'DDR5', wattage: 55, form_factor: 'ATX', max_gpu_length_mm: null, capacity_gb: null },
  22: { part_type: 'motherboard', socket: 'LGA1700', ram_type: 'DDR5', wattage: 60, form_factor: 'ATX', max_gpu_length_mm: null, capacity_gb: null },
  9: { part_type: 'gpu', socket: null, ram_type: null, wattage: 115, form_factor: null, max_gpu_length_mm: 242, capacity_gb: 8 },
  10: { part_type: 'gpu', socket: null, ram_type: null, wattage: 220, form_factor: null, max_gpu_length_mm: 302, capacity_gb: 12 },
  11: { part_type: 'gpu', socket: null, ram_type: null, wattage: 170, form_factor: null, max_gpu_length_mm: 200, capacity_gb: 12 },
  12: { part_type: 'gpu', socket: null, ram_type: null, wattage: 285, form_factor: null, max_gpu_length_mm: 305, capacity_gb: 16 },
  13: { part_type: 'gpu', socket: null, ram_type: null, wattage: 263, form_factor: null, max_gpu_length_mm: 302, capacity_gb: 16 },
  23: { part_type: 'ram', socket: null, ram_type: 'DDR4', wattage: 10, form_factor: null, max_gpu_length_mm: null, capacity_gb: 16 },
  24: { part_type: 'ram', socket: null, ram_type: 'DDR5', wattage: 12, form_factor: null, max_gpu_length_mm: null, capacity_gb: 32 },
  25: { part_type: 'ram', socket: null, ram_type: 'DDR5', wattage: 14, form_factor: null, max_gpu_length_mm: null, capacity_gb: 32 },
  26: { part_type: 'ssd', socket: null, ram_type: null, wattage: 8, form_factor: 'M.2', max_gpu_length_mm: null, capacity_gb: 1000 },
  27: { part_type: 'ssd', socket: null, ram_type: null, wattage: 10, form_factor: 'M.2', max_gpu_length_mm: null, capacity_gb: 1000 },
  28: { part_type: 'ssd', socket: null, ram_type: null, wattage: 12, form_factor: '3.5-inch', max_gpu_length_mm: null, capacity_gb: 2000 },
  29: { part_type: 'psu', socket: null, ram_type: null, wattage: 650, form_factor: 'ATX', max_gpu_length_mm: null, capacity_gb: null },
  30: { part_type: 'psu', socket: null, ram_type: null, wattage: 750, form_factor: 'ATX', max_gpu_length_mm: null, capacity_gb: null },
  31: { part_type: 'psu', socket: null, ram_type: null, wattage: 850, form_factor: 'ATX', max_gpu_length_mm: null, capacity_gb: null },
  32: { part_type: 'case', socket: null, ram_type: null, wattage: 15, form_factor: 'ATX', max_gpu_length_mm: 392, capacity_gb: null },
  33: { part_type: 'case', socket: null, ram_type: null, wattage: 10, form_factor: 'ATX', max_gpu_length_mm: 365, capacity_gb: null },
  34: { part_type: 'cooler', socket: null, ram_type: null, wattage: 10, form_factor: 'Tower', max_gpu_length_mm: null, capacity_gb: null },
  35: { part_type: 'monitor', socket: null, ram_type: null, wattage: 0, form_factor: '27-inch', max_gpu_length_mm: null, capacity_gb: null },
  36: { part_type: 'monitor', socket: null, ram_type: null, wattage: 0, form_factor: '24-inch', max_gpu_length_mm: null, capacity_gb: null },
  37: { part_type: 'monitor', socket: null, ram_type: null, wattage: 0, form_factor: '27-inch', max_gpu_length_mm: null, capacity_gb: null },
};

export const SEED_PC_PARTS: PcPart[] = SEED_PRODUCTS.filter((p) => PART_META[p.id]).map((p) => ({
  ...p,
  ...PART_META[p.id],
}));
