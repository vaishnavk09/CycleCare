import React, { useState, useRef, useEffect } from 'react';
import { Send, Loader2, Mic, MicOff, Volume2, Heart, Brain, TrendingUp, Sparkles } from 'lucide-react';
// import { motion, AnimatePresence } from 'framer-motion'; // Will be available after npm install
import { useAppStore } from '../../store/appStore';
// Temporarily commenting out AI services until dependencies are installed
// import { aiOrchestrationService } from '../../services/ai/aiOrchestrationService';
// import { voiceRecognitionService } from '../../services/ai/voiceRecognitionService';
// import { sentimentAnalysisService } from '../../services/ai/sentimentAnalysisService';
import type { AIRecommendation, SentimentAnalysis } from '../../types';

// Temporary types until ChatMessage is added to types
interface ChatMessage {
  id: string;
  content: string;
  sender: 'user' | 'assistant';
  timestamp: Date;
}

// Enhanced Message type with AI capabilities
interface EnhancedMessage extends ChatMessage {
  sentiment?: SentimentAnalysis;
  recommendations?: AIRecommendation[];
  confidence?: number;
  isVoiceInput?: boolean;
}

// Temporary motion components for fallback (properly typed)
interface MotionDivProps {
  children?: React.ReactNode;
  className?: string;
  [key: string]: unknown;
}
const motion = {
  div: ({ children, className, ...rest }: MotionDivProps) => {
    const domProps: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(rest)) {
      if (!['initial', 'animate', 'exit', 'transition', 'whileHover', 'whileTap'].includes(key)) {
        domProps[key] = val;
      }
    }
    return <div className={className} {...domProps}>{children}</div>;
  }
};
const AnimatePresence = ({ children }: { children: React.ReactNode }) => <>{children}</>;

// Stub services matching the names used in processMessage below
const sentimentAnalysisService = {
   
  analyzeSentiment: async (_text: string) => ({
    score: Math.random() * 0.4 - 0.2,
    magnitude: Math.random(),
    label: (Math.random() > 0.5 ? 'positive' : Math.random() > 0.5 ? 'negative' : 'neutral') as 'positive' | 'negative' | 'neutral'
  })
};

const aiOrchestrationService = {
   
  getPersonalizedResponse: async (_params: Record<string, unknown>) => ({
    response: "I understand you're asking about your wellness. Based on your cycle data and symptoms, here are some personalized recommendations for your current phase.",
    recommendations: [
      { type: 'Wellness Tip', content: 'Stay hydrated and consider gentle exercise like walking or yoga.' },
      { type: 'Nutrition', content: 'Include iron-rich foods and anti-inflammatory options in your diet.' }
    ],
    confidence: 0.85
  })
};

const WellnessChat: React.FC = () => {
  const { user, cycleData, addChatMessage, preferences } = useAppStore();
  const [messages, setMessages] = useState<EnhancedMessage[]>([
    {
      id: '1',
      content: `Hi ${user?.name || 'there'}! I'm your AI-powered MyCycleCare wellness assistant. I can help you with personalized period tracking, symptom analysis, mood insights, and health recommendations. How can I support your wellness journey today?`,
      sender: 'assistant',
      timestamp: new Date(),
      confidence: 1.0
    }
  ]);
  const [currentMessage, setCurrentMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isProcessingVoice, setIsProcessingVoice] = useState(false);
  const [voiceInputText, setVoiceInputText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Categorize message for AI processing
  const categorizeMessage = (text: string): string => {
    const lowerText = text.toLowerCase();
    for (const [category, keywords] of Object.entries(messageCategories)) {
      if (keywords.some(keyword => lowerText.includes(keyword))) {
        return category;
      }
    }
    return 'GENERAL';
  };

  // Enhanced AI message processing
  const processMessage = async (messageText: string, _isVoice: boolean = false): Promise<void> => {
    void _isVoice;
    try {
      setIsTyping(true);
      
      // Analyze sentiment
      const sentiment = await sentimentAnalysisService.analyzeSentiment(messageText);
      
      // Get AI response with context
      const aiResponse = await aiOrchestrationService.getPersonalizedResponse({
        message: messageText,
        userId: user?.id || 'anonymous',
        cycleData: cycleData,
        context: {
          currentPhase: cycleData?.currentPhase,
          symptoms: cycleData?.currentSymptoms || [],
          mood: cycleData?.currentMood,
          messageCategory: categorizeMessage(messageText),
          sentiment: sentiment
        }
      });

      // Create assistant message with AI insights
      const assistantMessage: EnhancedMessage = {
        id: (Date.now() + 1).toString(),
        content: aiResponse.response,
        sender: 'assistant',
        timestamp: new Date(),
        sentiment: sentiment,
        recommendations: aiResponse.recommendations,
        confidence: aiResponse.confidence
      };

      setMessages(prev => [...prev, assistantMessage]);

      // Add to app store for persistence
      addChatMessage(assistantMessage);

      // Text-to-speech for assistant responses if enabled
      if (preferences?.enableTextToSpeech && aiResponse.response) {
        speakText(aiResponse.response);
      }

    } catch (error) {
      console.error('AI processing error:', error);
      
      // Fallback response
      const fallbackMessage: EnhancedMessage = {
        id: (Date.now() + 1).toString(),
        content: "I'm having trouble processing that right now. Could you try rephrasing your question? I'm here to help with your wellness journey!",
        sender: 'assistant',
        timestamp: new Date(),
        confidence: 0.5
      };
      
      setMessages(prev => [...prev, fallbackMessage]);
    } finally {
      setIsTyping(false);
    }
  };

  // Handle sending messages
  const sendMessage = async () => {
    const messageText = currentMessage.trim();
    if (!messageText) return;

    // Create user message
    const userMessage: EnhancedMessage = {
      id: Date.now().toString(),
      content: messageText,
      sender: 'user',
      timestamp: new Date(),
      isVoiceInput: false
    };

    setMessages(prev => [...prev, userMessage]);
    setCurrentMessage('');

    // Process with AI
    await processMessage(messageText, false);
  };

  // Voice recognition functions
  const startVoiceRecognition = async () => {
    try {
      setIsListening(true);
      setIsProcessingVoice(true);
      
      const transcript = await voiceRecognitionService.startListening();
      
      if (transcript) {
        setVoiceInputText(transcript);
        setCurrentMessage(transcript);
        
        // Auto-send voice message
        const userMessage: EnhancedMessage = {
          id: Date.now().toString(),
          content: transcript,
          sender: 'user',
          timestamp: new Date(),
          isVoiceInput: true
        };

        setMessages(prev => [...prev, userMessage]);
        setCurrentMessage('');
        
        await processMessage(transcript, true);
      }
    } catch (error) {
      console.error('Voice recognition error:', error);
    } finally {
      setIsListening(false);
      setIsProcessingVoice(false);
    }
  };

  const stopVoiceRecognition = () => {
    voiceRecognitionService.stopListening();
    setIsListening(false);
    setIsProcessingVoice(false);
  };

  // Text-to-speech function
  const speakText = (text: string) => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.9;
      utterance.pitch = 1;
      utterance.volume = 0.8;
      window.speechSynthesis.speak(utterance);
    }
  };

  // Handle keyboard events
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  // Render sentiment indicator
  const renderSentimentIndicator = (sentiment?: SentimentAnalysis) => {
    if (!sentiment) return null;

    const getSentimentColor = (score: number) => {
      if (score > 0.1) return 'text-green-500';
      if (score < -0.1) return 'text-red-500';
      return 'text-yellow-500';
    };

    const getSentimentIcon = (score: number) => {
      if (score > 0.1) return <Heart className="w-3 h-3" />;
      if (score < -0.1) return <Brain className="w-3 h-3" />;
      return <TrendingUp className="w-3 h-3" />;
    };

    return (
      <div className={`flex items-center gap-1 ${getSentimentColor(sentiment.score)}`}>
        {getSentimentIcon(sentiment.score)}
        <span className="text-xs">{sentiment.label || 'neutral'}</span>
      </div>
    );
  };

  // Render AI recommendations
  const renderRecommendations = (recommendations?: AIRecommendation[]) => {
    if (!recommendations || recommendations.length === 0) return null;

    return (
      <div className="mt-2 space-y-1">
        {recommendations.slice(0, 2).map((rec, index) => (
          <div key={index} className="bg-purple-50 dark:bg-purple-900/20 p-2 rounded text-xs">
            <div className="flex items-center gap-1 mb-1">
              <Sparkles className="w-3 h-3 text-purple-500" />
              <span className="font-medium text-purple-700 dark:text-purple-300">
                {rec.type}
              </span>
            </div>
            <p className="text-gray-600 dark:text-gray-300">{rec.content || rec.description}</p>
          </div>
        ))}
      </div>
    );
  };
  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col h-[600px]">
      {/* Enhanced Chat Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Brain className="w-5 h-5 text-purple-600" />
              AI Wellness Assistant
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Personalized health insights powered by AI
            </p>
          </div>
          <div className="flex items-center gap-2">
            {preferences?.enableTextToSpeech && (
              <button className="p-1 rounded text-purple-600 hover:bg-purple-100 dark:hover:bg-purple-900/30">
                <Volume2 className="w-4 h-4" />
              </button>
            )}
            <div className="flex items-center gap-1 text-xs text-green-600">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
              AI Online
            </div>
          </div>
        </div>
      </div>

      {/* Enhanced Messages Container */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <AnimatePresence>
          {messages.map((message) => (
            <motion.div
              key={`${message.timestamp.getTime()}-${message.sender}`}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`max-w-[85%] rounded-lg px-4 py-3 ${
                message.sender === 'user' 
                  ? 'bg-gradient-to-r from-purple-500 to-purple-600 text-white' 
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-gray-100'
              }`}>
                <div className="flex items-start gap-2">
                  {message.isVoiceInput && (
                    <Mic className="w-3 h-3 text-purple-300 mt-1 flex-shrink-0" />
                  )}
                  <div className="flex-1">
                    <p className="break-words">{message.content}</p>
                    
                    {/* Confidence indicator for AI responses */}
                    {message.sender === 'assistant' && message.confidence && (
                      <div className="flex items-center gap-2 mt-2 text-xs opacity-70">
                        <div className="flex items-center gap-1">
                          <Brain className="w-3 h-3" />
                          <span>Confidence: {Math.round(message.confidence * 100)}%</span>
                        </div>
                        {renderSentimentIndicator(message.sentiment)}
                      </div>
                    )}
                    
                    {/* Timestamp */}
                    <div className="flex items-center justify-between mt-2">
                      <p className="text-xs opacity-70">
                        {message.timestamp.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                      </p>
                    </div>
                  </div>
                </div>
                
                {/* AI Recommendations */}
                {message.sender === 'assistant' && renderRecommendations(message.recommendations)}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {/* Enhanced Typing Indicator */}
        {isTyping && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex justify-start"
          >
            <div className="bg-gray-100 dark:bg-gray-700 rounded-lg px-4 py-3 text-gray-900 dark:text-gray-100">
              <div className="flex items-center space-x-2">
                <Brain className="w-4 h-4 text-purple-500 animate-pulse" />
                <div className="flex space-x-1">
                  <div className="w-2 h-2 rounded-full bg-purple-400 animate-pulse"></div>
                  <div className="w-2 h-2 rounded-full bg-purple-400 animate-pulse delay-75"></div>
                  <div className="w-2 h-2 rounded-full bg-purple-400 animate-pulse delay-150"></div>
                </div>
                <span className="text-sm">AI is thinking...</span>
              </div>
            </div>
          </motion.div>
        )}

        {/* Voice Processing Indicator */}
        {isProcessingVoice && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex justify-center"
          >
            <div className="bg-purple-100 dark:bg-purple-900/30 rounded-lg px-4 py-2 flex items-center gap-2">
              <Mic className="w-4 h-4 text-purple-600 animate-pulse" />
              <span className="text-sm text-purple-700 dark:text-purple-300">
                Processing voice...
              </span>
            </div>
          </motion.div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Enhanced Input Area */}
      <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
        <div className="flex items-end gap-3">
          {/* Voice Input Button */}
          <button
            className={`p-3 rounded-full transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-purple-500 ${
              isListening 
                ? 'bg-red-500 text-white shadow-lg scale-110' 
                : 'bg-purple-500 text-white hover:bg-purple-600'
            }`}
            onClick={isListening ? stopVoiceRecognition : startVoiceRecognition}
            disabled={isProcessingVoice}
          >
            {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>

          {/* Message Input */}
          <div className="flex-1">
            <textarea
              className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none min-h-[44px] max-h-32"
              placeholder={isListening ? "Listening..." : "Ask me about your cycle, symptoms, or wellness..."}
              rows={1}
              value={currentMessage}
              onChange={(e) => setCurrentMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isListening || isProcessingVoice}
            />
            {voiceInputText && (
              <p className="text-xs text-purple-600 mt-1">Voice: "{voiceInputText}"</p>
            )}
          </div>

          {/* Send Button */}
          <button
            className="p-3 rounded-full bg-purple-500 text-white hover:bg-purple-600 transition-colors focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed"
            onClick={sendMessage}
            disabled={!currentMessage.trim() || isTyping || isListening || isProcessingVoice}
          >
            {isTyping ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Send className="w-5 h-5" />
            )}
          </button>
        </div>

        {/* Enhanced Footer */}
        <div className="flex items-center justify-between mt-3 text-xs text-gray-500 dark:text-gray-400">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              AI-Powered Insights
            </span>
            <span className="flex items-center gap-1">
              <Heart className="w-3 h-3" />
              Personalized for You
            </span>
          </div>
          <span>Press Enter to send • Hold Mic to speak</span>
        </div>
      </div>

      {/* Hidden audio element for text-to-speech */}
      <audio ref={audioRef} className="hidden" />
    </div>
  );
};

export default WellnessChat;