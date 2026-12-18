export type UserRole = 'user' | 'baker' | 'admin';

export interface WeightOption {
  label: string;
  multiplier: number;
  price?: number;
}

export interface Cake {
  id: string;
  name: string;
  description: string | null;
  category: string;
  price: number;
  weight_options: WeightOption[];
  rating: number;
  reviews_count: number;
  is_eggless: boolean;
  is_available: boolean;
  is_bestseller: boolean;
  image_url: string | null;
  created_at?: string;
}

export interface CartItem {
  id: string;
  name: string;
  weight: string;
  price: number;
  qty: number;
  image_url: string | null;
}

export interface Order {
  id: string;
  order_code: string;
  user_id: string | null;
  customer_name: string;
  customer_phone: string;
  delivery_address: string | null;
  delivery_date: string | null;
  cake_message: string | null;
  items: CartItem[];
  total_amount: number;
  status: 'Pending' | 'Baking' | 'Out for Delivery' | 'Completed' | 'Cancelled';
  estimated_days: number | null;
  delivered_at: string | null;
  customer_rating: number | null;
  customer_review: string | null;
  created_at: string;
}

export interface Review {
  id: string;
  user_id?: string | null;
  user_name: string;
  cake_name: string | null;
  rating: number;
  comment: string;
  created_at: string;
}

export interface StoreStats {
  id: number;
  completed_cakes_count: number;
  active_since: string;
}

export interface UserProfile {
  id: string;
  full_name: string | null;
  phone: string | null;
  email?: string | null;
  role: UserRole;
  created_at?: string;
}

export interface PromoOffer {
  id: string;
  code: string;
  title: string;
  subtitle: string | null;
  discount_percent: number;
  min_order: number;
  badge: string | null;
  is_active: boolean;
  created_at?: string;
}
