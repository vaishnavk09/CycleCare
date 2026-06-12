import { VoiceNote } from '../../types';

// SpeechRecognition API types for browser compatibility
declare global {
  interface Window {
    webkitSpeechRecognition: {
      new (): SpeechRecognitionInstance;
    };
    SpeechRecognition: {
      new (): SpeechRecognitionInstance;
    };
  }
}

interface SpeechRecognitionInstance extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventData) => void) | null;
  onerror: ((event: SpeechRecognitionErrorData) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionEventData {
  resultIndex: number;
  results: SpeechRecognitionResultListData;
}

interface SpeechRecognitionResultListData {
  length: number;
  [index: number]: SpeechRecognitionResultData;
}

interface SpeechRecognitionResultData {
  isFinal: boolean;
  [index: number]: SpeechRecognitionAlternativeData;
}

interface SpeechRecognitionAlternativeData {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionErrorData {
  error: string;
  message: string;
}

interface VoicePattern {
  pattern: RegExp;
  severity?: boolean;
  type?: string;
  direct?: boolean;
  general?: boolean;
}

interface VoiceCommandResult {
  type: 'symptom' | 'mood' | 'note' | 'unknown';
  data: Record<string, unknown>;
  confidence: number;
}

interface GuidedSymptomResult {
  symptoms: Record<string, unknown>[];
  completed: boolean;
}

interface GuidedMoodResult {
  moodEntry: Record<string, unknown>;
  completed: boolean;
}

export class VoiceRecognitionService {
  private recognition: SpeechRecognitionInstance | null = null;
  private isListening: boolean = false;
  private onResult: ((transcript: string) => void) | null = null;
  private onError: ((error: string) => void) | null = null;

  constructor() {
    this.initializeSpeechRecognition();
  }

  private initializeSpeechRecognition(): void {
    if ('webkitSpeechRecognition' in window) {
      this.recognition = new window.webkitSpeechRecognition();
    } else if ('SpeechRecognition' in window) {
      this.recognition = new window.SpeechRecognition();
    } else {
      console.warn('Speech recognition not supported in this browser');
      return;
    }

    if (this.recognition) {
      this.recognition.continuous = true;
      this.recognition.interimResults = true;
      this.recognition.lang = 'en-US';

      this.recognition.onresult = (event: SpeechRecognitionEventData) => {
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          }
        }

        if (finalTranscript && this.onResult) {
          this.onResult(finalTranscript);
        }
      };

      this.recognition.onerror = (event: SpeechRecognitionErrorData) => {
        console.error('Speech recognition error:', event.error);
        if (this.onError) {
          this.onError(event.error);
        }
      };

      this.recognition.onend = () => {
        this.isListening = false;
      };
    }
  }

  startListening(
    onResult: (transcript: string) => void,
    onError?: (error: string) => void
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.recognition) {
        reject(new Error('Speech recognition not supported'));
        return;
      }

      if (this.isListening) {
        reject(new Error('Already listening'));
        return;
      }

      this.onResult = onResult;
      this.onError = onError || null;

      try {
        this.recognition.start();
        this.isListening = true;
        resolve();
      } catch (error) {
        reject(error);
      }
    });
  }

  stopListening(): void {
    if (this.recognition && this.isListening) {
      this.recognition.stop();
      this.isListening = false;
    }
  }

  isSupported(): boolean {
    return this.recognition !== null;
  }

  getCurrentStatus(): {
    isListening: boolean;
    isSupported: boolean;
  } {
    return {
      isListening: this.isListening,
      isSupported: this.isSupported()
    };
  }

  async recordAudio(duration: number = 30000): Promise<Blob> {
    return new Promise((resolve, reject) => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        reject(new Error('Media recording not supported'));
        return;
      }

      navigator.mediaDevices.getUserMedia({ audio: true })
        .then(stream => {
          const mediaRecorder = new MediaRecorder(stream);
          const audioChunks: Blob[] = [];

          mediaRecorder.ondataavailable = (event) => {
            audioChunks.push(event.data);
          };

          mediaRecorder.onstop = () => {
            const audioBlob = new Blob(audioChunks, { type: 'audio/wav' });
            stream.getTracks().forEach(track => track.stop());
            resolve(audioBlob);
          };

          mediaRecorder.start();

          setTimeout(() => {
            if (mediaRecorder.state === 'recording') {
              mediaRecorder.stop();
            }
          }, duration);
        })
        .catch(reject);
    });
  }

  async createVoiceNote(
    transcript: string,
    audioBlob: Blob,
    language: string = 'en'
  ): Promise<VoiceNote> {
    const audioUrl = URL.createObjectURL(audioBlob);
    const duration = await this.getAudioDuration(audioBlob);

    return {
      id: this.generateId(),
      audioUrl,
      transcript,
      duration,
      language,
      createdAt: new Date().toISOString()
    };
  }

  private async getAudioDuration(audioBlob: Blob): Promise<number> {
    return new Promise((resolve) => {
      const audio = new Audio();
      const audioUrl = URL.createObjectURL(audioBlob);

      audio.addEventListener('loadedmetadata', () => {
        URL.revokeObjectURL(audioUrl);
        resolve(audio.duration);
      });

      audio.addEventListener('error', () => {
        URL.revokeObjectURL(audioUrl);
        resolve(0);
      });

      audio.src = audioUrl;
    });
  }

  private generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  parseVoiceCommand(transcript: string): VoiceCommandResult {
    const lowerTranscript = transcript.toLowerCase().trim();

    const symptomPatterns: VoicePattern[] = [
      { pattern: /i have (severe|moderate|mild) (.*?)(?:\s|$)/, severity: true },
      { pattern: /experiencing (.*?) pain/, type: 'pain' },
      { pattern: /feeling (.*?)(?:\s|$)/, type: 'general' },
      { pattern: /(cramps|headache|bloating|fatigue|nausea)/, direct: true }
    ];

    const moodPatterns: VoicePattern[] = [
      { pattern: /feeling (happy|sad|anxious|angry|stressed|calm|tired)/, direct: true },
      { pattern: /mood is (.*?)(?:\s|$)/, general: true },
      { pattern: /i feel (.*?)(?:\s|$)/, general: true }
    ];

    for (const sp of symptomPatterns) {
      const match = lowerTranscript.match(sp.pattern);
      if (match) {
        return {
          type: 'symptom',
          data: this.parseSymptomData(match, sp),
          confidence: 0.8
        };
      }
    }

    for (const mp of moodPatterns) {
      const match = lowerTranscript.match(mp.pattern);
      if (match) {
        return {
          type: 'mood',
          data: this.parseMoodData(match, mp),
          confidence: 0.8
        };
      }
    }

    if (lowerTranscript.includes('note') || lowerTranscript.length > 20) {
      return {
        type: 'note',
        data: { content: transcript },
        confidence: 0.6
      };
    }

    return {
      type: 'unknown',
      data: { transcript },
      confidence: 0.3
    };
  }

  private parseSymptomData(match: RegExpMatchArray, pattern: VoicePattern): Record<string, unknown> {
    if (pattern.severity) {
      return {
        type: this.normalizeSymptomType(match[2]),
        severity: match[1],
        notes: match[0]
      };
    }

    if (pattern.direct) {
      return {
        type: this.normalizeSymptomType(match[1] || match[0]),
        severity: 'moderate',
        notes: match[0]
      };
    }

    return {
      type: 'other',
      severity: 'moderate',
      notes: match[0]
    };
  }

  private parseMoodData(match: RegExpMatchArray, pattern: VoicePattern): Record<string, unknown> {
    if (pattern.direct) {
      return {
        mood: this.normalizeMoodType(match[1]),
        intensity: this.estimateMoodIntensity(match[1]),
        notes: match[0]
      };
    }

    return {
      mood: this.normalizeMoodType(match[1]),
      intensity: 5,
      notes: match[0]
    };
  }

  private normalizeSymptomType(symptom: string): string {
    const symptomMap: Record<string, string> = {
      'cramps': 'cramps',
      'cramping': 'cramps',
      'headache': 'headache',
      'head pain': 'headache',
      'bloating': 'bloating',
      'bloated': 'bloating',
      'fatigue': 'fatigue',
      'tired': 'fatigue',
      'exhausted': 'fatigue',
      'nausea': 'nausea',
      'nauseous': 'nausea',
      'back pain': 'backPain',
      'backache': 'backPain',
      'breast tenderness': 'breastTenderness',
      'sore breasts': 'breastTenderness'
    };

    return symptomMap[symptom.toLowerCase()] || 'other';
  }

  private normalizeMoodType(mood: string): string {
    const moodMap: Record<string, string> = {
      'happy': 'happy',
      'joyful': 'happy',
      'good': 'happy',
      'sad': 'sad',
      'down': 'sad',
      'depressed': 'sad',
      'anxious': 'anxious',
      'worried': 'anxious',
      'nervous': 'anxious',
      'angry': 'angry',
      'mad': 'angry',
      'frustrated': 'angry',
      'stressed': 'stressed',
      'overwhelmed': 'stressed',
      'calm': 'calm',
      'peaceful': 'calm',
      'tired': 'tired',
      'exhausted': 'tired'
    };

    return moodMap[mood.toLowerCase()] || mood.toLowerCase();
  }

  private estimateMoodIntensity(mood: string): number {
    const intensityMap: Record<string, number> = {
      'amazing': 9,
      'fantastic': 9,
      'great': 8,
      'good': 7,
      'happy': 7,
      'okay': 5,
      'fine': 5,
      'meh': 4,
      'bad': 3,
      'sad': 3,
      'terrible': 2,
      'awful': 1
    };

    return intensityMap[mood.toLowerCase()] || 5;
  }

  async startGuidedSymptomLogging(): Promise<GuidedSymptomResult> {
    // Future: integrate with text-to-speech for a guided experience
    return {
      symptoms: [],
      completed: true
    };
  }

  async startGuidedMoodCheckIn(): Promise<GuidedMoodResult> {
    // Future: implement guided mood check-in flow
    return {
      moodEntry: {},
      completed: true
    };
  }
}

export default VoiceRecognitionService;
