const logger = require('../shared/logger');
const { ProviderFactory } = require('./ai-providers');
const { AI_PROVIDERS, DEFAULTS } = require('../shared/constants');
const envConfigLoader = require('./config/env-loader');

/**
 * 主 AI 服务类
 * 管理 AI 提供商和代码生成
 */
class AIService {
  constructor() {
    this.providers = new Map();              // 存储所有 AI 提供商实例
    this.currentProvider = null;             // 当前使用的提供商名称
    this.currentProviderInstance = null;     // 当前提供商实例
    this.initialized = false;               // 初始化状态标志
  }

  /**
   * Initialize AI service with a specific provider
   */
  async initialize(settings = {}) {
    try {
      // 从环境变量或settings中获取提供商名称
      const providerName = settings.provider || envConfigLoader.getDefaultProvider() || DEFAULTS.SESSION.AI_PROVIDER;

      // 获取环境变量配置
      const envConfig = envConfigLoader.getProviderConfig(providerName);

      // 合并环境变量配置和用户设置（用户设置优先）
      const mergedSettings = { ...envConfig, ...settings };

      // Create provider instance
      this.currentProviderInstance = ProviderFactory.create(providerName);

      // Initialize the provider
      await this.currentProviderInstance.initialize(mergedSettings);

      // Store provider
      this.providers.set(providerName, this.currentProviderInstance);
      this.currentProvider = providerName;
      this.initialized = true;

      logger.info('AI service initialized', {
        provider: providerName,
        model: mergedSettings.model,
        hasEnvConfig: !!envConfig.apiKey || !!envConfig.endpoint,
        hasUserSettings: Object.keys(settings).length > 0
      });
    } catch (error) {
      logger.error('Failed to initialize AI service:', error);
      throw error;
    }
  }

  /**
   * Generate SCL code from natural language
   */
  async generateSCL(userInput, options = {}) {
    if (!this.initialized) {
      throw new Error('AI service not initialized. Call initialize() first.');
    }

    if (!userInput || userInput.trim().length < 10) {
      throw new Error('User input must be at least 10 characters long');
    }

    try {
      logger.info('Generating SCL code', {
        provider: this.currentProvider,
        userInput: userInput.substring(0, 100) + '...'
      });

      // Generate SCL code using current provider
      const result = await this.currentProviderInstance.generateSCL(userInput, options);

      logger.info('SCL code generated successfully', {
        codeLength: result.code.length,
        provider: this.currentProvider
      });

      return result;
    } catch (error) {
      logger.error('SCL generation failed:', error);
      throw error;
    }
  }

  /**
   * Switch to a different AI provider
   */
  async switchProvider(providerName, settings = {}) {
    if (this.currentProvider === providerName && this.currentProviderInstance) {
      return; // Already using this provider
    }

    logger.info('Switching AI provider', {
      from: this.currentProvider,
      to: providerName
    });

    try {
      // Check if provider already exists and is initialized
      let providerInstance = this.providers.get(providerName);

      if (!providerInstance) {
        // Create new provider instance
        providerInstance = ProviderFactory.create(providerName);
        await providerInstance.initialize(settings);
        this.providers.set(providerName, providerInstance);
      }

      // Switch to new provider
      this.currentProvider = providerName;
      this.currentProviderInstance = providerInstance;

      logger.info('AI provider switched successfully', {
        provider: providerName
      });
    } catch (error) {
      logger.error('Failed to switch AI provider:', error);
      throw error;
    }
  }

  /**
   * Test current provider connectivity
   */
  async testProvider(providerName = this.currentProvider) {
    try {
      const provider = this.providers.get(providerName);
      if (!provider) {
        throw new Error(`Provider ${providerName} not available`);
      }

      return await provider.test();
    } catch (error) {
      logger.error('Provider test failed:', error);
      return { success: false, provider: providerName, error: error.message };
    }
  }

  /**
   * Get current provider information
   */
  getProviderInfo() {
    if (!this.initialized || !this.currentProviderInstance) {
      return null;
    }

    return this.currentProviderInstance.getInfo();
  }

  /**
   * Get current provider information (alias for getProviderInfo)
   */
  getCurrentProviderInfo() {
    return this.getProviderInfo();
  }

  /**
   * Get available providers
   */
  getAvailableProviders() {
    return ProviderFactory.getAvailableProviders();
  }

  /**
   * Get provider models
   */
  getProviderModels(providerName) {
    const { AI_MODELS } = require('../shared/constants');
    return AI_MODELS[providerName] || {};
  }

  /**
   * Get all available models from all providers with unified structure
   */
  getAllAvailableModels() {
    try {
      const { AI_MODELS } = require('../shared/constants');
      const ProviderConfiguration = require('./ai-providers/config/provider-configuration');
      const envConfigLoader = require('./config/env-loader');

      const configManager = new ProviderConfiguration();
      const allModels = [];

      // Get all provider configurations
      const providerConfigs = configManager.getAllConfigs();
      const availableProviders = envConfigLoader.getAvailableProviders();

      providerConfigs.forEach(providerConfig => {
        const providerName = providerConfig.name;
        const providerModels = AI_MODELS[providerName] || {};

        // Check if provider has any models
        if (Object.keys(providerModels).length > 0) {
          Object.values(providerModels).forEach(model => {
            allModels.push({
              id: `${providerName}:${model}`, // Unique identifier
              model: model,
              provider: providerName,
              providerName: providerConfig.displayName,
              providerDescription: providerConfig.description,
              isAvailable: availableProviders.includes(providerName),
              hasEnvConfig: envConfigLoader.isProviderAvailable(providerName),
              requiredFields: providerConfig.requiredFields,
              isDefault: model === providerConfig.defaultModel
            });
          });
        }
      });

      // Sort by provider name, then by model name
      allModels.sort((a, b) => {
        if (a.providerName !== b.providerName) {
          return a.providerName.localeCompare(b.providerName);
        }
        return a.model.localeCompare(b.model);
      });

      return allModels;
    } catch (error) {
      logger.error('Failed to get all available models:', error);
      return [];
    }
  }

  /**
   * Get provider for a specific model
   */
  getProviderForModel(modelId) {
    const allModels = this.getAllAvailableModels();
    const modelInfo = allModels.find(m => m.id === modelId || m.model === modelId);
    return modelInfo ? modelInfo.provider : null;
  }

  /**
   * Get detailed model information
   */
  getModelInfo(modelId) {
    const allModels = this.getAllAvailableModels();
    return allModels.find(m => m.id === modelId || m.model === modelId) || null;
  }

  /**
   * Add or update a provider with specific settings
   */
  async addProvider(providerName, settings = {}) {
    try {
      const providerInstance = ProviderFactory.create(providerName);
      await providerInstance.initialize(settings);

      this.providers.set(providerName, providerInstance);

      logger.info('Provider added successfully', {
        provider: providerName
      });
    } catch (error) {
      logger.error('Failed to add provider:', error);
      throw error;
    }
  }

  /**
   * Remove a provider
   */
  async removeProvider(providerName) {
    if (providerName === this.currentProvider) {
      throw new Error('Cannot remove current provider. Switch to another provider first.');
    }

    const provider = this.providers.get(providerName);
    if (provider) {
      await provider.cleanup();
      this.providers.delete(providerName);

      logger.info('Provider removed successfully', {
        provider: providerName
      });
    }
  }

  /**
   * Reinitialize current provider with new settings
   */
  async reinitializeProvider(settings = {}) {
    if (!this.initialized) {
      throw new Error('AI service not initialized');
    }

    logger.info('Reinitializing current provider', {
      provider: this.currentProvider
    });

    try {
      // Reinitialize current provider
      await this.currentProviderInstance.initialize(settings);

      logger.info('Provider reinitialized successfully');
    } catch (error) {
      logger.error('Failed to reinitialize provider:', error);
      throw error;
    }
  }

  /**
   * Get provider-specific settings schema
   */
  getProviderSettingsSchema(providerName) {
    const schemas = {
      [AI_PROVIDERS.OPENAI]: {
        required: ['apiKey'],
        optional: ['model', 'organization', 'timeout', 'temperature', 'maxTokens', 'topP', 'frequencyPenalty', 'presencePenalty'],
        defaults: {
          model: 'gpt-4o',
          temperature: 0.1,
          maxTokens: 4000,
          topP: 1.0,
          frequencyPenalty: 0.0,
          presencePenalty: 0.0,
          timeout: 30000
        }
      },
      [AI_PROVIDERS.AZURE_OPENAI]: {
        required: ['apiKey', 'endpoint', 'deploymentName'],
        optional: ['apiVersion', 'timeout', 'temperature', 'maxTokens', 'topP', 'frequencyPenalty', 'presencePenalty'],
        defaults: {
          apiVersion: '2024-02-15-preview',
          temperature: 0.1,
          maxTokens: 4000,
          topP: 1.0,
          frequencyPenalty: 0.0,
          presencePenalty: 0.0,
          timeout: 30000
        }
      },
      [AI_PROVIDERS.GEMINI]: {
        required: ['apiKey'],
        optional: ['model', 'temperature', 'maxTokens', 'topP', 'topK'],
        defaults: {
          model: 'gemini-1.5-pro',
          temperature: 0.1,
          maxTokens: 4000,
          topP: 1.0,
          topK: 32
        }
      },
      [AI_PROVIDERS.GLM]: {
        required: [],
        optional: ['apiKey', 'model', 'endpoint', 'temperature', 'maxTokens', 'topP', 'frequencyPenalty', 'presencePenalty'],
        defaults: {
          model: 'glm-4',
          endpoint: 'https://open.bigmodel.cn/api/paas/v4/chat/completions',
          temperature: 0.1,
          maxTokens: 4000,
          topP: 1.0,
          frequencyPenalty: 0.0,
          presencePenalty: 0.0
        }
      },
      [AI_PROVIDERS.LOCAL]: {
        required: [],
        optional: ['model', 'endpoint', 'temperature', 'maxTokens', 'topP'],
        defaults: {
          model: 'codellama-7b',
          endpoint: 'http://localhost:8080',
          temperature: 0.1,
          maxTokens: 4000,
          topP: 1.0
        }
      }
    };

    return schemas[providerName] || null;
  }

  /**
   * Validate provider settings
   */
  validateProviderSettings(providerName, settings) {
    const schema = this.getProviderSettingsSchema(providerName);
    if (!schema) {
      throw new Error(`Unknown provider: ${providerName}`);
    }

    const missing = schema.required.filter(key => !settings[key]);
    if (missing.length > 0) {
      throw new Error(`Missing required settings for ${providerName}: ${missing.join(', ')}`);
    }

    // Apply defaults
    const validatedSettings = { ...schema.defaults, ...settings };
    return validatedSettings;
  }

  /**
   * Get service status
   */
  getStatus() {
    return {
      initialized: this.initialized,
      currentProvider: this.currentProvider,
      availableProviders: this.getAvailableProviders(),
      providersCount: this.providers.size,
      providerInfo: this.getProviderInfo()
    };
  }

  /**
   * Cleanup all providers and resources
   */
  async cleanup() {
    logger.info('Cleaning up AI service...');

    // Cleanup all providers
    for (const [name, provider] of this.providers) {
      try {
        await provider.cleanup();
      } catch (error) {
        logger.error(`Error cleaning up provider ${name}:`, error);
      }
    }

    this.providers.clear();
    this.currentProvider = null;
    this.currentProviderInstance = null;
    this.initialized = false;

    logger.info('AI service cleaned up');
  }
}

// Export singleton instance
module.exports = new AIService();