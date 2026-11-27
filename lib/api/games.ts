import { api } from './client';
import type { Game } from './types';

export const getGames = async (): Promise<Game[]> => {
  const response = await api.get<{ data: Game[] }>('/v1/games');
  return response.data.data;
};
