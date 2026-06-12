/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
import Sentiment from 'sentiment';
import { SentimentAnalysis, MoodEntry, EmotionScore, MoodTrend } from '../../types';

export class SentimentAnalysisService {
  private sentiment: Sentiment;
  private emotionKeywords: Record<string, string[]>;

  constructor() {
    this.sentiment = new Sentiment();
    this.initializeEmotionKeywords();
  }

  async analyzeMoodEntry(moodEntry: MoodEntry): Promise<SentimentAnalysis> {
    const text = moodEntry.notes || '';
    
    try {
      const sentimentResult = this.sentiment.analyze(text);
      const emotions = this.extractEmotions(text);
      const keywords = this.extractKeywords(text, sentimentResult);
      const trends = this.analyzeMoodTrends([moodEntry]);

      return {
        score: this.normalizeSentimentScore(sentimentResult.score),
        magnitude: this.calculateMagnitude(sentimentResult),
        emotions,
        keywords,
        trends
      };
    } catch (error) {
      console.error('Sentiment analysis error:', error);
      return this.createFallbackAnalysis();
    }
  }

  async analyzeMoodTrends(moodEntries: MoodEntry[]): Promise<MoodTrend[]> {
    if (moodEntries.length < 7) {
      return [];
    }

    const trends: MoodTrend[] = [];
    
    // Weekly trend
    const weeklyTrend = this.calculateTrendForPeriod(moodEntries, 'week');
    if (weeklyTrend) trends.push(weeklyTrend);
    
    // Monthly trend
    const monthlyTrend = this.calculateTrendForPeriod(moodEntries, 'month');
    if (monthlyTrend) trends.push(monthlyTrend);
    
    // Cycle-based trend (if applicable)
    const cycleTrend = this.calculateTrendForPeriod(moodEntries, 'cycle');
    if (cycleTrend) trends.push(cycleTrend);
    
    return trends;
  }

  async detectEmotionalPatterns(moodEntries: MoodEntry[]): Promise<{
    dominantEmotions: EmotionScore[];
    emotionalVolatility: number;
    positiveRatio: number;
    stressIndicators: string[];
    copingStrategies: string[];
  }> {
    try {
      const analyses = await Promise.all(
        moodEntries.map(entry => this.analyzeMoodEntry(entry))
      );

      const dominantEmotions = this.aggregateEmotions(analyses);
      const emotionalVolatility = this.calculateEmotionalVolatility(analyses);
      const positiveRatio = this.calculatePositiveRatio(analyses);
      const stressIndicators = this.identifyStressIndicators(moodEntries, analyses);
      const copingStrategies = this.suggestCopingStrategies(dominantEmotions, stressIndicators);

      return {
        dominantEmotions,
        emotionalVolatility,
        positiveRatio,
        stressIndicators,
        copingStrategies
      };
    } catch (error) {
      console.error('Emotional patterns detection error:', error);
      return this.createFallbackPatterns();
    }
  }

  async analyzeTextForCrisisSignals(text: string): Promise<{
    riskLevel: 'low' | 'medium' | 'high' | 'critical';
    crisisKeywords: string[];
    supportRecommendations: string[];
    urgentIntervention: boolean;
  }> {
    const crisisKeywords = [
      'suicide', 'kill myself', 'end it all', 'no point', 'hopeless',
      'worthless', 'can\'t go on', 'want to die', 'self-harm', 'hurt myself'
    ];

    const highRiskKeywords = [
      'depressed', 'overwhelming', 'can\'t cope', 'falling apart',
      'breaking down', 'lost', 'empty', 'numb'
    ];

    const mediumRiskKeywords = [
      'stressed', 'anxious', 'worried', 'sad', 'tired', 'frustrated'
    ];

    const lowerText = text.toLowerCase();
    const foundCrisisKeywords = crisisKeywords.filter(keyword => 
      lowerText.includes(keyword)
    );
    const foundHighRiskKeywords = highRiskKeywords.filter(keyword => 
      lowerText.includes(keyword)
    );
    const foundMediumRiskKeywords = mediumRiskKeywords.filter(keyword => 
      lowerText.includes(keyword)
    );

    let riskLevel: 'low' | 'medium' | 'high' | 'critical' = 'low';
    let urgentIntervention = false;
    let supportRecommendations: string[] = [];

    if (foundCrisisKeywords.length > 0) {
      riskLevel = 'critical';
      urgentIntervention = true;
      supportRecommendations = [
        'Contact emergency services immediately (911)',
        'Reach out to National Suicide Prevention Lifeline (988)',
        'Contact a trusted friend, family member, or mental health professional',
        'Go to the nearest emergency room'
      ];
    } else if (foundHighRiskKeywords.length >= 2) {
      riskLevel = 'high';
      supportRecommendations = [
        'Consider speaking with a mental health professional',
        'Reach out to a crisis helpline',
        'Connect with trusted support network',
        'Practice immediate self-care and safety planning'
      ];
    } else if (foundMediumRiskKeywords.length >= 2 || foundHighRiskKeywords.length > 0) {
      riskLevel = 'medium';
      supportRecommendations = [
        'Consider counseling or therapy',
        'Practice stress-reduction techniques',
        'Maintain social connections',
        'Focus on self-care activities'
      ];
    } else {
      supportRecommendations = [
        'Continue healthy coping strategies',
        'Maintain regular self-care routine',
        'Stay connected with support network'
      ];
    }

    return {
      riskLevel,
      crisisKeywords: [...foundCrisisKeywords, ...foundHighRiskKeywords],
      supportRecommendations,
      urgentIntervention
    };
  }

  async generateMoodInsights(moodEntries: MoodEntry[]): Promise<{
    summary: string;
    patterns: string[];
    recommendations: string[];
    triggers: string[];
    positiveTrends: string[];
  }> {
    try {
      const analyses = await Promise.all(
        moodEntries.map(entry => this.analyzeMoodEntry(entry))
      );

      const patterns = this.identifyMoodPatterns(moodEntries, analyses);
      const triggers = this.identifyMoodTriggers(moodEntries, analyses);
      const positiveTrends = this.identifyPositiveTrends(analyses);
      const recommendations = this.generateMoodRecommendations(patterns, triggers);
      const summary = this.generateMoodSummary(moodEntries, analyses);

      return {
        summary,
        patterns,
        recommendations,
        triggers,
        positiveTrends
      };
    } catch (error) {
      console.error('Mood insights generation error:', error);
      return this.createFallbackInsights();
    }
  }

  private initializeEmotionKeywords(): void {
    this.emotionKeywords = {
      joy: ['happy', 'joyful', 'excited', 'elated', 'cheerful', 'delighted', 'content'],
      sadness: ['sad', 'depressed', 'down', 'melancholy', 'blue', 'gloomy', 'unhappy'],
      anger: ['angry', 'furious', 'mad', 'irritated', 'annoyed', 'frustrated', 'rage'],
      fear: ['afraid', 'scared', 'anxious', 'worried', 'nervous', 'fearful', 'terrified'],
      surprise: ['surprised', 'amazed', 'astonished', 'shocked', 'stunned'],
      disgust: ['disgusted', 'revolted', 'repulsed', 'sickened'],
      anticipation: ['excited', 'eager', 'hopeful', 'optimistic', 'expectant'],
      trust: ['trusting', 'confident', 'secure', 'comfortable', 'safe']
    };
  }

  private normalizeSentimentScore(score: number): number {
    // Normalize sentiment score to -1 to 1 range
    return Math.max(-1, Math.min(1, score / 10));
  }

  private calculateMagnitude(sentimentResult: any): number {
    // Calculate magnitude based on comparative and tokens
    const wordCount = sentimentResult.tokens.length;
    const comparativeScore = Math.abs(sentimentResult.comparative);
    return Math.min(1, comparativeScore * Math.log(wordCount + 1) / 5);
  }

  private extractEmotions(text: string): EmotionScore[] {
    const emotions: EmotionScore[] = [];
    const lowerText = text.toLowerCase();

    for (const [emotion, keywords] of Object.entries(this.emotionKeywords)) {
      let score = 0;
      for (const keyword of keywords) {
        if (lowerText.includes(keyword)) {
          score += 1;
        }
      }
      
      if (score > 0) {
        emotions.push({
          emotion,
          score: Math.min(1, score / keywords.length)
        });
      }
    }

    return emotions.sort((a, b) => b.score - a.score);
  }

  private extractKeywords(text: string, sentimentResult: any): string[] {
    const words = sentimentResult.tokens || [];
    const positiveWords = sentimentResult.positive || [];
    const negativeWords = sentimentResult.negative || [];
    
    return [...positiveWords, ...negativeWords].slice(0, 10);
  }

  private calculateTrendForPeriod(
    moodEntries: MoodEntry[], 
    period: 'week' | 'month' | 'cycle'
  ): MoodTrend | null {
    const now = new Date();
    let cutoffDate: Date;

    switch (period) {
      case 'week':
        cutoffDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'month':
        cutoffDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case 'cycle':
        cutoffDate = new Date(now.getTime() - 28 * 24 * 60 * 60 * 1000);
        break;
    }

    const periodEntries = moodEntries.filter(entry => 
      new Date(entry.date) >= cutoffDate
    );

    if (periodEntries.length < 3) return null;

    const firstHalf = periodEntries.slice(0, Math.floor(periodEntries.length / 2));
    const secondHalf = periodEntries.slice(Math.floor(periodEntries.length / 2));

    const firstHalfAvg = this.calculateAverageMoodIntensity(firstHalf);
    const secondHalfAvg = this.calculateAverageMoodIntensity(secondHalf);

    const change = secondHalfAvg - firstHalfAvg;
    let trend: 'improving' | 'declining' | 'stable';

    if (change > 0.5) trend = 'improving';
    else if (change < -0.5) trend = 'declining';
    else trend = 'stable';

    return {
      period,
      trend,
      change
    };
  }

  private calculateAverageMoodIntensity(moodEntries: MoodEntry[]): number {
    if (moodEntries.length === 0) return 5;
    
    const total = moodEntries.reduce((sum, entry) => sum + entry.intensity, 0);
    return total / moodEntries.length;
  }

  private aggregateEmotions(analyses: SentimentAnalysis[]): EmotionScore[] {
    const emotionTotals: Record<string, number> = {};
    const emotionCounts: Record<string, number> = {};

    analyses.forEach(analysis => {
      analysis.emotions.forEach(emotion => {
        emotionTotals[emotion.emotion] = (emotionTotals[emotion.emotion] || 0) + emotion.score;
        emotionCounts[emotion.emotion] = (emotionCounts[emotion.emotion] || 0) + 1;
      });
    });

    return Object.entries(emotionTotals)
      .map(([emotion, total]) => ({
        emotion,
        score: total / emotionCounts[emotion]
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
  }

  private calculateEmotionalVolatility(analyses: SentimentAnalysis[]): number {
    const scores = analyses.map(analysis => analysis.score);
    if (scores.length < 2) return 0;

    const mean = scores.reduce((sum, score) => sum + score, 0) / scores.length;
    const variance = scores.reduce((sum, score) => sum + Math.pow(score - mean, 2), 0) / scores.length;
    
    return Math.sqrt(variance);
  }

  private calculatePositiveRatio(analyses: SentimentAnalysis[]): number {
    if (analyses.length === 0) return 0.5;
    
    const positiveCount = analyses.filter(analysis => analysis.score > 0).length;
    return positiveCount / analyses.length;
  }

  private identifyStressIndicators(moodEntries: MoodEntry[], analyses: SentimentAnalysis[]): string[] {
    const indicators: string[] = [];
    
    const recentNegative = analyses.slice(-7).filter(analysis => analysis.score < -0.3);
    if (recentNegative.length >= 4) {
      indicators.push('Consistent negative mood patterns');
    }

    const stressKeywords = ['stress', 'overwhelmed', 'pressure', 'burden', 'exhausted'];
    const hasStressKeywords = moodEntries.some(entry => 
      entry.notes && stressKeywords.some(keyword => 
        entry.notes!.toLowerCase().includes(keyword)
      )
    );
    
    if (hasStressKeywords) {
      indicators.push('Stress-related language detected');
    }

    return indicators;
  }

  private suggestCopingStrategies(emotions: EmotionScore[], stressIndicators: string[]): string[] {
    const strategies: string[] = [];
    
    const dominantEmotion = emotions[0]?.emotion;
    
    switch (dominantEmotion) {
      case 'sadness':
        strategies.push('Practice gentle self-compassion', 'Engage in meaningful activities', 'Connect with supportive friends');
        break;
      case 'anger':
        strategies.push('Try deep breathing exercises', 'Physical exercise to release tension', 'Journaling to process feelings');
        break;
      case 'fear':
      case 'anxiety':
        strategies.push('Mindfulness meditation', 'Progressive muscle relaxation', 'Break tasks into smaller steps');
        break;
      default:
        strategies.push('Maintain regular self-care routine', 'Stay connected with support network');
    }

    if (stressIndicators.length > 0) {
      strategies.push('Consider stress management techniques', 'Evaluate workload and priorities');
    }

    return strategies;
  }

  private identifyMoodPatterns(moodEntries: MoodEntry[], analyses: SentimentAnalysis[]): string[] {
    const patterns: string[] = [];
    
    // Check for cyclical patterns
    if (moodEntries.length >= 28) {
      const weeklyPattern = this.checkWeeklyPattern(moodEntries);
      if (weeklyPattern) patterns.push(weeklyPattern);
    }

    // Check for improvement patterns
    const recentTrend = this.calculateTrendForPeriod(moodEntries, 'week');
    if (recentTrend && recentTrend.trend === 'improving') {
      patterns.push('Recent improvement in mood stability');
    }

    return patterns;
  }

  private checkWeeklyPattern(moodEntries: MoodEntry[]): string | null {
    // Simplified weekly pattern detection
    const dayOfWeekMoods: Record<number, number[]> = {};
    
    moodEntries.forEach(entry => {
      const dayOfWeek = new Date(entry.date).getDay();
      if (!dayOfWeekMoods[dayOfWeek]) dayOfWeekMoods[dayOfWeek] = [];
      dayOfWeekMoods[dayOfWeek].push(entry.intensity);
    });

    // Find the day with consistently lowest mood
    let lowestDay = -1;
    let lowestAvg = 10;
    
    for (const [day, moods] of Object.entries(dayOfWeekMoods)) {
      if (moods.length >= 3) {
        const avg = moods.reduce((sum, mood) => sum + mood, 0) / moods.length;
        if (avg < lowestAvg) {
          lowestAvg = avg;
          lowestDay = parseInt(day);
        }
      }
    }

    if (lowestDay !== -1 && lowestAvg < 4) {
      const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      return `Lower mood patterns on ${dayNames[lowestDay]}s`;
    }

    return null;
  }

  private identifyMoodTriggers(moodEntries: MoodEntry[], analyses: SentimentAnalysis[]): string[] {
    const triggers: string[] = [];
    
    // Analyze keywords from negative mood entries
    const negativeEntries = moodEntries.filter((entry, index) => 
      analyses[index] && analyses[index].score < -0.3
    );

    const commonNegativeKeywords = this.findCommonKeywords(
      negativeEntries.map(entry => entry.notes || '')
    );

    triggers.push(...commonNegativeKeywords.slice(0, 3));

    return triggers;
  }

  private findCommonKeywords(texts: string[]): string[] {
    const wordCounts: Record<string, number> = {};
    
    texts.forEach(text => {
      const words = text.toLowerCase().split(/\s+/).filter(word => word.length > 3);
      words.forEach(word => {
        wordCounts[word] = (wordCounts[word] || 0) + 1;
      });
    });

    return Object.entries(wordCounts)
      .filter(([, count]) => count >= 2)
      .sort(([, a], [, b]) => b - a)
      .map(([word]) => word)
      .slice(0, 5);
  }

  private identifyPositiveTrends(analyses: SentimentAnalysis[]): string[] {
    const trends: string[] = [];
    
    const recentPositive = analyses.slice(-7).filter(analysis => analysis.score > 0.3);
    if (recentPositive.length >= 4) {
      trends.push('Consistent positive mood in recent entries');
    }

    const emotionalStability = this.calculateEmotionalVolatility(analyses.slice(-14));
    if (emotionalStability < 0.3) {
      trends.push('Improved emotional stability');
    }

    return trends;
  }

  private generateMoodRecommendations(patterns: string[], triggers: string[]): string[] {
    const recommendations: string[] = [];
    
    if (patterns.some(p => p.includes('Monday'))) {
      recommendations.push('Consider Sunday evening self-care routine to prepare for the week');
    }

    if (triggers.length > 0) {
      recommendations.push('Identify and address specific mood triggers through coping strategies');
    }

    recommendations.push('Continue regular mood tracking to maintain awareness');
    
    return recommendations;
  }

  private generateMoodSummary(moodEntries: MoodEntry[], analyses: SentimentAnalysis[]): string {
    const avgMood = this.calculateAverageMoodIntensity(moodEntries);
    const avgSentiment = analyses.reduce((sum, analysis) => sum + analysis.score, 0) / analyses.length;
    
    let summary = `Based on ${moodEntries.length} mood entries, `;
    
    if (avgMood >= 7) {
      summary += 'your overall mood has been quite positive. ';
    } else if (avgMood >= 5) {
      summary += 'your overall mood has been fairly stable. ';
    } else {
      summary += 'your mood has been challenging recently. ';
    }

    if (avgSentiment > 0.2) {
      summary += 'Your journal entries reflect a generally optimistic outlook.';
    } else if (avgSentiment < -0.2) {
      summary += 'Your journal entries suggest you may benefit from additional support.';
    } else {
      summary += 'Your journal entries show a balanced emotional expression.';
    }

    return summary;
  }

  private createFallbackAnalysis(): SentimentAnalysis {
    return {
      score: 0,
      magnitude: 0.5,
      emotions: [],
      keywords: [],
      trends: []
    };
  }

  private createFallbackPatterns(): {
    dominantEmotions: EmotionScore[];
    emotionalVolatility: number;
    positiveRatio: number;
    stressIndicators: string[];
    copingStrategies: string[];
  } {
    return {
      dominantEmotions: [],
      emotionalVolatility: 0.5,
      positiveRatio: 0.5,
      stressIndicators: [],
      copingStrategies: ['Practice mindfulness', 'Maintain social connections', 'Regular self-care']
    };
  }

  private createFallbackInsights(): {
    summary: string;
    patterns: string[];
    recommendations: string[];
    triggers: string[];
    positiveTrends: string[];
  } {
    return {
      summary: 'Continue tracking your mood to gain more insights over time.',
      patterns: [],
      recommendations: ['Regular mood tracking', 'Self-care practices', 'Professional support if needed'],
      triggers: [],
      positiveTrends: []
    };
  }
}

export default SentimentAnalysisService;
