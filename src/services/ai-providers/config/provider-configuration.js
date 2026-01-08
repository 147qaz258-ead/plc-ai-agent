/**
 * Provider Configuration Management
 * Centralized configuration for all AI providers
 * 统一管理AI提供商配置和系统提示词
 */

const { SYSTEM_PROMPTS } = require('./system-prompts');

class ProviderConfiguration {
  constructor() {
    this.configs = new Map();
    this.loadConfigurations();
  }

  loadConfigurations() {
    // OpenAI Configuration
    this.configs.set('openai', {
      name: 'OpenAI',
      displayName: 'OpenAI GPT',
      description: 'OpenAI\'s GPT models for code generation',
      requiredFields: ['apiKey'],
      optionalFields: ['organization', 'model', 'temperature', 'maxTokens', 'topP', 'frequencyPenalty', 'presencePenalty'],
      defaultModel: 'gpt-4o',
      supportedModels: ['gpt-4', 'gpt-4-turbo-preview', 'gpt-3.5-turbo', 'gpt-4o', 'gpt-4o-mini'],
      parameterMapping: {
        temperature: 'temperature',
        maxTokens: 'max_tokens',
        topP: 'top_p',
        frequencyPenalty: 'frequency_penalty',
        presencePenalty: 'presence_penalty'
      },
      responseMapping: {
        content: 'choices[0].message.content',
        usage: 'usage',
        model: 'model',
        finishReason: 'choices[0].finish_reason'
      },
      errorMapping: {
        401: 'API_KEY_INVALID',
        429: 'RATE_LIMIT_EXCEEDED',
        403: 'ACCESS_FORBIDDEN',
        500: 'INTERNAL_ERROR'
      }
    });

    // Azure OpenAI Configuration
    this.configs.set('azure-openai', {
      name: 'Azure OpenAI',
      displayName: 'Azure OpenAI Service',
      description: 'Microsoft Azure OpenAI service',
      requiredFields: ['apiKey', 'endpoint', 'deploymentName'],
      optionalFields: ['apiVersion', 'temperature', 'maxTokens', 'topP', 'frequencyPenalty', 'presencePenalty'],
      defaultModel: 'gpt-4',
      supportedModels: ['gpt-35-turbo', 'gpt-4', 'gpt-4-32k', 'gpt-4o', 'gpt-4o-mini'],
      parameterMapping: {
        temperature: 'temperature',
        maxTokens: 'max_tokens',
        topP: 'top_p',
        frequencyPenalty: 'frequency_penalty',
        presencePenalty: 'presence_penalty'
      },
      responseMapping: {
        content: 'choices[0].message.content',
        usage: 'usage',
        model: 'model',
        finishReason: 'choices[0].finish_reason'
      },
      errorMapping: {
        401: 'API_KEY_INVALID',
        429: 'RATE_LIMIT_EXCEEDED',
        404: 'DEPLOYMENT_NOT_FOUND',
        403: 'ACCESS_FORBIDDEN'
      }
    });

    // Gemini Configuration
    this.configs.set('gemini', {
      name: 'Gemini',
      displayName: 'Google Gemini',
      description: 'Google\'s Gemini AI models',
      requiredFields: ['apiKey'],
      optionalFields: ['model', 'temperature', 'maxTokens', 'topP', 'topK'],
      defaultModel: 'gemini-1.5-pro',
      supportedModels: ['gemini-1.5-pro', 'gemini-1.5-flash', 'gemini-1.0-pro'],
      parameterMapping: {
        temperature: 'temperature',
        maxTokens: 'maxOutputTokens',
        topP: 'topP',
        topK: 'topK'
      },
      responseMapping: {
        content: 'response.text()',
        usage: 'usageMetadata',
        model: 'model',
        finishReason: 'candidates[0].finishReason'
      },
      errorMapping: {
        400: 'INVALID_REQUEST',
        401: 'API_KEY_INVALID',
        429: 'RATE_LIMIT_EXCEEDED',
        403: 'ACCESS_FORBIDDEN'
      }
    });

    // GLM Configuration
    this.configs.set('glm', {
      name: 'GLM',
      displayName: 'Zhipu GLM',
      description: 'Zhipu AI\'s GLM models',
      requiredFields: ['apiKey'],
      optionalFields: ['endpoint', 'model', 'temperature', 'maxTokens', 'topP'],
      defaultModel: 'glm-4',
      defaultEndpoint: 'https://open.bigmodel.cn/api/paas/v4/chat/completions',
      supportedModels: ['glm-4', 'glm-3-turbo', 'glm-4v', 'codegeex-4'],
      parameterMapping: {
        temperature: 'temperature',
        maxTokens: 'max_tokens',
        topP: 'top_p'
      },
      responseMapping: {
        content: 'choices[0].message.content',
        usage: 'usage',
        model: 'model',
        finishReason: 'choices[0].finish_reason'
      },
      errorMapping: {
        401: 'API_KEY_INVALID',
        429: 'RATE_LIMIT_EXCEEDED',
        403: 'ACCESS_FORBIDDEN',
        500: 'INTERNAL_ERROR'
      }
    });

    // Local Provider Configuration
    this.configs.set('local', {
      name: 'Local',
      displayName: 'Local Model',
      description: 'Local or self-hosted models',
      requiredFields: ['endpoint'],
      optionalFields: ['model', 'temperature', 'maxTokens', 'topP'],
      defaultModel: 'custom',
      defaultEndpoint: 'http://localhost:8080',
      supportedModels: ['codellama-7b', 'codellama-13b', 'llama-3-8b', 'llama-3-70b', 'custom'],
      parameterMapping: {
        temperature: 'temperature',
        maxTokens: 'max_tokens',
        topP: 'top_p'
      },
      responseMapping: {
        content: 'choices[0].message.content',
        usage: 'usage',
        model: 'model',
        finishReason: 'choices[0].finish_reason'
      },
      errorMapping: {
        401: 'API_KEY_INVALID',
        429: 'RATE_LIMIT_EXCEEDED',
        500: 'INTERNAL_ERROR'
      }
    });
  }

  getConfig(providerName) {
    const config = this.configs.get(providerName);
    if (!config) {
      throw new Error(`Unknown provider: ${providerName}`);
    }
    return JSON.parse(JSON.stringify(config)); // Deep copy
  }

  getAllConfigs() {
    return Array.from(this.configs.entries()).map(([name, config]) => ({
      name,
      ...config
    }));
  }

  validateSettings(providerName, settings) {
    const config = this.getConfig(providerName);
    const errors = [];

    // Check required fields
    config.requiredFields.forEach(field => {
      if (!settings[field] || (typeof settings[field] === 'string' && settings[field].trim() === '')) {
        errors.push(`Missing required field: ${field}`);
      }
    });

    // Validate field values
    if (settings.model && !config.supportedModels.includes(settings.model)) {
      errors.push(`Unsupported model: ${settings.model}. Supported models: ${config.supportedModels.join(', ')}`);
    }

    if (settings.temperature !== undefined && (settings.temperature < 0 || settings.temperature > 1)) {
      errors.push('Temperature must be between 0 and 1');
    }

    if (settings.maxTokens !== undefined && (settings.maxTokens < 1 || settings.maxTokens > 8000)) {
      errors.push('Max tokens must be between 1 and 8000');
    }

    if (settings.topP !== undefined && (settings.topP < 0 || settings.topP > 1)) {
      errors.push('Top P must be between 0 and 1');
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  getDefaultSettings(providerName) {
    const config = this.getConfig(providerName);
    const defaults = {
      temperature: 0.1,
      maxTokens: 4000,
      topP: 1.0
    };

    // Add provider-specific defaults
    if (config.name === 'OpenAI') {
      defaults.frequencyPenalty = 0.0;
      defaults.presencePenalty = 0.0;
    } else if (config.name === 'Gemini') {
      defaults.topK = 32;
    } else if (config.name === 'Azure OpenAI') {
      defaults.frequencyPenalty = 0.0;
      defaults.presencePenalty = 0.0;
      defaults.apiVersion = '2024-02-15-preview';
    }

    return defaults;
  }

  /**
   * 获取系统提示词配置
   * @param {string} promptType - 提示词类型
   * @returns {string} 系统提示词
   */
  getSystemPrompt(promptType = 'PLC_ASSISTANT') {
    return SYSTEM_PROMPTS[promptType] || SYSTEM_PROMPTS.PLC_ASSISTANT;
  }

  /**
   * 获取可用的提示词类型列表
   * @returns {Array} 提示词类型列表
   */
  getAvailablePromptTypes() {
    return Object.keys(SYSTEM_PROMPTS);
  }

  /**
   * 为特定提供商优化配置
   * @param {string} providerName - 提供商名称
   * @param {Object} config - 原始配置
   * @returns {Object} 优化后的配置
   */
  optimizeConfigForProvider(providerName, config) {
    const providerConfig = this.getConfig(providerName);

    return {
      ...config,
      // 使用统一的系统提示词
      systemPrompt: this.getSystemPrompt('PLC_ASSISTANT'),
      // 添加提供商特定的优化
      providerOptimizations: {
        name: providerConfig.name,
        displayName: providerConfig.displayName,
        parameterMapping: providerConfig.parameterMapping,
        responseMapping: providerConfig.responseMapping
      }
    };
  }

  /**
   * 验证提供商配置完整性
   * @param {string} providerName - 提供商名称
   * @param {Object} settings - 用户设置
   * @returns {Object} 验证结果
   */
  validateProviderConfig(providerName, settings) {
    const config = this.getConfig(providerName);
    const result = this.validateSettings(providerName, settings);

    // 检查系统提示词配置
    if (!this.getSystemPrompt()) {
      result.errors.push('System prompt configuration is missing');
      result.valid = false;
    }

    return result;
  }
}

module.exports = ProviderConfiguration;