import axios from 'axios';
import type { ApiError } from './types';

export const getErrorMessage = (error: unknown): string => {
  if (axios.isAxiosError<ApiError>(error)) {
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return 'The store request took too long (20 seconds). The server may be waking up; please try again.';
    }

    const firstFieldError = Object.values(error.response?.data?.errors ?? {})[0]?.[0];
    const missingSettings = (error.response?.data as ApiError & { missing_settings?: string[] })?.missing_settings;

    return firstFieldError
      || (error.response?.data?.message
        && (missingSettings?.length
          ? `${error.response.data.message} Missing: ${missingSettings.join(', ')}.`
          : error.response.data.message))
      || 'Could not connect to the store. Check that the backend is running.';
  }

  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
};
