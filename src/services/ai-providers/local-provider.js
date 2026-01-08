const EnhancedBaseAIProvider = require('./enhanced-base-provider');
const logger = require('../../shared/logger');
const fetch = require('node-fetch');

/**
 * Local AI Provider
 * 使用统一的基类和系统提示词，消除代码重复
 */
class LocalProvider extends EnhancedBaseAIProvider {
  constructor() {
    super('local', {
      requiresEndpoint: true,
      supportsStreaming: false,
      maxTokens: 8000
    });
  }

  async initializeClient() {
    // Set default endpoint if not provided
    this.settings.endpoint = this.settings.endpoint || 'http://localhost:8080';
    this.settings.model = this.settings.model || 'custom';

    logger.info('Local AI provider initialized', {
      model: this.settings.model,
      endpoint: this.settings.endpoint
    });
  }

  async generate(prompt, params) {
    try {
      logger.info('Local AI generation started', {
        model: this.settings.model,
        endpoint: this.settings.endpoint
      });

      // 使用统一的中文系统提示词
      const { getSystemPrompt } = require('./config/system-prompts');
      const systemPrompt = getSystemPrompt('PLC_ASSISTANT');

      // Local API request format (compatible with OpenAI format)
      const requestBody = {
        model: this.settings.model,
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
        top_p: params.topP,
        max_tokens: params.max_tokens,
        stream: params.stream || false
      };

      // Make API call to local service
      const response = await fetch(`${this.settings.endpoint}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestBody)
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Local AI API error: ${response.status} ${response.statusText} - ${errorText}`);
      }

      const responseData = await response.json();

      // Extract generated content
      let generatedContent = '';
      if (responseData.choices && responseData.choices.length > 0) {
        generatedContent = responseData.choices[0].message?.content || '';
      }

      logger.info('Local AI generation completed', {
        model: this.settings.model,
        usage: responseData.usage || { total_tokens: 0 }
      });

      return {
        content: generatedContent,
        usage: responseData.usage || { total_tokens: 0 },
        model: this.settings.model,
        finishReason: responseData.choices[0]?.finish_reason || 'stop'
      };

    } catch (error) {
      logger.error('Local AI generation failed:', error);

      // Enhanced error handling for local services
      if (error.code === 'ECONNREFUSED') {
        throw new Error(`无法连接到本地AI服务 ${this.settings.endpoint}。请确保服务正在运行。`);
      } else if (error.code === 'ENOTFOUND') {
        throw new Error(`无法解析本地AI服务地址 ${this.settings.endpoint}。请检查地址配置。`);
      } else if (error.code === 'ETIMEDOUT') {
        throw new Error(`连接本地AI服务超时 ${this.settings.endpoint}。请检查服务状态。`);
      }

      throw error;
    }
  }

  // Local Provider特定的验证逻辑
  validateProviderSettings(settings) {
    super.validateProviderSettings(settings);

    if (settings.endpoint && !settings.endpoint.match(/^https?:\/\//)) {
      throw new Error('Local AI endpoint must be a valid HTTP/HTTPS URL');
    }

    if (settings.model && typeof settings.model !== 'string') {
      throw new Error('Model name must be a string');
    }

    // Common local model validation
    const supportedModels = ['codellama-7b', 'codellama-13b', 'llama-3-8b', 'llama-3-70b', 'custom'];
    if (settings.model && !supportedModels.includes(settings.model)) {
      throw new Error(`Unsupported local model. Supported models: ${supportedModels.join(', ')}`);
    }
  }
}

module.exports = LocalProvider;