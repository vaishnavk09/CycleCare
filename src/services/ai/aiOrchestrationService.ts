/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
import ClaudeService from './claudeService';
import OpenAIService from './openaiService';
import MLPredictionService from './mlPredictionService';
import SentimentAnalysisService from './sentimentService';
import VoiceRecognitionService from './voiceService';
import { 
  AIServiceConfig, 
  User, 
  CycleData, 
  MoodEntry, 
  AIRecommendation,
  AIPredictions,
  VoiceNote 
} from '../../types';

export class AIOrchestrationService {
  private claude: ClaudeService | null = null;
  private openai: OpenAIService | null = null;
  private mlService: MLPredictionService | null = null;
  private sentimentService: SentimentAnalysisService;
  private voiceService: VoiceRecognitionService;
  private isInitialized: boolean = false;

  constructor(config?: AIServiceConfig) {
    this.sentimentService = new SentimentAnalysisService();
    this.voiceService = new VoiceRecognitionService();

    if (config) {
      this.initializeServices(config);
    }
  }

  private async initializeServices(config: AIServiceConfig): Promise<void> {
    try {
      // Initialize Claude service
      if (config.claude.apiKey) {
        this.claude = new ClaudeService(config.claude);
      }

      // Initialize OpenAI service
      if (config.openai.apiKey) {
        this.openai = new OpenAIService(config.openai);
      }

      // Initialize ML service
      this.mlService = new MLPredictionService(config.tensorflow);
      await this.mlService.initialize();

      this.isInitialized = true;
      console.log('AI Orchestration Service initialized successfully');
    } catch (error) {
      console.error('Failed to initialize AI services:', error);
      throw error;
    }
  }

  // Comprehensive health analysis combining all AI services
  async generateComprehensiveHealthAnalysis(user: User): Promise<{
    predictions: AIPredictions;
    recommendations: AIRecommendation[];
    moodInsights: any;
    riskAssessment: any;
    conversationalSummary: string;
  }> {
    this.ensureInitialized();

    try {
      const { cycleData, moodEntries, healthProfile } = user;

      // Run all analyses in parallel for efficiency
      const [
        predictions,
        claudeRecommendations,
        moodInsights,
        sentimentPatterns
      ] = await Promise.all([
        this.mlService?.generateComprehensivePredictions(cycleData, moodEntries),
        this.claude?.generateHealthRecommendations(cycleData, moodEntries, healthProfile),
        this.sentimentService.generateMoodInsights(moodEntries),
        this.sentimentService.detectEmotionalPatterns(moodEntries)
      ]);

      // Generate conversational summary
      const conversationalSummary = await this.generateConversationalSummary(
        user,
        predictions,
        moodInsights
      );

      // Assess overall risk factors
      const riskAssessment = await this.assessOverallRisk(
        cycleData,
        moodEntries,
        sentimentPatterns
      );

      return {
        predictions: predictions || this.createFallbackPredictions(),
        recommendations: claudeRecommendations || [],
        moodInsights,
        riskAssessment,
        conversationalSummary
      };
    } catch (error) {
      console.error('Comprehensive health analysis error:', error);
      throw new Error('Failed to generate comprehensive health analysis');
    }
  }

  // Smart conversational assistant
  async handleConversation(
    message: string,
    conversationHistory: any[],
    user: User
  ): Promise<{
    response: string;
    suggestions: string[];
    followUpQuestions: string[];
    resources: string[];
    actionItems: string[];
  }> {
    try {
      const userContext = {
        cycleData: user.cycleData,
        moodEntries: user.moodEntries,
        preferences: user.preferences
      };

      // Use OpenAI for conversational responses
      const conversationalResponse = await this.openai?.generateConversationalResponse(
        message,
        conversationHistory,
        userContext
      );

      // Enhance with Claude for medical insights if health-related
      let enhancedResponse = conversationalResponse;
      if (this.isHealthRelatedQuery(message)) {
        const claudeInsights = await this.claude?.answerHealthQuestion(
          message,
          userContext
        );
        
        if (claudeInsights) {
          enhancedResponse = {
            ...conversationalResponse,
            response: `${conversationalResponse?.response}\n\n${claudeInsights.answer}`,
            resources: [...(conversationalResponse?.resources || []), ...claudeInsights.sources]
          };
        }
      }

      // Add personalized action items
      const actionItems = await this.generateActionItems(message, user);

      return {
        response: enhancedResponse?.response || 'I understand you\'re reaching out. How can I help you today?',
        suggestions: enhancedResponse?.suggestions || [],
        followUpQuestions: enhancedResponse?.followUpQuestions || [],
        resources: enhancedResponse?.resources || [],
        actionItems
      };
    } catch (error) {
      console.error('Conversation handling error:', error);
      return this.createFallbackConversationResponse();
    }
  }

  // Voice-powered symptom logging
  async processVoiceSymptomLog(audioBlob: Blob): Promise<{
    transcript: string;
    extractedSymptoms: any[];
    suggestions: string[];
    voiceNote: VoiceNote;
  }> {
    try {
      // Transcribe audio using OpenAI Whisper
      const audioFile = new File([audioBlob], 'symptom-log.wav', { type: 'audio/wav' });
      const voiceNote = await this.openai?.transcribeVoiceNote(audioFile);

      if (!voiceNote) {
        throw new Error('Failed to transcribe audio');
      }

      // Parse voice commands for symptoms
      const voiceCommand = this.voiceService.parseVoiceCommand(voiceNote.transcript);
      
      let extractedSymptoms: any[] = [];
      if (voiceCommand.type === 'symptom') {
        extractedSymptoms = [voiceCommand.data];
      }

      // Generate AI suggestions based on symptoms
      const suggestions = await this.generateSymptomSuggestions(extractedSymptoms);

      return {
        transcript: voiceNote.transcript,
        extractedSymptoms,
        suggestions,
        voiceNote
      };
    } catch (error) {
      console.error('Voice symptom processing error:', error);
      throw new Error('Failed to process voice symptom log');
    }
  }

  // AI-powered mood analysis with voice support
  async analyzeVoiceMoodEntry(audioBlob: Blob): Promise<{
    transcript: string;
    moodAnalysis: any;
    sentimentAnalysis: any;
    recommendations: string[];
    voiceNote: VoiceNote;
  }> {
    try {
      // Transcribe audio
      const audioFile = new File([audioBlob], 'mood-entry.wav', { type: 'audio/wav' });
      const voiceNote = await this.openai?.transcribeVoiceNote(audioFile);

      if (!voiceNote) {
        throw new Error('Failed to transcribe audio');
      }

      // Analyze mood from transcript
      const moodAnalysis = await this.openai?.analyzeMoodText(voiceNote.transcript);
      
      // Perform sentiment analysis
      const mockMoodEntry: MoodEntry = {
        id: 'temp',
        date: new Date().toISOString(),
        mood: 'neutral',
        intensity: 5,
        notes: voiceNote.transcript,
        sentimentAnalysis: {
          score: 0,
          magnitude: 0,
          emotions: [],
          keywords: [],
          trends: []
        },
        createdAt: new Date().toISOString()
      };
      
      const sentimentAnalysis = await this.sentimentService.analyzeMoodEntry(mockMoodEntry);

      // Generate personalized recommendations
      const recommendations = await this.generateMoodRecommendations(
        moodAnalysis,
        sentimentAnalysis
      );

      return {
        transcript: voiceNote.transcript,
        moodAnalysis,
        sentimentAnalysis,
        recommendations,
        voiceNote
      };
    } catch (error) {
      console.error('Voice mood analysis error:', error);
      throw new Error('Failed to analyze voice mood entry');
    }
  }

  // Crisis detection and intervention
  async assessCrisisRisk(
    moodEntry: MoodEntry,
    recentMoodHistory: MoodEntry[],
    user: User
  ): Promise<{
    riskLevel: 'low' | 'medium' | 'high' | 'critical';
    interventions: string[];
    resources: any;
    supportMessage: string;
    requiresImmediateAttention: boolean;
  }> {
    try {
      // Analyze text for crisis signals
      const crisisAnalysis = await this.sentimentService.analyzeTextForCrisisSignals(
        moodEntry.notes || ''
      );

      // Get AI support response
      const aiSupport = await this.claude?.provideMentalHealthSupport(
        moodEntry,
        recentMoodHistory,
        this.getCurrentCyclePhase(user.cycleData)
      );

      // Emergency crisis support if needed
      let emergencySupport = null;
      if (crisisAnalysis.riskLevel === 'critical') {
        emergencySupport = await this.openai?.provideCrisisSupport(
          moodEntry.notes || '',
          user.preferences.location
        );
      }

      return {
        riskLevel: crisisAnalysis.riskLevel,
        interventions: crisisAnalysis.supportRecommendations,
        resources: emergencySupport?.crisisResources || {},
        supportMessage: aiSupport?.supportMessage || 'We\'re here to support you through this difficult time.',
        requiresImmediateAttention: crisisAnalysis.urgentIntervention
      };
    } catch (error) {
      console.error('Crisis assessment error:', error);
      // Return safe fallback for crisis situations
      return {
        riskLevel: 'medium',
        interventions: ['Please consider reaching out to a mental health professional'],
        resources: {
          hotlines: [{ name: 'Crisis Text Line', number: '741741', available: '24/7' }],
          emergencyServices: [{ name: 'Emergency Services', number: '911', when: 'If in immediate danger' }]
        },
        supportMessage: 'Your wellbeing is important. Please don\'t hesitate to reach out for support.',
        requiresImmediateAttention: false
      };
    }
  }

  // Personalized cycle education
  async generateEducationalContent(
    topic: string,
    user: User
  ): Promise<{
    title: string;
    content: string;
    keyPoints: string[];
    actionItems: string[];
    resources: string[];
    quiz: any[];
    personalizedTips: string[];
  }> {
    try {
      const userLevel = user.preferences.ai?.learningRate === 'fast' ? 'advanced' : 
                        user.preferences.ai?.learningRate === 'slow' ? 'basic' : 'intermediate';

      const personalizedContext = {
        cycleData: user.cycleData.slice(-3), // Last 3 cycles
        preferences: user.preferences,
        healthProfile: user.healthProfile
      };

      const educationalContent = await this.openai?.generateEducationalContent(
        topic,
        userLevel,
        personalizedContext
      );

      // Add personalized tips based on user's data
      const personalizedTips = await this.generatePersonalizedTips(topic, user);

      return {
        ...educationalContent,
        personalizedTips
      } as any;
    } catch (error) {
      console.error('Educational content generation error:', error);
      throw new Error('Failed to generate educational content');
    }
  }

  // AI-powered workout recommendations
  async generatePersonalizedWorkout(
    user: User,
    currentDate: string = new Date().toISOString()
  ): Promise<{
    workout: any;
    explanation: string;
    modifications: string[];
    benefits: string[];
  }> {
    try {
      const cyclePhase = this.getCurrentCyclePhase(user.cycleData, currentDate);
      const recentSymptoms = this.getRecentSymptoms(user.cycleData);
      const fitnessLevel = user.healthProfile.lifestyle?.exerciseFrequency > 4 ? 'advanced' : 
                          user.healthProfile.lifestyle?.exerciseFrequency > 2 ? 'intermediate' : 'beginner';
      
      const preferences = this.extractFitnessPreferences(user);

      const workout = await this.openai?.generatePersonalizedWorkout(
        cyclePhase,
        fitnessLevel,
        preferences,
        recentSymptoms
      );

      return {
        workout: workout?.workoutPlan,
        explanation: `This workout is designed for your ${cyclePhase} phase, considering your current symptoms and fitness level.`,
        modifications: workout?.modifications || [],
        benefits: workout?.benefits || []
      };
    } catch (error) {
      console.error('Workout generation error:', error);
      throw new Error('Failed to generate personalized workout');
    }
  }

  // Helper methods
  private ensureInitialized(): void {
    if (!this.isInitialized) {
      console.warn('AI services not fully initialized. Some features may be limited.');
    }
  }

  private isHealthRelatedQuery(message: string): boolean {
    const healthKeywords = [
      'symptom', 'pain', 'cycle', 'period', 'health', 'medical', 'doctor',
      'cramps', 'headache', 'mood', 'depression', 'anxiety', 'stress'
    ];
    
    const lowerMessage = message.toLowerCase();
    return healthKeywords.some(keyword => lowerMessage.includes(keyword));
  }

  private async generateActionItems(message: string, user: User): Promise<string[]> {
    const actionItems: string[] = [];
    
    if (message.toLowerCase().includes('symptom')) {
      actionItems.push('Log this symptom in your tracker');
      actionItems.push('Note any triggers or relief methods');
    }
    
    if (message.toLowerCase().includes('mood') || message.toLowerCase().includes('feeling')) {
      actionItems.push('Record your mood in the journal');
      actionItems.push('Consider mindfulness or relaxation techniques');
    }

    // Add cycle-specific actions
    const cyclePhase = this.getCurrentCyclePhase(user.cycleData);
    if (cyclePhase === 'luteal') {
      actionItems.push('Focus on self-care and stress management');
    }

    return actionItems;
  }

  private async generateConversationalSummary(
    user: User,
    predictions: any,
    moodInsights: any
  ): Promise<string> {
    const cyclePhase = this.getCurrentCyclePhase(user.cycleData);
    const avgMood = user.moodEntries.length > 0 ? 
      user.moodEntries.reduce((sum, entry) => sum + entry.intensity, 0) / user.moodEntries.length : 5;

    let summary = `Based on your data, you're currently in your ${cyclePhase} phase. `;
    
    if (predictions?.nextPeriodDate) {
      summary += `Your next period is predicted for ${predictions.nextPeriodDate}. `;
    }

    if (avgMood >= 7) {
      summary += 'Your mood has been quite positive recently. ';
    } else if (avgMood < 4) {
      summary += 'I notice your mood has been challenging lately. ';
    }

    summary += 'I\'m here to support you on your wellness journey.';

    return summary;
  }

  private async assessOverallRisk(
    cycleData: CycleData[],
    moodEntries: MoodEntry[],
    sentimentPatterns: any
  ): Promise<any> {
    const risks: any[] = [];
    
    // Check for cycle irregularities
    if (cycleData.length >= 3) {
      const cycleLengths = cycleData.map(cycle => {
        if (cycle.endDate) {
          const start = new Date(cycle.startDate);
          const end = new Date(cycle.endDate);
          return Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
        }
        return 28; // Default
      });
      
      const avgLength = cycleLengths.reduce((sum, length) => sum + length, 0) / cycleLengths.length;
      const variance = cycleLengths.reduce((sum, length) => sum + Math.pow(length - avgLength, 2), 0) / cycleLengths.length;
      
      if (variance > 49) { // More than 7 days standard deviation
        risks.push({
          type: 'cycle_irregularity',
          severity: 'medium',
          description: 'Irregular cycle patterns detected',
          recommendation: 'Consider consulting with a healthcare provider'
        });
      }
    }

    // Check for mood concerns
    if (sentimentPatterns.emotionalVolatility > 0.7) {
      risks.push({
        type: 'emotional_volatility',
        severity: 'medium',
        description: 'High emotional volatility detected',
        recommendation: 'Consider stress management techniques or counseling'
      });
    }

    return {
      risks,
      overallRiskLevel: risks.length > 2 ? 'high' : risks.length > 0 ? 'medium' : 'low'
    };
  }

  private getCurrentCyclePhase(cycleData: CycleData[], targetDate?: string): string {
    if (cycleData.length === 0) return 'unknown';
    
    const lastCycle = cycleData[cycleData.length - 1];
    const lastPeriodDate = new Date(lastCycle.startDate);
    const currentDate = targetDate ? new Date(targetDate) : new Date();
    
    const daysSinceLastPeriod = Math.round((currentDate.getTime() - lastPeriodDate.getTime()) / (1000 * 60 * 60 * 24));
    
    if (daysSinceLastPeriod <= 5) return 'menstrual';
    if (daysSinceLastPeriod <= 14) return 'follicular';
    if (daysSinceLastPeriod <= 16) return 'ovulation';
    if (daysSinceLastPeriod <= 28) return 'luteal';
    
    return 'unknown';
  }

  private getRecentSymptoms(cycleData: CycleData[]): string[] {
    if (cycleData.length === 0) return [];
    
    const recentCycles = cycleData.slice(-2);
    const symptoms = new Set<string>();
    
    recentCycles.forEach(cycle => {
      cycle.symptoms.forEach(symptom => {
        symptoms.add(symptom.type);
      });
    });
    
    return Array.from(symptoms);
  }

  private extractFitnessPreferences(user: User): string[] {
    // Extract from user preferences or provide defaults
    return ['low impact', 'yoga', 'walking'];
  }

  private async generateSymptomSuggestions(symptoms: any[]): Promise<string[]> {
    const suggestions: string[] = [];
    
    symptoms.forEach(symptom => {
      switch (symptom.type) {
        case 'cramps':
          suggestions.push('Try heat therapy or gentle stretching');
          break;
        case 'headache':
          suggestions.push('Stay hydrated and consider rest in a dark room');
          break;
        case 'fatigue':
          suggestions.push('Ensure adequate sleep and consider iron-rich foods');
          break;
        default:
          suggestions.push('Monitor symptom patterns and consider noting triggers');
      }
    });
    
    return suggestions;
  }

  private async generateMoodRecommendations(
    moodAnalysis: any,
    sentimentAnalysis: any
  ): Promise<string[]> {
    const recommendations: string[] = [];
    
    if (sentimentAnalysis.score < -0.3) {
      recommendations.push('Consider practicing mindfulness or meditation');
      recommendations.push('Reach out to supportive friends or family');
    }
    
    if (moodAnalysis?.emotions?.some((e: any) => e.emotion === 'anxiety')) {
      recommendations.push('Try deep breathing exercises');
      recommendations.push('Consider gentle physical activity');
    }
    
    return recommendations;
  }

  private async generatePersonalizedTips(topic: string, user: User): Promise<string[]> {
    const tips: string[] = [];
    const cyclePhase = this.getCurrentCyclePhase(user.cycleData);
    
    // Add cycle-specific tips
    if (cyclePhase === 'luteal' && topic.includes('symptom')) {
      tips.push('Focus on magnesium-rich foods to help with PMS symptoms');
    }
    
    if (cyclePhase === 'follicular' && topic.includes('exercise')) {
      tips.push('This is a great time for higher intensity workouts');
    }
    
    return tips;
  }

  private createFallbackPredictions(): AIPredictions {
    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 7);
    
    return {
      nextPeriodDate: nextWeek.toISOString().split('T')[0],
      fertilityWindow: {
        ovulationDate: nextWeek.toISOString().split('T')[0],
        fertileStart: nextWeek.toISOString().split('T')[0],
        fertileEnd: nextWeek.toISOString().split('T')[0],
        confidence: 0.5
      },
      symptomPredictions: [],
      cycleLength: 28,
      riskFactors: [],
      recommendations: []
    };
  }

  private createFallbackConversationResponse(): {
    response: string;
    suggestions: string[];
    followUpQuestions: string[];
    resources: string[];
    actionItems: string[];
  } {
    return {
      response: 'I\'m here to help you with your wellness journey. What would you like to know?',
      suggestions: ['Track your symptoms', 'Log your mood', 'Learn about your cycle'],
      followUpQuestions: ['How are you feeling today?', 'Any symptoms to report?'],
      resources: [],
      actionItems: ['Consider logging your current state']
    };
  }
}

export default AIOrchestrationService;
