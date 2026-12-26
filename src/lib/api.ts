import { QueryClient } from '@tanstack/react-query';
import axios from 'axios';

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

// Content-Type은 axios가 데이터에 맞춰 정합니다. 여기에 application/json을 적으면 사진 업로드가 실패합니다.
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
});

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});
