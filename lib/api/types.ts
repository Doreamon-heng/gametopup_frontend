export interface Package {
  id: number;
  name: string;
  price_usd: string;
  price_khr: number;
  badge: string | null;
  image_url: string | null;
}

export interface Game {
  id: number;
  name: string;
  slug: string;
  publisher: string;
  category: string;
  banner_url: string | null;
  icon_url: string | null;
  has_zone_id: boolean;
  packages: Package[];
}

export interface OrderStatus {
  order_number: string;
  payment_status: 'pending' | 'paid' | 'failed' | 'cancelled';
  delivery_status: 'pending' | 'processing' | 'completed' | 'failed';
  created_at: string;
  paid_at: string | null;
  player_id: string;
  zone_id: string | null;
  package_name: string;
  game_name: string;
  amount: number | string;
  currency: 'USD' | 'KHR';
  khqr_string: string | null;
  payment_mode: 'live';
  delivery_mode: 'demo' | 'live';
  verification_message?: string | null;
}

export interface ApiError {
  message?: string;
  errors?: Record<string, string[]>;
}
