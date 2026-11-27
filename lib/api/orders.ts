import { api } from './client';
import type { OrderStatus } from './types';

export const createOrder = async (data: {
  package_id: number;
  player_id: string;
  zone_id?: string;
  currency: 'USD' | 'KHR';
  verification_token?: string;
}): Promise<{ order_number: string }> => {
  const response = await api.post('/v1/orders', data);
  return response.data;
};

export const verifyPlayer = async (data: {
  game_slug: string;
  player_id: string;
  zone_id?: string;
}): Promise<{ verified: true; player_name: string; verification_token: string; expires_in: number }> => {
  const response = await api.post<{
    data: {
      verified: true;
      player_name: string;
      verification_token: string;
      expires_in: number;
    };
  }>('/v1/player-verifications', data);

  return response.data.data;
};

export const checkOrderStatus = async (orderNumber: string): Promise<OrderStatus> => {
  const response = await api.get<OrderStatus>(`/v1/orders/${encodeURIComponent(orderNumber)}/status`);
  return response.data;
};

export const cancelOrder = async (orderNumber: string): Promise<void> => {
  await api.post(`/v1/orders/${encodeURIComponent(orderNumber)}/cancel`);
};
