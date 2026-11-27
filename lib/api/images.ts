import { API_ORIGIN } from './client';

export const getGameImageUrl = (imageUrl: string | null): string | null => {
  if (!imageUrl) return null;

  try {
    const image = new URL(imageUrl, API_ORIGIN);
    const apiOrigin = new URL(API_ORIGIN);
    if (
      image.pathname.startsWith('/storage/')
      && ['localhost', '127.0.0.1'].includes(image.hostname)
    ) {
      image.protocol = apiOrigin.protocol;
      image.host = apiOrigin.host;
    }

    return image.toString();
  } catch {
    return null;
  }
};
