const EnhancedBaseAIProvider = require('./enhanced-base-provider');
const logger = require('../../shared/logger');
const fetch = require('node-fetch');

/**
 * GLM Provider
 * 使用统一的基类和系统提示词，消除代码重复
 */
class GLMProvider extends EnhancedBaseAIProvider {
  constructor() {
    super('glm', {
      requiresApiKey: true,
      supportsStreaming: false,
      maxTokens: 8000
    });
  }

  async initializeClient() {
    // GLM doesn't use a persistent client object
    // Settings are stored for direct API calls
    this.settings.endpoint = this.settings.endpoint || 'https://open.bigmodel.cn/api/paas/v4/chat/completions';

    logger.info('GLM provider initialized', {
      model: this.settings.model || 'glm-4',
      endpoint: this.settings.endpoint
    });
  }

  async generate(prompt, params) {
    try {
      logger.info('GLM generation started', {
        model: this.settings.model || 'glm-4'
      });

      // 使用统一的中文系统提示词
      const { getSystemPrompt } = require('./config/system-prompts');
      const systemPrompt = getSystemPrompt('PLC_ASSISTANT');

      // GLM API request format
      const requestBody = {
        model: this.settings.model || 'glm-4',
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

      // Add optional parameters if provided
      if (params.frequency_penalty !== undefined) {
        requestBody.frequency_penalty = params.frequency_penalty;
      }
      if (params.presence_penalty !== undefined) {
        requestBody.presence_penalty = params.presence_penalty;
      }

      // Make API call to GLM
      const response = await fetch(this.settings.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': this.settings.apiKey ? `Bearer ${this.settings.apiKey}` : undefined
        },
        body: JSON.stringify(requestBody)
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`GLM API error: ${response.status} ${response.statusText} - ${errorText}`);
      }

      const responseData = await response.json();

      // Extract generated content
      let generatedContent = '';
      if (responseData.choices && responseData.choices.length > 0) {
        generatedContent = responseData.choices[0].message?.content || '';
      }

      logger.info('GLM generation completed', {
        model: this.settings.model || 'glm-4',
        usage: responseData.usage || { total_tokens: 0 }
      });

      return {
        content: generatedContent,
        usage: responseData.usage || { total_tokens: 0 },
        model: this.settings.model || 'glm-4',
        finishReason: responseData.choices[0]?.finish_reason || 'stop'
      };

    } catch (error) {
      logger.error('GLM generation failed:', error);
      throw error;
    }
  }

  // GLM特定的验证逻辑
  validateProviderSettings(settings) {
    super.validateProviderSettings(settings);

    if (settings.apiKey && settings.apiKey.length < 10) {
      throw new Error('Invalid GLM API key format. API keys should be at least 10 characters long.');
    }

    if (settings.endpoint && !settings.endpoint.match(/^https:\/\//)) {
      throw new Error('GLM endpoint must be a valid HTTPS URL');
    }

    if (settings.model && !['glm-4', 'glm-3-turbo', 'glm-4v', 'codegeex-4'].includes(settings.model)) {
      throw new Error('Unsupported GLM model. Supported models: glm-4, glm-3-turbo, glm-4v, codegeex-4');
    }
  }
}

module.exports = GLMProvider;