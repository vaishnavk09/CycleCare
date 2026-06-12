/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
import * as tf from '@tensorflow/tfjs';
import { Matrix as _Matrix } from 'ml-matrix';
import { 
  CycleData, 
  MoodEntry, 
  PredictionResult, 
  MLModel, 
  AIPredictions,
  FertilityWindow,
  SymptomPrediction,
  TensorFlowConfig 
} from '../../types';

export class MLPredictionService {
  private models: Map<string, tf.LayersModel> = new Map();
  private config: TensorFlowConfig;
  private isInitialized: boolean = false;

  constructor(config: TensorFlowConfig) {
    this.config = config;
  }

  async initialize(): Promise<void> {
    try {
      if (this.config.enableGPU) {
        await tf.setBackend('webgl');
      }
      
      // Load pre-trained models
      await this.loadModels();
      
      this.isInitialized = true;
      console.log('ML Prediction Service initialized successfully');
    } catch (error) {
      console.error('Failed to initialize ML Prediction Service:', error);
      throw error;
    }
  }

  async predictNextPeriod(cycleData: CycleData[]): Promise<PredictionResult> {
    this.ensureInitialized();
    
    try {
      const model = this.models.get('period_prediction');
      if (!model) {
        throw new Error('Period prediction model not loaded');
      }

      const features = this.extractCycleFeatures(cycleData);
      const prediction = await this.makePrediction(model, features);
      
      return {
        modelId: 'period_prediction',
        prediction: {
          nextPeriodDate: this.calculateNextPeriodDate(prediction, cycleData),
          confidence: prediction.confidence,
          cycleLengthPrediction: prediction.cycleLength
        },
        confidence: prediction.confidence,
        timestamp: new Date().toISOString(),
        features: features,
        explanation: this.generatePeriodPredictionExplanation(prediction, cycleData)
      };
    } catch (error) {
      console.error('Period prediction error:', error);
      throw new Error('Failed to predict next period');
    }
  }

  async predictFertilityWindow(cycleData: CycleData[]): Promise<FertilityWindow> {
    this.ensureInitialized();
    
    try {
      const model = this.models.get('fertility_prediction');
      if (!model) {
        throw new Error('Fertility prediction model not loaded');
      }

      const features = this.extractFertilityFeatures(cycleData);
      const prediction = await this.makePrediction(model, features);
      
      return this.calculateFertilityWindow(prediction, cycleData);
    } catch (error) {
      console.error('Fertility prediction error:', error);
      throw new Error('Failed to predict fertility window');
    }
  }

  async predictSymptoms(
    cycleData: CycleData[],
    moodEntries: MoodEntry[],
    targetDate: string
  ): Promise<SymptomPrediction[]> {
    this.ensureInitialized();
    
    try {
      const model = this.models.get('symptom_prediction');
      if (!model) {
        throw new Error('Symptom prediction model not loaded');
      }

      const features = this.extractSymptomFeatures(cycleData, moodEntries, targetDate);
      const predictions = await this.makePrediction(model, features);
      
      return this.parseSymptomPredictions(predictions);
    } catch (error) {
      console.error('Symptom prediction error:', error);
      throw new Error('Failed to predict symptoms');
    }
  }

  async analyzeCyclePatterns(cycleData: CycleData[]): Promise<{
    patterns: any[];
    anomalies: any[];
    trends: any[];
    insights: string[];
  }> {
    this.ensureInitialized();
    
    try {
      const features = this.extractCycleFeatures(cycleData);
      const patterns = await this.performPatternAnalysis(features);
      const anomalies = await this.detectAnomalies(features);
      const trends = await this.analyzeTrends(features);
      
      return {
        patterns,
        anomalies,
        trends,
        insights: this.generatePatternInsights(patterns, anomalies, trends)
      };
    } catch (error) {
      console.error('Pattern analysis error:', error);
      throw new Error('Failed to analyze cycle patterns');
    }
  }

  async generateComprehensivePredictions(
    cycleData: CycleData[],
    moodEntries: MoodEntry[]
  ): Promise<AIPredictions> {
    this.ensureInitialized();
    
    try {
      const [periodPrediction, fertilityWindow, symptomPredictions] = await Promise.all([
        this.predictNextPeriod(cycleData),
        this.predictFertilityWindow(cycleData),
        this.predictSymptoms(cycleData, moodEntries, this.getTargetPredictionDate(cycleData))
      ]);

      return {
        nextPeriodDate: periodPrediction.prediction.nextPeriodDate,
        fertilityWindow,
        symptomPredictions,
        cycleLength: periodPrediction.prediction.cycleLengthPrediction,
        riskFactors: await this.assessRiskFactors(cycleData, moodEntries),
        recommendations: await this.generateMLRecommendations(cycleData, moodEntries)
      };
    } catch (error) {
      console.error('Comprehensive predictions error:', error);
      throw new Error('Failed to generate comprehensive predictions');
    }
  }

  async trainPersonalizedModel(
    userId: string,
    cycleData: CycleData[],
    moodEntries: MoodEntry[]
  ): Promise<MLModel> {
    this.ensureInitialized();
    
    try {
      if (cycleData.length < 6) {
        throw new Error('Insufficient data for personalized model training (minimum 6 cycles required)');
      }

      const features = this.prepareTrainingData(cycleData, moodEntries);
      const model = await this.buildPersonalizedModel(features);
      
      return {
        id: `personalized_${userId}_${Date.now()}`,
        name: `Personalized Model for User ${userId}`,
        type: 'period_prediction',
        version: '1.0',
        accuracy: await this.evaluateModel(model, features),
        lastTrained: new Date().toISOString(),
        features: this.getModelFeatures(features),
        parameters: this.getModelParameters(model)
      };
    } catch (error) {
      console.error('Personalized model training error:', error);
      throw new Error('Failed to train personalized model');
    }
  }

  private async loadModels(): Promise<void> {
    const modelPromises = Object.entries(this.config.modelUrls).map(async ([name, url]) => {
      try {
        const model = await tf.loadLayersModel(url);
        this.models.set(name, model);
        console.log(`Loaded model: ${name}`);
      } catch (error) {
        console.error(`Failed to load model ${name}:`, error);
        // Create a fallback simple model
        this.models.set(name, this.createFallbackModel(name));
      }
    });

    await Promise.all(modelPromises);
  }

  private createFallbackModel(modelType: string): tf.LayersModel {
    const model = tf.sequential();
    
    switch (modelType) {
      case 'period_prediction':
        model.add(tf.layers.dense({ units: 64, activation: 'relu', inputShape: [10] }));
        model.add(tf.layers.dropout({ rate: 0.2 }));
        model.add(tf.layers.dense({ units: 32, activation: 'relu' }));
        model.add(tf.layers.dense({ units: 3, activation: 'linear' })); // cycle length, confidence, next period days
        break;
      
      case 'fertility_prediction':
        model.add(tf.layers.dense({ units: 32, activation: 'relu', inputShape: [8] }));
        model.add(tf.layers.dense({ units: 16, activation: 'relu' }));
        model.add(tf.layers.dense({ units: 4, activation: 'sigmoid' })); // ovulation day, fertile start, fertile end, confidence
        break;
      
      case 'symptom_prediction':
        model.add(tf.layers.dense({ units: 128, activation: 'relu', inputShape: [15] }));
        model.add(tf.layers.dropout({ rate: 0.3 }));
        model.add(tf.layers.dense({ units: 64, activation: 'relu' }));
        model.add(tf.layers.dense({ units: 20, activation: 'sigmoid' })); // probability for each symptom type
        break;
      
      default:
        model.add(tf.layers.dense({ units: 32, activation: 'relu', inputShape: [10] }));
        model.add(tf.layers.dense({ units: 1, activation: 'sigmoid' }));
    }

    model.compile({
      optimizer: 'adam',
      loss: 'meanSquaredError',
      metrics: ['accuracy']
    });

    return model;
  }

  private extractCycleFeatures(cycleData: CycleData[]): Record<string, number> {
    if (cycleData.length === 0) {
      return {};
    }

    const cycleLengths = cycleData
      .filter(cycle => cycle.endDate)
      .map(cycle => {
        const start = new Date(cycle.startDate);
        const end = new Date(cycle.endDate!);
        return Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
      });

    const avgCycleLength = cycleLengths.reduce((sum, length) => sum + length, 0) / cycleLengths.length || 28;
    const cycleVariability = this.calculateStandardDeviation(cycleLengths);
    
    const symptomCounts = this.aggregateSymptomCounts(cycleData);
    const flowPatterns = this.analyzeFlowPatterns(cycleData);

    return {
      avgCycleLength,
      cycleVariability,
      totalCycles: cycleData.length,
      avgSymptomCount: Object.values(symptomCounts).reduce((sum, count) => sum + count, 0) / cycleData.length,
      ...symptomCounts,
      ...flowPatterns,
      daysSinceLastPeriod: this.calculateDaysSinceLastPeriod(cycleData)
    };
  }

  private extractFertilityFeatures(cycleData: CycleData[]): Record<string, number> {
    const cycleFeatures = this.extractCycleFeatures(cycleData);
    
    return {
      ...cycleFeatures,
      avgOvulationDay: cycleFeatures.avgCycleLength - 14, // Estimate based on luteal phase
      fertilityAge: this.estimateFertilityAge(cycleData),
      cycleRegularity: 1 / (1 + cycleFeatures.cycleVariability) // Higher regularity = lower variability
    };
  }

  private extractSymptomFeatures(
    cycleData: CycleData[],
    moodEntries: MoodEntry[],
    targetDate: string
  ): Record<string, number> {
    const cycleFeatures = this.extractCycleFeatures(cycleData);
    const moodFeatures = this.extractMoodFeatures(moodEntries);
    const cycleDayOfTarget = this.calculateCycleDayForDate(targetDate, cycleData);
    
    return {
      ...cycleFeatures,
      ...moodFeatures,
      targetCycleDay: cycleDayOfTarget,
      seasonality: this.calculateSeasonality(targetDate),
      recentStressLevel: this.calculateRecentStressLevel(moodEntries)
    };
  }

  private extractMoodFeatures(moodEntries: MoodEntry[]): Record<string, number> {
    if (moodEntries.length === 0) {
      return { avgMoodScore: 5, moodVariability: 0 };
    }

    const moodScores = moodEntries.map(entry => entry.intensity);
    const avgMoodScore = moodScores.reduce((sum, score) => sum + score, 0) / moodScores.length;
    const moodVariability = this.calculateStandardDeviation(moodScores);

    return {
      avgMoodScore,
      moodVariability,
      totalMoodEntries: moodEntries.length
    };
  }

  private async makePrediction(model: tf.LayersModel, features: Record<string, number>): Promise<any> {
    const featureArray = Object.values(features);
    const inputTensor = tf.tensor2d([featureArray]);
    
    const prediction = model.predict(inputTensor) as tf.Tensor;
    const predictionData = await prediction.data();
    
    inputTensor.dispose();
    prediction.dispose();
    
    return Array.from(predictionData);
  }

  private calculateNextPeriodDate(prediction: number[], cycleData: CycleData[]): string {
    const lastCycle = cycleData[cycleData.length - 1];
    const predictedCycleLength = Math.round(prediction[0]) || 28;
    const lastPeriodDate = new Date(lastCycle.startDate);
    
    const nextPeriodDate = new Date(lastPeriodDate);
    nextPeriodDate.setDate(nextPeriodDate.getDate() + predictedCycleLength);
    
    return nextPeriodDate.toISOString().split('T')[0];
  }

  private calculateFertilityWindow(prediction: number[], cycleData: CycleData[]): FertilityWindow {
    const lastCycle = cycleData[cycleData.length - 1];
    const lastPeriodDate = new Date(lastCycle.startDate);
    
    const ovulationDay = Math.round(prediction[0] * 28) || 14; // Scale to cycle length
    const fertileStartDay = ovulationDay - 5;
    const fertileEndDay = ovulationDay + 1;
    
    const ovulationDate = new Date(lastPeriodDate);
    ovulationDate.setDate(ovulationDate.getDate() + ovulationDay);
    
    const fertileStart = new Date(lastPeriodDate);
    fertileStart.setDate(fertileStart.getDate() + fertileStartDay);
    
    const fertileEnd = new Date(lastPeriodDate);
    fertileEnd.setDate(fertileEnd.getDate() + fertileEndDay);
    
    return {
      ovulationDate: ovulationDate.toISOString().split('T')[0],
      fertileStart: fertileStart.toISOString().split('T')[0],
      fertileEnd: fertileEnd.toISOString().split('T')[0],
      confidence: prediction[3] || 0.8
    };
  }

  private parseSymptomPredictions(predictions: number[]): SymptomPrediction[] {
    const symptoms = [
      'cramps', 'headache', 'bloating', 'backPain', 'breastTenderness',
      'fatigue', 'acne', 'moodSwings', 'nausea', 'diarrhea',
      'constipation', 'insomnia', 'anxiety', 'depression', 'irritability',
      'food_cravings', 'hot_flashes', 'dizziness'
    ];
    
    return symptoms.map((symptom, index) => ({
      type: symptom as any,
      likelihood: predictions[index] || 0,
      expectedSeverity: this.determineSeverity(predictions[index] || 0),
      preventiveMeasures: this.getPreventiveMeasures(symptom)
    })).filter(pred => pred.likelihood > 0.3); // Only include likely symptoms
  }

  private determineSeverity(likelihood: number): 'mild' | 'moderate' | 'severe' {
    if (likelihood < 0.4) return 'mild';
    if (likelihood < 0.7) return 'moderate';
    return 'severe';
  }

  private getPreventiveMeasures(symptom: string): string[] {
    const measures: Record<string, string[]> = {
      cramps: ['Heat therapy', 'Gentle exercise', 'Anti-inflammatory foods'],
      headache: ['Stay hydrated', 'Regular sleep', 'Stress management'],
      bloating: ['Reduce sodium intake', 'Increase fiber', 'Stay active'],
      fatigue: ['Ensure adequate sleep', 'Iron-rich foods', 'Light exercise'],
      anxiety: ['Deep breathing', 'Meditation', 'Regular routine']
    };
    
    return measures[symptom] || ['General wellness practices', 'Consult healthcare provider'];
  }

  private async performPatternAnalysis(features: Record<string, number>): Promise<any[]> {
    // Implement pattern recognition algorithms
    return [];
  }

  private async detectAnomalies(features: Record<string, number>): Promise<any[]> {
    // Implement anomaly detection
    return [];
  }

  private async analyzeTrends(features: Record<string, number>): Promise<any[]> {
    // Implement trend analysis
    return [];
  }

  private generatePatternInsights(patterns: any[], anomalies: any[], trends: any[]): string[] {
    const insights: string[] = [];
    
    if (patterns.length > 0) {
      insights.push('Consistent cycle patterns detected');
    }
    
    if (anomalies.length > 0) {
      insights.push('Some irregularities observed in recent cycles');
    }
    
    if (trends.length > 0) {
      insights.push('Positive trends in cycle regularity');
    }
    
    return insights;
  }

  private getTargetPredictionDate(cycleData: CycleData[]): string {
    const lastCycle = cycleData[cycleData.length - 1];
    const nextWeek = new Date(lastCycle.startDate);
    nextWeek.setDate(nextWeek.getDate() + 7);
    return nextWeek.toISOString().split('T')[0];
  }

  private async assessRiskFactors(cycleData: CycleData[], moodEntries: MoodEntry[]): Promise<any[]> {
    // Implement risk factor assessment
    return [];
  }

  private async generateMLRecommendations(cycleData: CycleData[], moodEntries: MoodEntry[]): Promise<any[]> {
    // Implement ML-based recommendation generation
    return [];
  }

  private prepareTrainingData(cycleData: CycleData[], moodEntries: MoodEntry[]): any {
    // Implement training data preparation
    return {};
  }

  private async buildPersonalizedModel(features: any): Promise<tf.LayersModel> {
    // Implement personalized model building
    return this.createFallbackModel('period_prediction');
  }

  private async evaluateModel(model: tf.LayersModel, features: any): Promise<number> {
    // Implement model evaluation
    return 0.85; // Placeholder accuracy
  }

  private getModelFeatures(features: any): any[] {
    // Extract model features metadata
    return [];
  }

  private getModelParameters(model: tf.LayersModel): any {
    // Extract model parameters
    return {};
  }

  private calculateStandardDeviation(values: number[]): number {
    if (values.length === 0) return 0;
    
    const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
    const squaredDiffs = values.map(val => Math.pow(val - mean, 2));
    const avgSquaredDiff = squaredDiffs.reduce((sum, val) => sum + val, 0) / values.length;
    
    return Math.sqrt(avgSquaredDiff);
  }

  private aggregateSymptomCounts(cycleData: CycleData[]): Record<string, number> {
    const counts: Record<string, number> = {};
    
    cycleData.forEach(cycle => {
      cycle.symptoms.forEach(symptom => {
        counts[symptom.type] = (counts[symptom.type] || 0) + 1;
      });
    });
    
    return counts;
  }

  private analyzeFlowPatterns(cycleData: CycleData[]): Record<string, number> {
    // Implement flow pattern analysis
    return {
      avgFlowDuration: 5,
      heavyFlowDays: 2,
      lightFlowDays: 3
    };
  }

  private calculateDaysSinceLastPeriod(cycleData: CycleData[]): number {
    if (cycleData.length === 0) return 0;
    
    const lastCycle = cycleData[cycleData.length - 1];
    const lastPeriodDate = new Date(lastCycle.startDate);
    const today = new Date();
    
    return Math.round((today.getTime() - lastPeriodDate.getTime()) / (1000 * 60 * 60 * 24));
  }

  private estimateFertilityAge(cycleData: CycleData[]): number {
    // Placeholder implementation
    return 25;
  }

  private calculateCycleDayForDate(targetDate: string, cycleData: CycleData[]): number {
    if (cycleData.length === 0) return 1;
    
    const target = new Date(targetDate);
    const lastCycle = cycleData[cycleData.length - 1];
    const lastPeriodDate = new Date(lastCycle.startDate);
    
    const daysDiff = Math.round((target.getTime() - lastPeriodDate.getTime()) / (1000 * 60 * 60 * 24));
    return Math.max(1, daysDiff % 28 + 1);
  }

  private calculateSeasonality(date: string): number {
    const month = new Date(date).getMonth();
    return Math.sin((month / 12) * 2 * Math.PI);
  }

  private calculateRecentStressLevel(moodEntries: MoodEntry[]): number {
    const recentEntries = moodEntries.slice(-7); // Last 7 entries
    if (recentEntries.length === 0) return 5;
    
    const stressIndicators = recentEntries.filter(entry => 
      ['anxious', 'stressed', 'overwhelmed', 'angry'].includes(entry.mood)
    );
    
    return (stressIndicators.length / recentEntries.length) * 10;
  }

  private generatePeriodPredictionExplanation(prediction: any, cycleData: CycleData[]): string[] {
    return [
      `Based on analysis of ${cycleData.length} previous cycles`,
      `Average cycle length: ${this.extractCycleFeatures(cycleData).avgCycleLength} days`,
      `Prediction confidence: ${Math.round(prediction.confidence * 100)}%`
    ];
  }

  private ensureInitialized(): void {
    if (!this.isInitialized) {
      throw new Error('ML Prediction Service not initialized. Call initialize() first.');
    }
  }
}

export default MLPredictionService;
