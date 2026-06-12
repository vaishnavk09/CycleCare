import { api } from '../utils/api';
import type { CycleData } from '../types';

const API_URL = '/api/cycles';

export const cleanCycleData = (cycle: CycleData) => {
  // Ensure dates are properly formatted or objects cleaned before sending
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { id, ...data } = cycle;
  return data;
};

export const cycleService = {
  getAll: async (): Promise<CycleData[]> => {
    const response = await api.get(API_URL);
    return response.data;
  },

  create: async (cycle: Omit<CycleData, 'id'>): Promise<CycleData> => {
    const response = await api.post(API_URL, cycle);
    return response.data;
  },

  update: async (id: string, updates: Partial<CycleData>): Promise<CycleData> => {
    const response = await api.put(`${API_URL}/${id}`, updates);
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`${API_URL}/${id}`);
  }
};
