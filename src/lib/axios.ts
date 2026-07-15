import axios from 'axios';

const API_KEY = import.meta.env.VITE_TMDB_API_KEY;

const api = axios.create({
  // TODO: Configure baseURL from environment variable
  // TODO: Add default headers (API key, content-type)
  baseURL: import.meta.env.VITE_TMDB_BASE_URL as string,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  if (!config.params) config.params = {};
  if (API_KEY && !config.params['api_key']) config.params['api_key'] = API_KEY;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    return Promise.reject(err);
  }
);

export default api;
