import { api } from '@/services/api';
import { useMutation, useQuery } from '@tanstack/react-query';
import { toAnimal } from '../adapters';
import type { Animal } from '../types';

export function useAnimal(companyId?: string, id?: string) {
  return useQuery({
    queryKey: ['animal', companyId, id],
    enabled: !!companyId && !!id,
    queryFn: async (): Promise<Animal> => {
      const { data } = await api.get(`/animals/${companyId}/getAnimalById/${id}`);
      return toAnimal(data);
    },
  });
}

export type TxPayload = {
  totalTransaction: number;
  details: string;
  pictures: string[];   // ids de FileEntity
  animalId: string;
};

export function useCreateReservation(companyId: string) {
  return useMutation({
    mutationFn: async (body: TxPayload) => {
      const { data } = await api.post(`/transactions/${companyId}/reservations`, body);
      return data;
    },
  });
}

export function useCreateSale(companyId: string) {
  return useMutation({
    mutationFn: async (body: TxPayload) => {
      const { data } = await api.post(`/transactions/${companyId}/sales`, body);
      return data;
    },
  });
}