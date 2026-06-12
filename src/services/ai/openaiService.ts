import { OpenAIConfig, CycleData, MoodEntry, VoiceNote } from '../../types';
import api from '../../utils/api';

interface ConversationMessage {
  role: string;
  content: string;
}

interface UserContext {
  cycleData: CycleData[];
  moodEntries: MoodEntry[];
  preferences: Record<string, unknown>;
}

interface ConversationalResponse {
  response: string;
  suggestions: string[];
  followUpQuestions: string[];
  resources: string[];
}

interface MoodAnalysisResult {
  emotions: { emotion: string; confidence: number }[];
  sentiment: { label: string; score: number };
  themes: string[];
  concerns: string[];
  suggestions: string[];
}

interface EducationalContent {
  title: string;
  content: string;
}

interface CrisisSupportResponse {
  immediateResponse: string;
  crisisResources: {
    hotlines: string[];
    emergencyServices: string[];
    onlineResources: string[];
  };
  safetyPlan: string[];
  followUpActions: string[];
}

interface WorkoutResponse {
  workoutPlan: { name: string; exercises: string[] };
  tips: string[];
}

export class OpenAIService {
  constructor(_config: OpenAIConfig) {
    // Config is accepted for interface compatibility but not used client-side.
    // All AI calls go through the backend API.
    void _config;
  }

  async generateConversationalResponse(
    message: string,
    conversationHistory: ConversationMessage[],
    userContext: UserContext
  ): Promise<ConversationalResponse> {
    try {
      const response = await api.post('/ai/chat', {
        message,
        conversationHistory,
        userContext
      });
      return response.data;
    } catch (error) {
      console.error('Conversational response error:', error);
      throw new Error('Failed to generate conversational response');
    }
  }

  async transcribeVoiceNote(_audioFile: File): Promise<VoiceNote> {
    void _audioFile;
    console.warn('Voice transcription moved to backend - requires file upload endpoint implementation');
    throw new Error('Voice transcription not yet implemented on backend');
  }

  async generateVoiceResponse(
    _text: string,
    _voice: 'alloy' | 'echo' | 'fable' | 'onyx' | 'nova' | 'shimmer' = 'nova'
  ): Promise<ArrayBuffer> {
    void _text;
    void _voice;
    console.warn('Voice generation moved to backend');
    throw new Error('Voice generation not yet implemented on backend');
  }

  async analyzeMoodText(text: string): Promise<MoodAnalysisResult> {
    try {
      const response = await api.post('/ai/mood-analysis', { text });
      return response.data;
    } catch (error) {
      console.error('Mood analysis error:', error);
      throw new Error('Failed to analyze mood text');
    }
  }

  async generateEducationalContent(
    _topic: string,
    _userLevel: string
  ): Promise<EducationalContent> {
    void _topic;
    void _userLevel;
    console.warn('Educational content generation not implemented');
    return { title: 'Feature Unavailable', content: 'This feature is currently being upgraded.' };
  }

  async provideCrisisSupport(_urgentMessage: string): Promise<CrisisSupportResponse> {
    void _urgentMessage;
    console.warn('Crisis support not implemented');
    return {
      immediateResponse: 'Please contact emergency services immediately.',
      crisisResources: { hotlines: [], emergencyServices: [], onlineResources: [] },
      safetyPlan: [],
      followUpActions: []
    };
  }

  async generatePersonalizedWorkout(
    _cyclePhase: string,
    _fitnessLevel: string,
    _preferences: string[],
    _symptoms: string[]
  ): Promise<WorkoutResponse> {
    void _cyclePhase;
    void _fitnessLevel;
    void _preferences;
    void _symptoms;
    console.warn('Workout generation not implemented');
    return { workoutPlan: { name: 'Standard Workout', exercises: [] }, tips: [] };
  }
}

export default OpenAIService;
