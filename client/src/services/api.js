import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

export const getStoredToken = () =>
  localStorage.getItem('chatwave_token') || sessionStorage.getItem('chatwave_token');

export const setStoredToken = (token, remember = true) => {
  localStorage.removeItem('chatwave_token');
  sessionStorage.removeItem('chatwave_token');
  if (token) {
    if (remember) {
      localStorage.setItem('chatwave_token', token);
    } else {
      sessionStorage.setItem('chatwave_token', token);
    }
  }
};

export const clearStoredToken = () => {
  localStorage.removeItem('chatwave_token');
  sessionStorage.removeItem('chatwave_token');
};

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
});

api.interceptors.request.use(
  (config) => {
    const token = getStoredToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.message || error.message || 'Something went wrong';
    return Promise.reject({
      ...error,
      message,
      status: error.response?.status,
    });
  }
);

export const resolveAssetUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) {
    return path;
  }
  const serverOrigin = import.meta.env.VITE_SERVER_URL || '';
  return `${serverOrigin}${path.startsWith('/') ? path : `/${path}`}`;
};

export default api;
