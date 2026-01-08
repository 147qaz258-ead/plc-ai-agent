const EnhancedBaseAIProvider = require('./enhanced-base-provider');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const logger = require('../../shared/logger');

/**
 * Gemini Provider
 * 使用统一的基类和系统提示词，消除代码重复
 */
class GeminiProvider extends EnhancedBaseAIProvider {
  constructor() {
    super('gemini', {
      requiresApiKey: true,
      supportsStreaming: false,
      maxTokens: 8000
    });
    this.client = null;
    this.model = null;
  }

  async initializeClient() {
    if (!this.settings.apiKey) {
      throw new Error('Google Gemini API key is required');
    }

    // Initialize Gemini client
    this.client = new GoogleGenerativeAI(this.settings.apiKey);

    // Get the generative model
    this.model = this.client.getGenerativeModel({
      model: this.settings.model || 'gemini-1.5-pro',
      generationConfig: {
        temperature: this.settings.temperature ?? 0.1,
        topP: this.settings.topP ?? 1.0,
        maxOutputTokens: this.settings.maxTokens ?? 4000,
        topK: this.settings.topK ?? 32
      }
    });

    logger.info('Gemini client initialized', {
      model: this.settings.model || 'gemini-1.5-pro'
    });
  }

  async generate(prompt, params) {
    if (!this.client || !this.model) {
      throw new Error('Gemini provider not initialized');
    }

    try {
      logger.info('Gemini generation started', {
        model: this.settings.model || 'gemini-1.5-pro'
      });

      // Update model configuration if parameters changed
      if (params.temperature !== undefined || params.maxOutputTokens !== undefined) {
        this.model = this.client.getGenerativeModel({
          model: this.settings.model || 'gemini-1.5-pro',
          generationConfig: {
            temperature: params.temperature ?? this.settings.temperature ?? 0.1,
            topP: params.topP ?? this.settings.topP ?? 1.0,
            maxOutputTokens: params.maxOutputTokens ?? this.settings.maxTokens ?? 4000,
            topK: params.topK ?? this.settings.topK ?? 32
          }
        });
      }

      // 使用统一的中文系统提示词
      const { getSystemPrompt } = require('./config/system-prompts');
      const systemPrompt = getSystemPrompt('PLC_ASSISTANT');
      const fullPrompt = `${systemPrompt}\n\n${prompt}`;

      const result = await this.model.generateContent(fullPrompt);
      const response = await result.response;
      const generatedContent = response.text();

      logger.info('Gemini generation completed', {
        model: this.settings.model || 'gemini-1.5-pro',
        usage: response.usageMetadata
      });

      return {
        content: generatedContent,
        usage: {
          promptTokens: response.usageMetadata?.promptTokenCount || 0,
          completionTokens: response.usageMetadata?.candidatesTokenCount || 0,
          totalTokens: response.usageMetadata?.totalTokenCount || 0
        },
        model: this.settings.model || 'gemini-1.5-pro',
        finishReason: response.candidates?.[0]?.finishReason || 'STOP'
      };

    } catch (error) {
      logger.error('Gemini generation failed:', error);
      throw error;
    }
  }

  // Gemini特定的验证逻辑
  validateProviderSettings(settings) {
    super.validateProviderSettings(settings);

    if (settings.apiKey && settings.apiKey.length < 20) {
      throw new Error('Invalid Gemini API key format. API keys should be longer than 20 characters.');
    }

    if (settings.model && !['gemini-1.5-pro', 'gemini-1.5-flash', 'gemini-1.0-pro'].includes(settings.model)) {
      throw new Error('Unsupported Gemini model. Supported models: gemini-1.5-pro, gemini-1.5-flash, gemini-1.0-pro');
    }

    if (settings.topK !== undefined && (settings.topK < 1 || settings.topK > 100)) {
      throw new Error('Top K must be between 1 and 100');
    }
  }
}

module.exports = GeminiProvider;