const OpenAI = require('openai');
const Anthropic = require('@anthropic-ai/sdk');

// Initialize clients with server-side environment variables or fallbacks
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || 'placeholder-openai-key',
});

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY || 'placeholder-anthropic-key',
});

const aiController = {
  // OpenAI: Mood Analysis
  analyzeMood: async (req, res) => {
    try {
      const { text } = req.body;
      if (!text) {
        return res.status(400).json({ error: 'Text is required for analysis' });
      }

      const prompt = `Analyze the following mood-related text for emotions, sentiment, themes, and concerns:

"${text}"

Provide a detailed analysis including:
1. Detected emotions with confidence scores
2. Overall sentiment analysis
3. Key themes and topics
4. Any mental health concerns
5. Supportive suggestions

Format the response as JSON with the specified structure.`;

      const completion = await openai.chat.completions.create({
        model: "gpt-4-turbo-preview", // or gpt-3.5-turbo if preferred for cost
        messages: [
          {
            role: 'system',
            content: 'You are an expert in mood analysis and mental health support. Provide detailed, empathetic analysis while maintaining professional boundaries.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: 1000,
        temperature: 0.3,
        response_format: { type: "json_object" }
      });

      const analysis = JSON.parse(completion.choices[0].message.content || '{}');
      res.json(analysis);

    } catch (error) {
      console.error('OpenAI Mood Analysis Error:', error);
      res.status(500).json({ error: 'Failed to analyze mood', details: error.message });
    }
  },

  // Claude: Health Insights
  generateHealthInsights: async (req, res) => {
    try {
      const { cycleData, moodEntries, healthProfile } = req.body;
      
      const prompt = `
As an expert women's health AI assistant, analyze the following health data and provide personalized recommendations:

CYCLE DATA:
${JSON.stringify(cycleData ? cycleData.slice(-6) : [], null, 2)}

MOOD ENTRIES:
${JSON.stringify(moodEntries ? moodEntries.slice(-30) : [], null, 2)}

HEALTH PROFILE:
${JSON.stringify(healthProfile || {}, null, 2)}

Please provide:
1. Personalized health recommendations based on patterns
2. Lifestyle suggestions for cycle and mood management
3. Nutritional recommendations
4. Exercise suggestions tailored to cycle phases
5. Mental health and wellness tips

Format the response as a JSON object with structured recommendations including:
- type (lifestyle, medical, nutritional, exercise, mental_health)
- title
- description
- priority (low, medium, high, urgent)
- category
- personalized (boolean)
- confidence (0-1)
- actionable (boolean)
- timeframe

Focus on evidence-based recommendations and always note when medical consultation is advised.
      `;

      const response = await anthropic.messages.create({
        model: "claude-3-opus-20240229", // or claude-3-sonnet-20240229
        max_tokens: 2000,
        temperature: 0.7,
        messages: [
          {
            role: 'user',
            content: prompt
          }
        ]
      });

      const textBlock = response.content.find(block => block.type === 'text');
      const text = textBlock ? textBlock.text : '{}';
      
      // Attempt to parse JSON from the response text
      // Claude might wrap it in markdown ticks, so we clean it up
      const jsonString = text.replace(/```json\n?|```/g, '').trim();
      const insights = JSON.parse(jsonString);
      
      // Normalize to expected format if needed, but for now return as is
      res.json({ recommendations: insights.recommendations || [] });

    } catch (error) {
      console.error('Claude Health Insights Error:', error);
      res.status(500).json({ error: 'Failed to generate health insights', details: error.message });
    }
  },

  // OpenAI: Chat Assistant
  chatWithAssistant: async (req, res) => {
    try {
        const { message, conversationHistory, userContext } = req.body;

        const systemPrompt = `You are Maya, an AI wellness assistant specializing in women's health and menstrual cycle care. You are knowledgeable, empathetic, and supportive.

IMPORTANT GUIDELINES:
- Always maintain a warm, supportive, and professional tone
- Provide evidence-based information when possible
- Encourage users to consult healthcare professionals for medical concerns
- Be sensitive to cultural and personal differences
- Respect privacy and confidentiality
- Avoid giving specific medical diagnoses or prescribing treatments

USER CONTEXT:
${JSON.stringify(userContext || {}, null, 2)}

Your role is to:
1. Provide conversational support and guidance
2. Answer questions about menstrual health and wellness
3. Offer practical suggestions and coping strategies
4. Share educational information
5. Encourage healthy habits and self-care
6. Recognize when professional help is needed

Respond naturally and conversationally while being helpful and informative.`;

        const messages = [{ role: 'system', content: systemPrompt }];
        
        // Add minimal history
        if (Array.isArray(conversationHistory)) {
             conversationHistory.slice(-5).forEach(msg => {
                 messages.push({ role: msg.role, content: msg.content });
             });
        }
        
        messages.push({ role: 'user', content: message });

        const completion = await openai.chat.completions.create({
            model: "gpt-4-turbo-preview",
            messages: messages,
            max_tokens: 500,
            temperature: 0.7,
        });

        const responseContent = completion.choices[0].message.content;
        
        res.json({
            response: responseContent,
            suggestions: [], // AI can generate these if we ask for JSON mode
            followUpQuestions: [],
            resources: []
        });

    } catch (error) {
         console.error('OpenAI Chat Error:', error);
         res.status(500).json({ error: 'Failed to chat', details: error.message });
    }
  }
};

module.exports = aiController;
