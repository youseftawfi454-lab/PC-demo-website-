export type Lang = 'ar' | 'en';
export type Theme = 'dark' | 'light';
export type PartType = 'cpu' | 'motherboard' | 'gpu' | 'ram' | 'ssd' | 'psu' | 'case' | 'cooler' | 'monitor';
export type StaffRole = 'full_admin' | 'sales' | 'support';

export interface Category {
  id: number;
  slug: string;
  name_ar: string;
  name_en: string;
  description_ar?: string;
  description_en?: string;
  icon_name: string;
  sort_order: number;
  product_count?: number;
}

export interface Product {
  id: number;
  category_id: number;
  category_slug: string;
  category_name_ar: string;
  category_name_en: string;
  sku: string;
  slug: string;
  name_ar: string;
  name_en: string;
  brand: string;
  price_egp: number;
  old_price_egp: number | null;
  stock: number;
  warranty_months: number;
  branch_availability_ar: string;
  branch_availability_en: string;
  delivery_estimate_ar: string;
  delivery_estimate_en: string;
  image_url: string;
  specs: Record<string, string>;
  rating: number;
  reviews_count: number;
  is_featured: boolean;
  is_flash_deal: boolean;
  gaming_score: number;
  productivity_score: number;
  rendering_score: number;
}

export interface PcPart extends Product {
  part_type: PartType;
  socket: string | null;
  ram_type: 'DDR4' | 'DDR5' | null;
  wattage: number;
  form_factor: string | null;
  max_gpu_length_mm: number | null;
  capacity_gb: number | null;
}

export interface CartItem {
  product_id: number;
  name_ar: string;
  name_en: string;
  price_egp: number;
  image_url: string;
  quantity: number;
}

export interface Governorate {
  id: string;
  name_ar: string;
  name_en: string;
  shipping_egp: number;
}

export interface CustomerProfile {
  id: number;
  fullName: string;
  phone: string;
  email: string;
  defaultGovernorate?: string | null;
  defaultAddress?: string | null;
  createdAt?: string;
}

export interface OrderRecord {
  id: number;
  order_number: string;
  customer_id?: number | null;
  customer_name: string;
  customer_phone: string;
  customer_email?: string | null;
  governorate: string;
  address_details: string;
  shipping_fee_egp: number;
  subtotal_egp: number;
  total_egp: number;
  payment_method: 'cod' | 'instapay';
  payment_status: string;
  order_status: string;
  instapay_reference: string | null;
  instapay_receipt_path: string | null;
  created_at: string;
  customer_order_count?: number;
  is_returning_customer?: boolean;
  items?: Array<{
    item_name_ar: string;
    item_name_en: string;
    unit_price_egp: number;
    quantity: number;
    line_total_egp: number;
  }>;
}

export interface ChatMessage {
  id: number;
  room_id: number;
  sender_type: 'customer' | 'staff' | 'system';
  sender_name: string;
  message_text: string;
  attachment_path: string | null;
  is_read?: boolean;
  created_at: string;
}

export interface ChatRoom {
  id: number;
  room_code: string;
  customer_id?: number | null;
  customer_name: string;
  customer_phone: string;
  customer_email?: string | null;
  status: 'open' | 'closed';
  last_message?: string;
  unread_count?: number;
  last_message_at: string;
}
