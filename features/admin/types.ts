export interface AdminOrder {
  id: number;
  order_number: string;
  package_id: number;
  player_id: string;
  zone_id: string | null;
  amount_usd: string;
  amount_khr: number;
  currency: 'USD' | 'KHR';
  payment_status: 'pending' | 'paid' | 'failed' | 'cancelled';
  delivery_status: 'pending' | 'processing' | 'completed' | 'failed';
  created_at: string;
  package: { name: string; game: { name: string } | null } | null;
}

export interface PackageRecord {
  id: number;
  game_id: number;
  name: string;
  price_usd: string;
  price_khr: number;
  supplier_sku: string;
  supplier_cost_usd: string | null;
  supplier_cost_khr: number | null;
  markup_percent: string | null;
  is_active: boolean;
  game: { id: number; name: string };
}

export interface GameRecord {
  id: number;
  name: string;
  slug: string;
  publisher: string;
  category: string;
  banner_url: string | null;
  icon_url: string | null;
  has_zone_id: boolean;
  is_active: boolean;
  packages_count: number;
}

export interface GatewaySettings {
  bakong_mode: 'live';
  bakong_account_id: string | null;
  bakong_merchant_name: string | null;
  bakong_merchant_city: string | null;
  bakong_configuration_complete: boolean;
  bakong_api_token_configured: boolean;
  bakong_webhook_secret_configured: boolean;
  supplier_mode: 'demo' | 'live';
  supplier_url: string | null;
  supplier_api_token_configured: boolean;
}

export interface DashboardSummary {
  sales_usd: number;
  sales_khr: number;
  total_orders: number;
  success_rate: number;
  supplier_status: 'demo' | 'configured' | 'not_configured';
  payment_mode: string;
  recent_orders: AdminOrder[];
}

export interface PageResult<T> {
  data: T[];
  current_page: number;
  last_page: number;
  total: number;
}

export interface AdminSecretFields {
  bakong_api_token: string;
  bakong_webhook_secret: string;
  supplier_api_token: string;
}
