const EnhancedBaseAIProvider = require('./enhanced-base-provider');
const OpenAI = require('openai');
const logger = require('../../shared/logger');

/**
 * Azure OpenAI Provider
 * 使用统一的基类和系统提示词，消除代码重复
 */
class AzureOpenAIProvider extends EnhancedBaseAIProvider {
  constructor() {
    super('azure-openai', {
      requiresApiKey: true,
      requiresEndpoint: true,
      requiresDeploymentName: true,
      supportsStreaming: false,
      maxTokens: 8000
    });
    this.client = null;
  }

  async initializeClient() {
    if (!this.settings.apiKey) {
      throw new Error('Azure OpenAI API key is required');
    }
    if (!this.settings.endpoint) {
      throw new Error('Azure OpenAI endpoint is required');
    }
    if (!this.settings.deploymentName) {
      throw new Error('Azure OpenAI deployment name is required');
    }

    this.client = new OpenAI({
      apiKey: this.settings.apiKey,
      baseURL: `${this.settings.endpoint}/openai/deployments/${this.settings.deploymentName}`,
      defaultQuery: { 'api-version': this.settings.apiVersion || '2024-02-15-preview' },
      defaultHeaders: {
        'api-key': this.settings.apiKey
      },
      timeout: this.settings.timeout || 30000
    });

    logger.info('Azure OpenAI client initialized', {
      endpoint: this.settings.endpoint,
      deployment: this.settings.deploymentName
    });
  }

  async generate(prompt, params) {
    if (!this.client) {
      throw new Error('Azure OpenAI client not initialized');
    }

    try {
      logger.info('Azure OpenAI generation started', {
        deployment: this.settings.deploymentName
      });

      // 使用统一的中文系统提示词
      const { getSystemPrompt } = require('./config/system-prompts');
      const systemPrompt = getSystemPrompt('PLC_ASSISTANT');

      const completion = await this.client.chat.completions.create({
        model: this.settings.deploymentName, // Azure uses deployment name as model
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

      logger.info('Azure OpenAI generation completed', {
        deployment: this.settings.deploymentName,
        usage: completion.usage,
        finishReason: completion.choices[0]?.finish_reason
      });

      return {
        content: completion.choices[0]?.message?.content || '',
        usage: completion.usage || { total_tokens: 0 },
        model: this.settings.deploymentName,
        finishReason: completion.choices[0]?.finish_reason || 'stop'
      };

    } catch (error) {
      logger.error('Azure OpenAI generation failed:', error);
      throw error;
    }
  }

  // Azure OpenAI特定的验证逻辑
  validateProviderSettings(settings) {
    super.validateProviderSettings(settings);

    if (settings.apiKey && !settings.apiKey.startsWith('sk-')) {
      throw new Error('Invalid Azure OpenAI API key format. API keys should start with "sk-"');
    }

    if (settings.endpoint && !settings.endpoint.match(/^https:\/\//)) {
      throw new Error('Azure OpenAI endpoint must be a valid HTTPS URL');
    }

    if (settings.deploymentName && typeof settings.deploymentName !== 'string') {
      throw new Error('Deployment name must be a string');
    }

    if (settings.apiVersion && !settings.apiVersion.match(/^\d{4}-\d{2}-\d{2}-[a-z-]+$/)) {
      throw new Error('Invalid Azure OpenAI API version format. Expected format: YYYY-MM-DD-preview');
    }
  }
}

module.exports = AzureOpenAIProvider;