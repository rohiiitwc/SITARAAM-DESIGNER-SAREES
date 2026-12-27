export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  image_url: string;
  display_order: number;
}

export interface Product {
  id: number;
  name: string;
  slug: string;
  category_id: number | null;
  category_name?: string;
  category_slug?: string;
  description: string;
  price: number;
  original_price: number | null;
  discount_percent: number;
  fabric: string;
  saree_length: string;
  blouse_details: string;
  color: string;
  occasion: string;
  care_instructions: string;
  stock: number;
  images: string[];
  is_new_arrival: boolean;
  is_best_seller: boolean;
  popularity: number;
  offers: string | null;
  created_at: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: 'customer' | 'admin';
  created_at?: string;
}

export interface Address {
  id: number;
  user_id: number;
  full_name: string;
  phone: string;
  address_line: string;
  city: string;
  state: string;
  pincode: string;
  is_default: number;
}

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number | null;
  product_name: string;
  product_image: string;
  price: number;
  quantity: number;
}

export interface Order {
  id: number;
  order_number: string;
  user_id: number | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address: string;
  city: string;
  state: string;
  pincode: string;
  subtotal: number;
  discount_amount: number;
  delivery_charge: number;
  total_amount: number;
  payment_method: string;
  payment_status: 'pending' | 'paid' | 'failed' | 'refunded';
  order_status: 'placed' | 'confirmed' | 'packed' | 'shipped' | 'delivered' | 'cancelled';
  delivery_status: string;
  tracking_number: string | null;
  razorpay_order_id?: string | null;
  razorpay_payment_id?: string | null;
  created_at: string;
  updated_at: string;
  items?: OrderItem[];
}

export interface Testimonial {
  id: number;
  customer_name: string;
  location: string;
  saree_purchased: string;
  quote: string;
  rating: number;
  is_demo: number;
}

export type SiteSettings = Record<string, string>;
