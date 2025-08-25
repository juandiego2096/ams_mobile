import { api } from '@/services/api';
import { useQuery } from '@tanstack/react-query';
import { toBreedGroup } from '../adapters';
import type { BreedGroup } from '../types';

export function useAvailablesGroupByBreed(companyId?: string) {
  return useQuery({
    queryKey: ['availables-grouped', companyId],
    enabled: !!companyId,
    queryFn: async (): Promise<BreedGroup[]> => {
      const { data } = await api.get(`/animals/${companyId}/getAvailablesGroupByBreed`);
      return (data ?? []).map(toBreedGroup);
    },
  });
}