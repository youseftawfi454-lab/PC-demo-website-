-- PC ZONE EGYPT - PostgreSQL Database Schema
-- 100% PostgreSQL with Foreign Keys, Check Constraints, and Performance Indexes

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Categories (11 hardware categories)
CREATE TABLE IF NOT EXISTS categories (
    id SERIAL PRIMARY KEY,
    slug VARCHAR(80) NOT NULL UNIQUE,
    name_ar VARCHAR(120) NOT NULL,
    name_en VARCHAR(120) NOT NULL,
    description_ar TEXT,
    description_en TEXT,
    icon_name VARCHAR(60) NOT NULL DEFAULT 'cpu',
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Products (40+ hardware items)
CREATE TABLE IF NOT EXISTS products (
    id SERIAL PRIMARY KEY,
    category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    sku VARCHAR(64) NOT NULL UNIQUE,
    slug VARCHAR(160) NOT NULL UNIQUE,
    name_ar VARCHAR(220) NOT NULL,
    name_en VARCHAR(220) NOT NULL,
    brand VARCHAR(80) NOT NULL,
    price_egp NUMERIC(12, 2) NOT NULL CHECK (price_egp >= 0),
    old_price_egp NUMERIC(12, 2) CHECK (old_price_egp IS NULL OR old_price_egp >= 0),
    stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
    warranty_months INTEGER NOT NULL DEFAULT 12 CHECK (warranty_months >= 0),
    branch_availability_ar VARCHAR(160) NOT NULL DEFAULT 'متوفر في فرع وسط البلد',
    branch_availability_en VARCHAR(160) NOT NULL DEFAULT 'Available at Downtown Cairo Branch',
    delivery_estimate_ar VARCHAR(160) NOT NULL DEFAULT 'الشحن خلال 24-48 ساعة',
    delivery_estimate_en VARCHAR(160) NOT NULL DEFAULT 'Delivery in 24-48 hours',
    image_url TEXT NOT NULL,
    gallery_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
    specs JSONB NOT NULL DEFAULT '{}'::jsonb,
    rating NUMERIC(3, 2) NOT NULL DEFAULT 4.70 CHECK (rating >= 0 AND rating <= 5),
    reviews_count INTEGER NOT NULL DEFAULT 12 CHECK (reviews_count >= 0),
    is_featured BOOLEAN NOT NULL DEFAULT FALSE,
    is_flash_deal BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_category_id ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_brand ON products(brand);
CREATE INDEX IF NOT EXISTS idx_products_price_egp ON products(price_egp);
CREATE INDEX IF NOT EXISTS idx_products_active ON products(is_active);

-- 3. PC Parts (Compatibility metadata for PC Builder)
CREATE TABLE IF NOT EXISTS pc_parts (
    id SERIAL PRIMARY KEY,
    product_id INTEGER NOT NULL UNIQUE REFERENCES products(id) ON DELETE CASCADE,
    part_type VARCHAR(30) NOT NULL CHECK (part_type IN ('cpu', 'motherboard', 'gpu', 'ram', 'ssd', 'psu', 'case', 'cooler', 'monitor')),
    socket VARCHAR(40),
    ram_type VARCHAR(20) CHECK (ram_type IS NULL OR ram_type IN ('DDR4', 'DDR5')),
    wattage INTEGER NOT NULL DEFAULT 0 CHECK (wattage >= 0),
    form_factor VARCHAR(40),
    max_gpu_length_mm INTEGER,
    capacity_gb INTEGER,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pc_parts_type ON pc_parts(part_type);

-- 4. Users (Staff & Admin RBAC Accounts — Strictly Separate from Customers)
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(160) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role VARCHAR(30) NOT NULL CHECK (role IN ('full_admin', 'sales', 'support')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    failed_login_attempts INTEGER NOT NULL DEFAULT 0,
    locked_until TIMESTAMPTZ,
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4b. Customers (Dedicated Storefront Customer Accounts — Strictly Separate from Staff/Admin)
CREATE TABLE IF NOT EXISTS customers (
    id SERIAL PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    phone VARCHAR(20) NOT NULL UNIQUE,
    email VARCHAR(160) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    default_governorate VARCHAR(80),
    default_address TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone);

-- 5. Product Benchmarks (0-100 scale for Gaming, Productivity, 3D Rendering)
CREATE TABLE IF NOT EXISTS product_benchmarks (
    id SERIAL PRIMARY KEY,
    product_id INTEGER NOT NULL UNIQUE REFERENCES products(id) ON DELETE CASCADE,
    gaming_score INTEGER NOT NULL DEFAULT 50 CHECK (gaming_score >= 0 AND gaming_score <= 100),
    productivity_score INTEGER NOT NULL DEFAULT 50 CHECK (productivity_score >= 0 AND productivity_score <= 100),
    rendering_score INTEGER NOT NULL DEFAULT 50 CHECK (rendering_score >= 0 AND rendering_score <= 100),
    updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Builds (Saved custom PC Builder configurations)
CREATE TABLE IF NOT EXISTS builds (
    id SERIAL PRIMARY KEY,
    share_code VARCHAR(32) NOT NULL UNIQUE,
    build_name VARCHAR(160) NOT NULL DEFAULT 'Custom PC Build',
    cpu_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
    motherboard_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
    gpu_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
    ram_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
    ssd_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
    psu_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
    case_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
    cooler_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
    monitor_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
    total_price_egp NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (total_price_egp >= 0),
    estimated_wattage INTEGER NOT NULL DEFAULT 0 CHECK (estimated_wattage >= 0),
    compatibility_status VARCHAR(30) NOT NULL DEFAULT 'compatible' CHECK (compatibility_status IN ('compatible', 'warning', 'incompatible')),
    compatibility_warnings JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Orders (COD & InstaPay only)
CREATE TABLE IF NOT EXISTS orders (
    id SERIAL PRIMARY KEY,
    order_number VARCHAR(40) NOT NULL UNIQUE,
    customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
    customer_name VARCHAR(150) NOT NULL,
    customer_phone VARCHAR(20) NOT NULL,
    customer_email VARCHAR(160),
    governorate VARCHAR(80) NOT NULL,
    address_details TEXT NOT NULL,
    shipping_fee_egp NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (shipping_fee_egp >= 0),
    subtotal_egp NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (subtotal_egp >= 0),
    total_egp NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (total_egp >= 0),
    payment_method VARCHAR(20) NOT NULL CHECK (payment_method IN ('cod', 'instapay')),
    payment_status VARCHAR(120) NOT NULL,
    order_status VARCHAR(40) NOT NULL DEFAULT 'جديد' CHECK (order_status IN ('جديد', 'بيتجهز', 'تم الشحن', 'تم التوصيل', 'ملغي')),
    instapay_reference VARCHAR(160),
    instapay_receipt_path TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE orders ADD COLUMN IF NOT EXISTS customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS customer_email VARCHAR(160);

CREATE INDEX IF NOT EXISTS idx_orders_order_number ON orders(order_number);
CREATE INDEX IF NOT EXISTS idx_orders_order_status ON orders(order_status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_customer_id ON orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_customer_phone ON orders(customer_phone);

-- 8. Order Items
CREATE TABLE IF NOT EXISTS order_items (
    id SERIAL PRIMARY KEY,
    order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
    build_id INTEGER REFERENCES builds(id) ON DELETE SET NULL,
    item_name_ar VARCHAR(220) NOT NULL,
    item_name_en VARCHAR(220) NOT NULL,
    unit_price_egp NUMERIC(12, 2) NOT NULL CHECK (unit_price_egp >= 0),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    line_total_egp NUMERIC(12, 2) NOT NULL CHECK (line_total_egp >= 0)
);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);

-- 9. Comparisons (Saved comparison sessions)
CREATE TABLE IF NOT EXISTS comparisons (
    id SERIAL PRIMARY KEY,
    session_token VARCHAR(120) NOT NULL,
    product_ids INTEGER[] NOT NULL CHECK (array_length(product_ids, 1) BETWEEN 2 AND 3),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Chat Rooms (Socket.io real-time support rooms with persistent customer history)
CREATE TABLE IF NOT EXISTS chat_rooms (
    id SERIAL PRIMARY KEY,
    room_code VARCHAR(64) NOT NULL UNIQUE,
    customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
    customer_name VARCHAR(120) NOT NULL,
    customer_phone VARCHAR(20) NOT NULL,
    customer_email VARCHAR(160),
    status VARCHAR(20) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
    assigned_staff_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    last_message_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE chat_rooms ADD COLUMN IF NOT EXISTS customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL;
ALTER TABLE chat_rooms ADD COLUMN IF NOT EXISTS customer_email VARCHAR(160);

CREATE INDEX IF NOT EXISTS idx_chat_rooms_status ON chat_rooms(status, last_message_at DESC);
CREATE INDEX IF NOT EXISTS idx_chat_rooms_customer_id ON chat_rooms(customer_id);
CREATE INDEX IF NOT EXISTS idx_chat_rooms_customer_phone ON chat_rooms(customer_phone);

-- 11. Chat Messages
CREATE TABLE IF NOT EXISTS chat_messages (
    id SERIAL PRIMARY KEY,
    room_id INTEGER NOT NULL REFERENCES chat_rooms(id) ON DELETE CASCADE,
    sender_type VARCHAR(20) NOT NULL CHECK (sender_type IN ('customer', 'staff', 'system')),
    sender_name VARCHAR(120) NOT NULL,
    staff_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    message_text TEXT NOT NULL DEFAULT '',
    attachment_path TEXT,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chat_messages_room_id ON chat_messages(room_id, created_at ASC);

-- 12. Staff Activity Audit Logs
CREATE TABLE IF NOT EXISTS staff_activity_logs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    user_email VARCHAR(160) NOT NULL,
    action_type VARCHAR(80) NOT NULL,
    target_entity VARCHAR(80) NOT NULL,
    target_id VARCHAR(80),
    details JSONB NOT NULL DEFAULT '{}'::jsonb,
    ip_address VARCHAR(64),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_staff_logs_created_at ON staff_activity_logs(created_at DESC);
