'use client';

import axios, { AxiosInstance, AxiosError } from 'axios';

const apiClient: AxiosInstance = axios.create({
  baseURL: '/',
  withCredentials: true, // Include httpOnly cookies in all requests
});

let isRefreshing = false;
let failedQueue: Array<{
  resolve: () => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  reject: (error?: any) => void;
}> = [];

const processQueue = (error: unknown) => {
  failedQueue.forEach(prom => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve();
    }
  });
  failedQueue = [];
};

// Response interceptor: handle 401 token expiration with automatic refresh
apiClient.interceptors.response.use(
  response => response,
  async error => {
    const { response } = error as AxiosError;
    const originalRequest = error.config;

    // Check if this is a 401 error and we haven't already retried
    if (response?.status === 401 && !originalRequest?._retry) {
      // If already refreshing, queue this request
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({
            resolve: () => resolve(apiClient(originalRequest)),
            reject: (err) => reject(err),
          });
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        // Call refresh endpoint to get new access token
        await apiClient.post('/api/auth/refresh');
        processQueue(null);

        // Retry original request with new token
        return apiClient(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError);

        // Refresh failed; redirect to login on client side
        if (typeof window !== 'undefined') {
          window.location.href = '/?error=session_expired';
        }

        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default apiClient;
