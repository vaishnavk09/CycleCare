import { create } from 'zustand';
import { persist, subscribeWithSelector } from 'zustand/middleware';
import { 
  User, 
  CycleData, 
  MoodEntry, 
  AIRecommendation, 
  AIPredictions,
  Organization,
  VoiceNote
} from '../types';
import { cycleService } from '../services/cycleService';
import { moodService } from '../services/moodService';

// Chat message interface
interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

// Export data interface
interface ExportData {
  cycleData: CycleData[];
  moodEntries: MoodEntry[];
  voiceNotes: VoiceNote[];
  aiRecommendations: AIRecommendation[];
  exportedAt: string;
  version: string;
}


interface AppState {
  // User Authentication
  user: User | null;
  isAuthenticated: boolean;
  authToken: string | null;
  refreshToken: string | null;
  organization: Organization | null;

  // Data State
  cycleData: CycleData[];
  moodEntries: MoodEntry[];
  voiceNotes: VoiceNote[];
  aiRecommendations: AIRecommendation[];
  aiPredictions: AIPredictions | null;

  // UI State
  isLoading: boolean;
  currentView: string;
  sidebarOpen: boolean;
  theme: 'light' | 'dark' | 'auto';
  
  // AI State
  aiChatHistory: ChatMessage[];
  isAiProcessing: boolean;
  voiceRecording: boolean;
  
  // Error State
  error: string | null;
  
  // Actions
  setUser: (user: User | null) => void;
  setAuthentication: (token: string | null, refreshToken?: string | null) => void;
  setOrganization: (organization: Organization | null) => void;
  
  // Data Actions
  addCycleData: (cycle: CycleData) => void;
  updateCycleData: (id: string, updates: Partial<CycleData>) => void;
  deleteCycleData: (id: string) => void;
  
  addMoodEntry: (entry: MoodEntry) => void;
  updateMoodEntry: (id: string, updates: Partial<MoodEntry>) => void;
  deleteMoodEntry: (id: string) => void;
  
  addVoiceNote: (note: VoiceNote) => void;
  deleteVoiceNote: (id: string) => void;
  
  setAiRecommendations: (recommendations: AIRecommendation[]) => void;
  setAiPredictions: (predictions: AIPredictions) => void;
  
  // UI Actions
  setLoading: (loading: boolean) => void;
  setCurrentView: (view: string) => void;
  toggleSidebar: () => void;
  setTheme: (theme: 'light' | 'dark' | 'auto') => void;
  
  // AI Actions
  addChatMessage: (message: ChatMessage) => void;
  clearChatHistory: () => void;
  setAiProcessing: (processing: boolean) => void;
  setVoiceRecording: (recording: boolean) => void;
  
  // Error Actions
  setError: (error: string | null) => void;
  clearError: () => void;
  
  // Utility Actions
  reset: () => void;
  exportData: () => ExportData;
  importData: (data: Partial<ExportData>) => void;
  
  // Async Actions
  fetchUserData: () => Promise<void>;
}

const initialState = {
  // User Authentication
  user: null,
  isAuthenticated: false,
  authToken: null,
  refreshToken: null,
  organization: null,

  // Data State
  cycleData: [],
  moodEntries: [],
  voiceNotes: [],
  aiRecommendations: [],
  aiPredictions: null,

  // UI State
  isLoading: false,
  currentView: 'dashboard',
  sidebarOpen: true,
  theme: 'light' as const,
  
  // AI State
  aiChatHistory: [],
  isAiProcessing: false,
  voiceRecording: false,
  
  // Error State
  error: null,
};

export const useAppStore = create<AppState>()(
  subscribeWithSelector(
    persist(
      (set, get) => ({
        ...initialState,

        // Authentication Actions
        setUser: (user) => set({ 
          user, 
          isAuthenticated: !!user 
        }),

        setAuthentication: (token, refreshToken) => set({ 
          authToken: token,
          refreshToken: refreshToken || get().refreshToken,
          isAuthenticated: !!token 
        }),

        setOrganization: (organization) => set({ organization }),

        // Data Actions
        addCycleData: async (cycle) => {
          try {
            const newCycle = await cycleService.create(cycle);
            set((state) => ({
              cycleData: [...state.cycleData, newCycle].sort((a, b) => 
                new Date(b.startDate).getTime() - new Date(a.startDate).getTime()
              )
            }));
          } catch (error) {
            console.error('Failed to add cycle', error);
          }
        },

        updateCycleData: async (id, updates) => {
          try {
            const updatedCycle = await cycleService.update(id, updates);
             set((state) => ({
              cycleData: state.cycleData.map(cycle =>
                cycle.id === id ? updatedCycle : cycle
              )
            }));
          } catch (error) {
            console.error('Failed to update cycle', error);
          }
        },

        deleteCycleData: async (id) => {
          try {
            await cycleService.delete(id);
            set((state) => ({
              cycleData: state.cycleData.filter(cycle => cycle.id !== id)
            }));
          } catch (error) {
             console.error('Failed to delete cycle', error);
          }
        },

        addMoodEntry: async (entry) => {
          try {
            const newMood = await moodService.create(entry);
            set((state) => ({
              moodEntries: [...state.moodEntries, newMood].sort((a, b) => 
                new Date(b.date).getTime() - new Date(a.date).getTime()
              )
            }));
          } catch (error) {
             console.error('Failed to add mood', error);
          }
        },

        updateMoodEntry: (id, updates) => set((state) => ({
          moodEntries: state.moodEntries.map(entry =>
            entry.id === id ? { ...entry, ...updates } : entry
          )
        })),

        deleteMoodEntry: (id) => set((state) => ({
          moodEntries: state.moodEntries.filter(entry => entry.id !== id)
        })),

        addVoiceNote: (note) => set((state) => ({
          voiceNotes: [...state.voiceNotes, note].sort((a, b) => 
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          )
        })),

        deleteVoiceNote: (id) => set((state) => ({
          voiceNotes: state.voiceNotes.filter(note => note.id !== id)
        })),

        setAiRecommendations: (recommendations) => set({ aiRecommendations: recommendations }),

        setAiPredictions: (predictions) => set({ aiPredictions: predictions }),

        // UI Actions
        setLoading: (loading) => set({ isLoading: loading }),

        setCurrentView: (view) => set({ currentView: view }),

        toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),

        setTheme: (theme) => set({ theme }),

        // AI Actions
        addChatMessage: (message) => set((state) => ({
          aiChatHistory: [...state.aiChatHistory, {
            ...message,
            timestamp: new Date().toISOString()
          }]
        })),

        clearChatHistory: () => set({ aiChatHistory: [] }),

        setAiProcessing: (processing) => set({ isAiProcessing: processing }),

        setVoiceRecording: (recording) => set({ voiceRecording: recording }),

        // Error Actions
        setError: (error) => set({ error }),

        clearError: () => set({ error: null }),

        // Utility Actions
        reset: () => set(initialState),

        exportData: () => {
          const state = get();
          return {
            cycleData: state.cycleData,
            moodEntries: state.moodEntries,
            voiceNotes: state.voiceNotes,
            aiRecommendations: state.aiRecommendations,
            exportedAt: new Date().toISOString(),
            version: '1.0'
          };
        },

        importData: (data: Partial<ExportData>) => {
          if (data && typeof data === 'object') {
            set((state) => ({
              ...state,
              cycleData: data.cycleData || state.cycleData,
              moodEntries: data.moodEntries || state.moodEntries,
              voiceNotes: data.voiceNotes || state.voiceNotes,
              aiRecommendations: data.aiRecommendations || state.aiRecommendations,
            }));
          }
        },


        fetchUserData: async () => {
          try {
             const [cycles, moods] = await Promise.all([
               cycleService.getAll(),
               moodService.getAll()
             ]);
             set({ cycleData: cycles, moodEntries: moods });
          } catch (error) {
            console.error('Failed to fetch user data', error);
          }
        }
      }),
      {
        name: 'mycyclecare-storage',
        partialize: (state) => ({
          // Persist only essential data
          user: state.user,
          authToken: state.authToken,
          refreshToken: state.refreshToken,
          organization: state.organization,
          cycleData: state.cycleData,
          moodEntries: state.moodEntries,
          voiceNotes: state.voiceNotes,
          aiRecommendations: state.aiRecommendations,
          aiPredictions: state.aiPredictions,
          theme: state.theme,
          sidebarOpen: state.sidebarOpen,
        }),
      }
    )
  )
);

// Selectors for easy access to computed state
export const useAuth = () => useAppStore((state) => ({
  user: state.user,
  isAuthenticated: state.isAuthenticated,
  authToken: state.authToken,
  organization: state.organization,
}));

export const useCycleData = () => useAppStore((state) => ({
  cycleData: state.cycleData,
  addCycleData: state.addCycleData,
  updateCycleData: state.updateCycleData,
  deleteCycleData: state.deleteCycleData,
}));

export const useMoodData = () => useAppStore((state) => ({
  moodEntries: state.moodEntries,
  addMoodEntry: state.addMoodEntry,
  updateMoodEntry: state.updateMoodEntry,
  deleteMoodEntry: state.deleteMoodEntry,
}));

export const useAI = () => useAppStore((state) => ({
  aiRecommendations: state.aiRecommendations,
  aiPredictions: state.aiPredictions,
  aiChatHistory: state.aiChatHistory,
  isAiProcessing: state.isAiProcessing,
  voiceRecording: state.voiceRecording,
  setAiRecommendations: state.setAiRecommendations,
  setAiPredictions: state.setAiPredictions,
  addChatMessage: state.addChatMessage,
  clearChatHistory: state.clearChatHistory,
  setAiProcessing: state.setAiProcessing,
  setVoiceRecording: state.setVoiceRecording,
}));

export const useUI = () => useAppStore((state) => ({
  isLoading: state.isLoading,
  currentView: state.currentView,
  sidebarOpen: state.sidebarOpen,
  theme: state.theme,
  error: state.error,
  setLoading: state.setLoading,
  setCurrentView: state.setCurrentView,
  toggleSidebar: state.toggleSidebar,
  setTheme: state.setTheme,
  setError: state.setError,
  clearError: state.clearError,
}));

export const useVoiceNotes = () => useAppStore((state) => ({
  voiceNotes: state.voiceNotes,
  addVoiceNote: state.addVoiceNote,
  deleteVoiceNote: state.deleteVoiceNote,
}));

// Advanced selectors for computed values
export const useCurrentCycle = () => useAppStore((state) => {
  const sortedCycles = state.cycleData.sort((a, b) => 
    new Date(b.startDate).getTime() - new Date(a.startDate).getTime()
  );
  return sortedCycles[0] || null;
});

export const useRecentMoodEntries = (days: number = 7) => useAppStore((state) => {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  
  return state.moodEntries.filter(entry => 
    new Date(entry.date) >= cutoff
  ).sort((a, b) => 
    new Date(b.date).getTime() - new Date(a.date).getTime()
  );
});

export const useCycleInsights = () => useAppStore((state) => {
  const cycles = state.cycleData;
  
  if (cycles.length < 2) {
    return {
      averageCycleLength: 28,
      cycleRegularity: 'unknown',
      nextPredictedPeriod: null,
    };
  }

  // Calculate average cycle length
  const cycleLengths = cycles
    .filter(cycle => cycle.endDate)
    .map(cycle => {
      const start = new Date(cycle.startDate);
      const end = new Date(cycle.endDate!);
      return Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    });

  const averageCycleLength = cycleLengths.reduce((sum, length) => sum + length, 0) / cycleLengths.length;
  
  // Calculate regularity
  const variance = cycleLengths.reduce((sum, length) => 
    sum + Math.pow(length - averageCycleLength, 2), 0
  ) / cycleLengths.length;
  const standardDeviation = Math.sqrt(variance);
  
  let cycleRegularity: 'regular' | 'irregular' | 'unknown' = 'unknown';
  if (standardDeviation <= 2) cycleRegularity = 'regular';
  else if (standardDeviation <= 7) cycleRegularity = 'irregular';
  
  // Predict next period
  const lastCycle = cycles[0];
  let nextPredictedPeriod = null;
  if (lastCycle) {
    const lastPeriodDate = new Date(lastCycle.startDate);
    nextPredictedPeriod = new Date(lastPeriodDate);
    nextPredictedPeriod.setDate(nextPredictedPeriod.getDate() + Math.round(averageCycleLength));
  }

  return {
    averageCycleLength: Math.round(averageCycleLength),
    cycleRegularity,
    nextPredictedPeriod,
    totalCycles: cycles.length,
    standardDeviation: Math.round(standardDeviation * 10) / 10,
  };
});

export const useMoodInsights = () => useAppStore((state) => {
  const recentEntries = state.moodEntries.slice(0, 30); // Last 30 entries
  
  if (recentEntries.length === 0) {
    return {
      averageMood: 5,
      moodTrend: 'stable',
      moodVolatility: 'low',
    };
  }

  const averageMood = recentEntries.reduce((sum, entry) => sum + entry.intensity, 0) / recentEntries.length;
  
  // Calculate trend
  const firstHalf = recentEntries.slice(Math.floor(recentEntries.length / 2));
  const secondHalf = recentEntries.slice(0, Math.floor(recentEntries.length / 2));
  
  const firstHalfAvg = firstHalf.reduce((sum, entry) => sum + entry.intensity, 0) / firstHalf.length;
  const secondHalfAvg = secondHalf.reduce((sum, entry) => sum + entry.intensity, 0) / secondHalf.length;
  
  let moodTrend: 'improving' | 'declining' | 'stable' = 'stable';
  const trendDiff = secondHalfAvg - firstHalfAvg;
  if (trendDiff > 0.5) moodTrend = 'improving';
  else if (trendDiff < -0.5) moodTrend = 'declining';
  
  // Calculate volatility
  const variance = recentEntries.reduce((sum, entry) => 
    sum + Math.pow(entry.intensity - averageMood, 2), 0
  ) / recentEntries.length;
  const standardDeviation = Math.sqrt(variance);
  
  let moodVolatility: 'low' | 'moderate' | 'high' = 'low';
  if (standardDeviation > 2) moodVolatility = 'high';
  else if (standardDeviation > 1) moodVolatility = 'moderate';

  return {
    averageMood: Math.round(averageMood * 10) / 10,
    moodTrend,
    moodVolatility,
    totalEntries: recentEntries.length,
  };
});

// Subscribe to state changes for analytics and side effects
useAppStore.subscribe(
  (state) => state.user,
  (user) => {
    if (user) {
      console.log('User logged in:', user.name);
      // Track user login analytics
    } else {
      console.log('User logged out');
      // Clear sensitive data if needed
    }
  }
);

useAppStore.subscribe(
  (state) => state.cycleData,
  (cycleData) => {
    if (cycleData.length > 0) {
      // Trigger AI predictions update when cycle data changes
      console.log('Cycle data updated, triggering AI predictions');
    }
  }
);

export default useAppStore;
