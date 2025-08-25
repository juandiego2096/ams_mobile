import { api } from '@/services/api';
import { useQuery } from '@tanstack/react-query';

export const useHealth = () =>
  useQuery({
    queryKey: ['health'],
    queryFn: async () => {
      const { data } = await api.get('/health'); // ajusta a un endpoint real de tu backend
      return data;
    },
  });