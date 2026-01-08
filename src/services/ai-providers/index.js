/**
 * AI Providers Index
 * Exports refactored AI provider classes with enhanced functionality
 */

const EnhancedBaseAIProvider = require('./enhanced-base-provider');

// AI providers
const OpenAIProvider = require('./openai-provider');
const AzureOpenAIProvider = require('./azure-openai-provider');
const GeminiProvider = require('./gemini-provider');
const GLMProvider = require('./glm-provider');
const LocalProvider = require('./local-provider');

// Configuration and utilities
const ProviderConfiguration = require('./config/provider-configuration');
const ParameterManager = require('../utils/parameter-manager');
const ErrorHandler = require('../utils/error-handler');
const ResponseProcessor = require('../utils/response-processor');

const { AI_PROVIDERS, DEFAULTS } = require('../../shared/constants');

/**
 * Provider Factory
 * Simplified factory for refactored AI providers
 */
class ProviderFactory {
  static providers = new Map();

  /**
   * Register a provider class
   */
  static register(name, providerClass) {
    this.providers.set(name, providerClass);
  }

  /**
   * Create a provider instance
   */
  static create(name) {
    const ProviderClass = this.providers.get(name);

    if (!ProviderClass) {
      throw new Error(`Unknown AI provider: ${name}. Available providers: ${this.getAvailableProviders().join(', ')}`);
    }

    return new ProviderClass();
  }

  /**
   * Get list of available providers
   */
  static getAvailableProviders() {
    return Array.from(this.providers.keys());
  }

  /**
   * Get provider information
   */
  static getProviderInfo(name) {
    try {
      const configManager = new ProviderConfiguration();
      const config = configManager.getConfig(name);
      const availableProviders = this.getAvailableProviders();

      return {
        name,
        displayName: config.displayName,
        description: config.description,
        supportedModels: config.supportedModels,
        requiredFields: config.requiredFields,
        optionalFields: config.optionalFields,
        isAvailable: availableProviders.includes(name)
      };
    } catch (error) {
      return {
        name,
        displayName: name,
        description: 'Unknown provider',
        supportedModels: [],
        requiredFields: [],
        optionalFields: [],
        isAvailable: false,
        error: error.message
      };
    }
  }

  /**
   * Get all provider information
   */
  static getAllProviderInfo() {
    const configManager = new ProviderConfiguration();
    const configs = configManager.getAllConfigs();
    const availableProviders = this.getAvailableProviders();

    return configs.map(config => ({
      ...config,
      isAvailable: availableProviders.includes(config.name)
    }));
  }

  /**
   * Validate provider settings
   */
  static validateProviderSettings(name, settings) {
    const configManager = new ProviderConfiguration();
    return configManager.validateSettings(name, settings);
  }

  /**
   * Get default settings for provider
   */
  static getDefaultSettings(name) {
    const configManager = new ProviderConfiguration();
    return configManager.getDefaultSettings(name);
  }
}

// Register providers
ProviderFactory.register(AI_PROVIDERS.OPENAI, OpenAIProvider);
ProviderFactory.register(AI_PROVIDERS.AZURE_OPENAI, AzureOpenAIProvider);
ProviderFactory.register(AI_PROVIDERS.GEMINI, GeminiProvider);
ProviderFactory.register(AI_PROVIDERS.GLM, GLMProvider);
ProviderFactory.register(AI_PROVIDERS.LOCAL, LocalProvider);

module.exports = {
  // Base class
  EnhancedBaseAIProvider,

  // AI providers
  OpenAIProvider,
  AzureOpenAIProvider,
  GeminiProvider,
  GLMProvider,
  LocalProvider,

  // Factory and utilities
  ProviderFactory,
  ProviderConfiguration,
  ParameterManager,
  ErrorHandler,
  ResponseProcessor,

  // Backward compatibility alias
  BaseAIProvider: EnhancedBaseAIProvider
};