import axios from 'axios';

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL
  || 'https://game-topup-4.onrender.com/api'
).replace(/\/$/, '');

export const API_ORIGIN = new URL(API_BASE_URL).origin;

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
  timeout: 20000,
});
