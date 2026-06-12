// Core User Types with Enterprise Support
export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  organizationId?: string;
  cycleData: CycleData[];
  moodEntries: MoodEntry[];
  preferences: UserPreferences;
  aiProfile: AIProfile;
  healthProfile: HealthProfile;
  createdAt: string;
  updatedAt: string;
  lastActiveAt: string;
  isActive: boolean;
}

export type UserRole = 'admin' | 'user' | 'healthcare_provider' | 'organization_admin';

export interface Organization {
  id: string;
  name: string;
  type: OrganizationType;
  settings: OrganizationSettings;
  whiteLabel: WhiteLabelConfig;
  subscription: SubscriptionPlan;
  createdAt: string;
  updatedAt: string;
}

export type OrganizationType = 'healthcare_clinic' | 'research_institution' | 'enterprise' | 'educational';

// Enhanced Cycle Data with AI Predictions
export interface CycleData {
  id: string;
  startDate: string;
  endDate?: string;
  symptoms: Symptom[];
  flow: FlowLevel[];
  notes?: string;
  aiPredictions: AIPredictions;
  confidence: number;
  isVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AIPredictions {
  nextPeriodDate: string;
  fertilityWindow: FertilityWindow;
  symptomPredictions: SymptomPrediction[];
  cycleLength: number;
  riskFactors: RiskFactor[];
  recommendations: AIRecommendation[];
}

export interface FertilityWindow {
  ovulationDate: string;
  fertileStart: string;
  fertileEnd: string;
  confidence: number;
}

export interface SymptomPrediction {
  type: SymptomType;
  likelihood: number;
  expectedSeverity: 'mild' | 'moderate' | 'severe';
  preventiveMeasures: string[];
}

export interface RiskFactor {
  type: string;
  severity: 'low' | 'medium' | 'high';
  description: string;
  recommendation: string;
}

export interface AIRecommendation {
  id: string;
  type: 'lifestyle' | 'medical' | 'nutritional' | 'exercise' | 'mental_health';
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  category: string;
  personalized: boolean;
  source: 'claude' | 'gpt4' | 'ml_model' | 'medical_expert';
  confidence: number;
  actionable: boolean;
  timeframe: string;
}

// Enhanced Symptom Tracking
export interface Symptom {
  type: SymptomType;
  severity: 'mild' | 'moderate' | 'severe';
  notes?: string;
  timestamp: string;
  duration?: number;
  triggers?: string[];
  relief?: string[];
  voiceNote?: VoiceNote;
}

export type SymptomType = 
  | 'cramps' | 'headache' | 'bloating' | 'backPain' | 'breastTenderness' 
  | 'fatigue' | 'acne' | 'moodSwings' | 'nausea' | 'diarrhea' 
  | 'constipation' | 'insomnia' | 'anxiety' | 'depression' | 'irritability'
  | 'food_cravings' | 'hot_flashes' | 'dizziness' | 'other';

export type FlowLevel = 'spotting' | 'light' | 'medium' | 'heavy' | 'very_heavy';

// Enhanced Mood Tracking with AI Analysis
export interface MoodEntry {
  id: string;
  date: string;
  mood: MoodType;
  intensity: number; // 1-10 scale
  notes?: string;
  voiceNote?: VoiceNote;
  sentimentAnalysis: SentimentAnalysis;
  triggers?: string[];
  coping_strategies?: string[];
  createdAt: string;
}

export type MoodType = 
  | 'happy' | 'sad' | 'anxious' | 'angry' | 'stressed' | 'calm' 
  | 'energetic' | 'tired' | 'overwhelmed' | 'content' | 'frustrated' | 'hopeful';

export interface SentimentAnalysis {
  score: number; // -1 to 1
  magnitude: number; // 0 to 1
  emotions: EmotionScore[];
  keywords: string[];
  trends: MoodTrend[];
}

export interface EmotionScore {
  emotion: string;
  score: number;
}

export interface MoodTrend {
  period: 'week' | 'month' | 'cycle';
  trend: 'improving' | 'declining' | 'stable';
  change: number;
}

// Voice and AI Features
export interface VoiceNote {
  id: string;
  audioUrl: string;
  transcript: string;
  duration: number;
  language: string;
  createdAt: string;
}

export interface AIProfile {
  userId: string;
  learningPreferences: LearningPreferences;
  communicationStyle: CommunicationStyle;
  healthGoals: HealthGoal[];
  personalityInsights: PersonalityInsights;
  adaptiveSettings: AdaptiveSettings;
}

export interface LearningPreferences {
  preferredContentType: 'text' | 'audio' | 'visual' | 'interactive';
  detailLevel: 'basic' | 'intermediate' | 'advanced';
  reminderFrequency: 'low' | 'medium' | 'high';
  feedbackStyle: 'encouraging' | 'direct' | 'analytical';
}

export interface CommunicationStyle {
  tone: 'formal' | 'casual' | 'friendly' | 'professional';
  language: string;
  culturalContext: string;
  preferredChannels: NotificationChannel[];
}

export interface HealthGoal {
  id: string;
  type: 'cycle_regulation' | 'symptom_management' | 'fertility' | 'general_wellness';
  title: string;
  description: string;
  targetMetrics: TargetMetric[];
  progress: GoalProgress;
  aiSupport: boolean;
}

export interface TargetMetric {
  name: string;
  currentValue: number;
  targetValue: number;
  unit: string;
  timeframe: string;
}

export interface GoalProgress {
  percentage: number;
  milestones: Milestone[];
  setbacks: Setback[];
  predictions: ProgressPrediction;
}

// Health Profile and Medical Integration
export interface HealthProfile {
  userId: string;
  medicalHistory: MedicalCondition[];
  medications: Medication[];
  allergies: Allergy[];
  familyHistory: FamilyHistory[];
  lifestyle: LifestyleFactors;
  vitalSigns: VitalSign[];
  labResults: LabResult[];
  consultations: Consultation[];
}

export interface MedicalCondition {
  id: string;
  name: string;
  diagnosedDate: string;
  severity: 'mild' | 'moderate' | 'severe';
  status: 'active' | 'managed' | 'resolved';
  relatedSymptoms: SymptomType[];
}

export interface Medication {
  id: string;
  name: string;
  dosage: string;
  frequency: string;
  startDate: string;
  endDate?: string;
  purpose: string;
  sideEffects?: string[];
  impactOnCycle?: CycleImpact;
}

export interface CycleImpact {
  lengthChange: number;
  flowChange: string;
  symptomChanges: SymptomChange[];
}

// Enterprise and Organization Features
export interface OrganizationSettings {
  branding: BrandingSettings;
  features: FeatureSettings;
  security: SecuritySettings;
  integrations: IntegrationSettings;
  dataRetention: DataRetentionSettings;
}

export interface WhiteLabelConfig {
  logoUrl: string;
  primaryColor: string;
  secondaryColor: string;
  companyName: string;
  customDomain?: string;
  favicon: string;
  customCSS?: string;
  hideOriginalBranding: boolean;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  tier: 'basic' | 'professional' | 'enterprise' | 'custom';
  features: PlanFeature[];
  userLimit: number;
  storageLimit: number;
  aiRequestLimit: number;
  price: PricingModel;
  billingCycle: 'monthly' | 'yearly' | 'custom';
}

export interface PlanFeature {
  name: string;
  enabled: boolean;
  limit?: number;
  customization?: Record<string, unknown>;
}

export interface PricingModel {
  basePrice: number;
  perUserPrice: number;
  currency: string;
  discounts: Discount[];
}

// Enhanced User Preferences
export interface UserPreferences {
  notifications: NotificationSettings;
  privacy: PrivacySettings;
  accessibility: AccessibilitySettings;
  ai: AISettings;
  display: DisplaySettings;
  data: DataSettings;
}

export interface NotificationSettings {
  enabled: boolean;
  channels: NotificationChannel[];
  frequency: NotificationFrequency;
  types: NotificationType[];
  quietHours: QuietHours;
  smartNotifications: boolean;
}

export type NotificationChannel = 'email' | 'push' | 'sms' | 'in_app';
export type NotificationFrequency = 'immediate' | 'daily' | 'weekly' | 'monthly';
export type NotificationType = 
  | 'period_reminder' | 'symptom_alert' | 'medication_reminder' 
  | 'appointment_reminder' | 'insight_available' | 'goal_milestone';

export interface QuietHours {
  enabled: boolean;
  startTime: string;
  endTime: string;
  timezone: string;
}

export interface PrivacySettings {
  dataSharing: DataSharingSettings;
  analytics: AnalyticsSettings;
  aiTraining: AITrainingSettings;
  medicalSharing: MedicalSharingSettings;
}

export interface AISettings {
  enablePersonalization: boolean;
  enablePredictions: boolean;
  enableVoiceInput: boolean;
  enableSentimentAnalysis: boolean;
  conversationStyle: ConversationStyle;
  learningRate: 'slow' | 'moderate' | 'fast';
}

export interface ConversationStyle {
  formality: 'casual' | 'professional' | 'medical';
  empathy: 'low' | 'medium' | 'high';
  proactiveness: 'reactive' | 'balanced' | 'proactive';
  explanationDepth: 'brief' | 'detailed' | 'comprehensive';
}

// Analytics and Insights
export interface CycleInsights {
  userId: string;
  cyclePatterns: CyclePattern[];
  symptomPatterns: SymptomPattern[];
  moodPatterns: MoodPattern[];
  predictiveModels: PredictiveModel[];
  healthScores: HealthScore[];
  recommendations: InsightRecommendation[];
  generatedAt: string;
}

export interface CyclePattern {
  type: 'length' | 'flow' | 'symptoms' | 'mood';
  pattern: string;
  confidence: number;
  timeframe: string;
  relevantFactors: string[];
}

export interface HealthScore {
  category: 'overall' | 'cycle_regularity' | 'symptom_management' | 'mood_stability';
  score: number; // 0-100
  trend: 'improving' | 'stable' | 'declining';
  factors: ScoreFactor[];
}

export interface ScoreFactor {
  name: string;
  impact: number; // -10 to 10
  description: string;
}

// API and Integration Types
export interface APIResponse<T> {
  success: boolean;
  data?: T;
  error?: APIError;
  metadata?: ResponseMetadata;
}

export interface APIError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export interface ResponseMetadata {
  timestamp: string;
  requestId: string;
  version: string;
  rateLimit?: RateLimitInfo;
}

export interface RateLimitInfo {
  limit: number;
  remaining: number;
  resetTime: string;
}

// AI Service Interfaces
export interface AIServiceConfig {
  claude: ClaudeConfig;
  openai: OpenAIConfig;
  tensorflow: TensorFlowConfig;
}

export interface ClaudeConfig {
  apiKey: string;
  model: string;
  maxTokens: number;
  temperature: number;
}

export interface OpenAIConfig {
  apiKey: string;
  model: string;
  maxTokens: number;
  temperature: number;
}

export interface TensorFlowConfig {
  modelUrls: Record<string, string>;
  enableGPU: boolean;
  batchSize: number;
}

// Machine Learning Types
export interface MLModel {
  id: string;
  name: string;
  type: 'period_prediction' | 'symptom_recognition' | 'mood_analysis' | 'health_scoring';
  version: string;
  accuracy: number;
  lastTrained: string;
  features: ModelFeature[];
  parameters: ModelParameters;
}

export interface ModelFeature {
  name: string;
  type: 'numerical' | 'categorical' | 'text' | 'temporal';
  importance: number;
  preprocessing: string[];
}

export interface ModelParameters {
  learningRate: number;
  epochs: number;
  batchSize: number;
  validationSplit: number;
  earlyStoppingPatience: number;
}

export interface PredictionResult {
  modelId: string;
  prediction: unknown;
  confidence: number;
  timestamp: string;
  features: Record<string, unknown>;
  explanation?: string[];
}

// Additional supporting interfaces
export interface Milestone {
  id: string;
  title: string;
  description: string;
  achievedAt?: string;
  targetDate: string;
}

export interface Setback {
  id: string;
  description: string;
  impact: number;
  occurredAt: string;
  recovery: RecoveryPlan;
}

export interface RecoveryPlan {
  actions: string[];
  timeline: string;
  supportResources: string[];
}

export interface ProgressPrediction {
  likelihood: number;
  timeToGoal: string;
  potentialObstacles: string[];
  recommendations: string[];
}

export interface PersonalityInsights {
  traits: PersonalityTrait[];
  communicationPreferences: string[];
  motivationFactors: string[];
  stressResponses: string[];
}

export interface PersonalityTrait {
  name: string;
  score: number;
  description: string;
}

export interface AdaptiveSettings {
  autoAdjust: boolean;
  learningEnabled: boolean;
  feedbackWeight: number;
  adaptationRate: number;
}

export interface Allergy {
  substance: string;
  severity: 'mild' | 'moderate' | 'severe';
  reactions: string[];
}

export interface FamilyHistory {
  condition: string;
  relation: string;
  ageOfOnset?: number;
}

export interface LifestyleFactors {
  exerciseFrequency: number; // times per week
  sleepHours: number;
  stressLevel: number; // 1-10
  dietType: string;
  smokingStatus: 'never' | 'former' | 'current';
  alcoholConsumption: 'none' | 'light' | 'moderate' | 'heavy';
}

export interface VitalSign {
  type: 'blood_pressure' | 'heart_rate' | 'temperature' | 'weight' | 'height';
  value: number;
  unit: string;
  measuredAt: string;
}

export interface LabResult {
  testName: string;
  value: number;
  unit: string;
  referenceRange: string;
  status: 'normal' | 'abnormal' | 'critical';
  testedAt: string;
}

export interface Consultation {
  id: string;
  providerId: string;
  type: 'routine' | 'followup' | 'urgent' | 'virtual';
  date: string;
  notes: string;
  recommendations: string[];
  nextAppointment?: string;
}

export interface SymptomChange {
  symptom: SymptomType;
  change: 'increased' | 'decreased' | 'new' | 'resolved';
  severity: string;
}

export interface BrandingSettings {
  logo: string;
  colors: ColorScheme;
  fonts: FontSettings;
  customization: CustomizationLevel;
}

export interface ColorScheme {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  text: string;
}

export interface FontSettings {
  primary: string;
  secondary: string;
  sizes: FontSizes;
}

export interface FontSizes {
  heading: string;
  body: string;
  caption: string;
}

export interface FeatureSettings {
  aiAssistant: boolean;
  periodPrediction: boolean;
  symptomTracking: boolean;
  moodJournal: boolean;
  healthIntegration: boolean;
  voiceInput: boolean;
  analytics: boolean;
  customization: CustomizationLevel;
}

export type CustomizationLevel = 'none' | 'basic' | 'advanced' | 'full';

export interface SecuritySettings {
  encryption: EncryptionSettings;
  authentication: AuthenticationSettings;
  dataAccess: DataAccessSettings;
  auditLogging: boolean;
}

export interface EncryptionSettings {
  atRest: boolean;
  inTransit: boolean;
  keyManagement: string;
}

export interface AuthenticationSettings {
  twoFactor: boolean;
  sessionTimeout: number;
  passwordPolicy: PasswordPolicy;
  sso: SSOSettings;
}

export interface PasswordPolicy {
  minLength: number;
  requireSpecialChars: boolean;
  requireNumbers: boolean;
  requireUppercase: boolean;
  expirationDays: number;
}

export interface SSOSettings {
  enabled: boolean;
  providers: string[];
  autoProvisioning: boolean;
}

export interface DataAccessSettings {
  roleBasedAccess: boolean;
  fieldLevelSecurity: boolean;
  auditTrail: boolean;
  dataAnonymization: boolean;
}

export interface IntegrationSettings {
  healthcare: HealthcareIntegration[];
  fitness: FitnessIntegration[];
  calendar: CalendarIntegration[];
  api: APIIntegration[];
}

export interface HealthcareIntegration {
  name: string;
  type: 'ehr' | 'lab' | 'pharmacy' | 'device';
  enabled: boolean;
  configuration: Record<string, unknown>;
}

export interface FitnessIntegration {
  name: string;
  type: 'wearable' | 'app' | 'device';
  enabled: boolean;
  syncedData: string[];
}

export interface CalendarIntegration {
  name: string;
  type: 'google' | 'outlook' | 'apple' | 'other';
  enabled: boolean;
  syncAppointments: boolean;
}

export interface APIIntegration {
  name: string;
  endpoint: string;
  authentication: string;
  enabled: boolean;
}

export interface DataRetentionSettings {
  defaultRetention: number; // days
  medicalDataRetention: number; // days
  analyticsRetention: number; // days
  autoDelete: boolean;
  backupSettings: BackupSettings;
}

export interface BackupSettings {
  frequency: 'daily' | 'weekly' | 'monthly';
  retention: number; // days
  encryption: boolean;
  offsite: boolean;
}

export interface Discount {
  type: 'percentage' | 'fixed' | 'trial';
  value: number;
  condition: string;
  validUntil?: string;
}

export interface AccessibilitySettings {
  highContrast: boolean;
  fontSize: 'small' | 'medium' | 'large' | 'extra_large';
  screenReader: boolean;
  voiceNavigation: boolean;
  colorBlindSupport: boolean;
  reducedMotion: boolean;
}

export interface DisplaySettings {
  theme: 'light' | 'dark' | 'auto' | 'custom';
  language: string;
  dateFormat: string;
  timeFormat: '12h' | '24h';
  timezone: string;
  units: 'metric' | 'imperial';
}

export interface DataSettings {
  exportFormat: 'json' | 'csv' | 'pdf' | 'xml';
  autoBackup: boolean;
  syncFrequency: 'real_time' | 'hourly' | 'daily' | 'weekly';
  offlineMode: boolean;
}

export interface DataSharingSettings {
  anonymousResearch: boolean;
  improvementAnalytics: boolean;
  thirdPartyIntegrations: boolean;
  healthcareProviders: boolean;
}

export interface AnalyticsSettings {
  usage: boolean;
  performance: boolean;
  errors: boolean;
  detailed: boolean;
}

export interface AITrainingSettings {
  personalModel: boolean;
  anonymousContribution: boolean;
  dataOptOut: boolean;
  feedbackUsage: boolean;
}

export interface MedicalSharingSettings {
  emergencyContacts: boolean;
  healthcareProviders: boolean;
  researchParticipation: boolean;
  familySharing: boolean;
}

export interface SymptomPattern {
  symptom: SymptomType;
  frequency: number;
  cycleTiming: string;
  severity: string;
  triggers: string[];
  correlations: string[];
}

export interface MoodPattern {
  mood: MoodType;
  frequency: number;
  cycleTiming: string;
  triggers: string[];
  trends: string[];
  interventions: string[];
}

export interface PredictiveModel {
  type: string;
  accuracy: number;
  lastUpdated: string;
  predictions: Record<string, unknown>;
}

export interface InsightRecommendation {
  category: string;
  title: string;
  description: string;
  evidence: string[];
  actionItems: string[];
  priority: number;
}
export interface UserPreferences {
  cycleLengthAvg: number;      // Average length of user's menstrual cycle
  periodLengthAvg: number;     // Average length of user's period
  notificationsEnabled: boolean; // Whether notifications are enabled
  remindersEnabled: boolean;    // Whether reminders are enabled
  darkModeEnabled: boolean;     // Whether dark mode is enabled
  language: string;             // User's preferred language
}

// Statistical data about the user's cycles
export interface CycleStats {
  avgCycleLength: number;       // Average length of all recorded cycles
  avgPeriodLength: number;      // Average length of all recorded periods
  nextPeriodPrediction?: string; // Predicted start date of next period
  ovulationPrediction?: string;  // Predicted ovulation date
  fertileWindowStart?: string;   // Predicted start of fertile window
  fertileWindowEnd?: string;     // Predicted end of fertile window
}

// Wellness tips and advice for users
export interface WellnessTip {
  id: string;                   // Unique identifier for the tip
  title: string;               // Title of the wellness tip
  description: string;         // Detailed description of the tip
  category: 'period' | 'hygiene' | 'mental' | 'general';  // Category of the tip
  relatedSymptoms?: SymptomType[]; // Optional array of related symptoms
}

// Reminders for various activities and events
export interface Reminder {
  id: string;                   // Unique identifier for the reminder
  title: string;               // Title of the reminder
  description?: string;        // Optional detailed description
  dateTime: string;            // When the reminder should trigger
  recurrence?: 'daily' | 'weekly' | 'monthly' | 'cycle-based' | 'none';  // How often to repeat
  isCompleted: boolean;        // Whether the reminder has been completed
  category: 'period' | 'hygiene' | 'medication' | 'water' | 'sleep' | 'other';  // Category of reminder
}