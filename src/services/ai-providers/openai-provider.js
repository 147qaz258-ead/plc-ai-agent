const EnhancedBaseAIProvider = require('./enhanced-base-provider');
const OpenAI = require('openai');
const logger = require('../../shared/logger');

/**
 * OpenAI Provider
 * 使用统一的基类和系统提示词，消除代码重复
 */
class OpenAIProvider extends EnhancedBaseAIProvider {
  constructor() {
    super('openai', {
      requiresApiKey: true,
      supportsStreaming: false,
      maxTokens: 8000
    });
    this.client = null;
  }

  async initializeClient() {
    if (!this.settings.apiKey) {
      throw new Error('OpenAI API key is required');
    }

    this.client = new OpenAI({
      apiKey: this.settings.apiKey,
      organization: this.settings.organization,
      timeout: this.settings.timeout || 30000
    });

    logger.info('OpenAI client initialized');
  }

  async generate(prompt, params) {
    if (!this.client) {
      throw new Error('OpenAI client not initialized');
    }

    try {
      logger.info('OpenAI generation started', {
        model: params.model || this.settings.model
      });

      // 使用统一的中文系统提示词
      const { getSystemPrompt } = require('./config/system-prompts');
      const systemPrompt = getSystemPrompt('PLC_ASSISTANT');

      const completion = await this.client.chat.completions.create({
        model: params.model || this.settings.model,
        messages: [
          {
            role: 'system',
            content: systemPrompt
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: params.temperature,
        max_tokens: params.max_tokens,
        top_p: params.top_p,
        frequency_penalty: params.frequency_penalty,
        presence_penalty: params.presence_penalty,
        stream: params.stream || false
      });

      logger.info('OpenAI generation completed', {
        model: completion.model,
        usage: completion.usage,
        finishReason: completion.choices[0]?.finish_reason
      });

      return {
        content: completion.choices[0]?.message?.content || '',
        usage: completion.usage || { total_tokens: 0 },
        model: completion.model,
        finishReason: completion.choices[0]?.finish_reason || 'stop'
      };

    } catch (error) {
      logger.error('OpenAI generation failed:', error);
      throw error;
    }
  }

  // OpenAI特定的验证逻辑
  validateProviderSettings(settings) {
    super.validateProviderSettings(settings);

    if (settings.apiKey && !settings.apiKey.startsWith('sk-')) {
      throw new Error('Invalid OpenAI API key format. API keys should start with "sk-"');
    }

    if (settings.organization && typeof settings.organization !== 'string') {
      throw new Error('Organization must be a string');
    }
  }
}

module.exports = OpenAIProvider;