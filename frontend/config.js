// Centralized API Configuration
// Vite automatically exposes environment variables prefixed with VITE_
// If VITE_API_URL is not set (e.g., local development), it falls back to the local backend URL.

export const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:3000/api';
