import { api } from '../utils/api';
import { MoodEntry } from '../../types';

const API_URL = '/api/moods';

export const moodService = {
  getAll: async (): Promise<MoodEntry[]> => {
    const response = await api.get(API_URL);
    return response.data;
  },

  create: async (entry: Omit<MoodEntry, 'id'>): Promise<MoodEntry> => {
    const response = await api.post(API_URL, entry);
    return response.data;
  },

  update: async (id: string, updates: Partial<MoodEntry>): Promise<MoodEntry> => {
    const response = await api.put(`${API_URL}/${id}`, updates);
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`${API_URL}/${id}`);
  }
};
