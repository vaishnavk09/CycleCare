import { ClaudeConfig, AIRecommendation, CycleData, MoodEntry, HealthProfile } from '../../types';
import api from '../../utils/api';

interface PersonalizedInsightsResult {
  insights: string[];
  recommendations: AIRecommendation[];
  riskFactors: string[];
  achievements: string[];
}

interface CyclePatternResult {
  patterns: string[];
  insights: string[];
  concerns: string[];
  recommendations: AIRecommendation[];
}

interface MentalHealthSupportResult {
  supportMessage: string;
  copingStrategies: string[];
  resources: string[];
  urgencyLevel: 'low' | 'medium' | 'high' | 'critical';
}

interface HealthQuestionResult {
  answer: string;
  sources: string[];
  followUpQuestions: string[];
  confidence: number;
}

export class ClaudeService {
  constructor(_config: ClaudeConfig) {
    // Config is accepted for interface compatibility but not used client-side.
    // All AI calls go through the backend API.
    void _config;
  }

  async generateHealthRecommendations(
    cycleData: CycleData[],
    moodEntries: MoodEntry[],
    healthProfile: HealthProfile
  ): Promise<AIRecommendation[]> {
    try {
      const response = await api.post('/ai/health-insights', {
        cycleData,
        moodEntries,
        healthProfile
      });
      return response.data.recommendations || [];
    } catch (error) {
      console.error('Health recommendations error:', error);
      return [];
    }
  }

  async analyzeCyclePatterns(cycleData: CycleData[]): Promise<CyclePatternResult> {
    console.warn('Cycle analysis using general health insights endpoint');
    try {
      const response = await api.post('/ai/health-insights', {
        cycleData,
        moodEntries: [],
        healthProfile: {} as Partial<HealthProfile>
      });
      const recs: AIRecommendation[] = response.data.recommendations || [];
      return {
        patterns: [],
        insights: recs.map((r) => r.description).slice(0, 3),
        concerns: [],
        recommendations: recs
      };
    } catch {
      return { patterns: [], insights: [], concerns: [], recommendations: [] };
    }
  }

  async generatePersonalizedInsights(
    _userId: string,
    cycleData: CycleData[],
    moodEntries: MoodEntry[],
    healthProfile: HealthProfile
  ): Promise<PersonalizedInsightsResult> {
    void _userId;
    try {
      const response = await api.post('/ai/health-insights', {
        cycleData,
        moodEntries,
        healthProfile
      });
      const recs: AIRecommendation[] = response.data.recommendations || [];
      return {
        insights: recs.map((r) => r.description).slice(0, 5),
        recommendations: recs,
        riskFactors: [],
        achievements: []
      };
    } catch {
      return { insights: [], recommendations: [], riskFactors: [], achievements: [] };
    }
  }

  async provideMentalHealthSupport(
    _moodEntry: MoodEntry,
    _recentMoodHistory: MoodEntry[],
    _cyclePhase: string
  ): Promise<MentalHealthSupportResult> {
    void _moodEntry;
    void _recentMoodHistory;
    void _cyclePhase;
    return {
      supportMessage: 'Support feature is currently being upgraded.',
      copingStrategies: ['Deep breathing', 'Rest'],
      resources: [],
      urgencyLevel: 'low'
    };
  }

  async answerHealthQuestion(
    question: string,
    userContext: Record<string, unknown>
  ): Promise<HealthQuestionResult> {
    try {
      const response = await api.post('/ai/chat', {
        message: question,
        userContext
      });
      return {
        answer: response.data.response,
        sources: [],
        followUpQuestions: [],
        confidence: 0.8
      };
    } catch {
      return { answer: 'Service unavailable', sources: [], followUpQuestions: [], confidence: 0 };
    }
  }
}

export default ClaudeService;
