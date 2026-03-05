const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const DEFAULT_MODEL = 'llama-3.1-8b-instant';

export class GroqService {
  constructor() {
    this.apiUrl = GROQ_API_URL;
    this.model = DEFAULT_MODEL;
  }

  async summarize(apiKey, systemPrompt, conversationText) {
    if (!apiKey || !apiKey.startsWith('gsk_')) {
      throw new Error('Invalid API key format');
    }

    const MAX_TOKENS = 2500;
    let truncatedText = conversationText;
    if (conversationText.length > MAX_TOKENS * 4) {
      truncatedText = conversationText.slice(0, MAX_TOKENS * 4) + '\n\n[Note: Earlier conversation truncated due to length]';
    }

    const messages = [
      {
        role: 'system',
        content: systemPrompt
      },
      {
        role: 'user',
        content: truncatedText
      }
    ];

    return await this.makeRequest(apiKey, messages);
  }

  async makeRequest(apiKey, messages) {
    const headers = {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    };

    const body = {
      model: this.model,
      messages: messages,
      temperature: 0.3,
      max_tokens: 2048,
      top_p: 0.9,
      stream: false
    };

    try {
      const response = await fetch(this.apiUrl, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify(body)
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        
        if (response.status === 401) {
          throw new Error('Invalid API key. Please check your Groq API key.');
        }
        
        if (response.status === 429) {
          throw new Error('Rate limit exceeded. Please wait and try again.');
        }

        const errorMessage = errorData.error?.message || `API request failed with status ${response.status}`;
        throw new Error(errorMessage);
      }

      const data = await response.json();

      if (!data.choices || !data.choices[0]) {
        throw new Error('Invalid response from API');
      }

      return data.choices[0].message.content;

    } catch (error) {
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        throw new Error('Network error. Please check your internet connection.');
      }
      throw error;
    }
  }

  setModel(model) {
    this.model = model;
  }

  getModel() {
    return this.model;
  }
}
