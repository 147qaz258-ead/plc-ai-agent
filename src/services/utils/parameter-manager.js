const { DEFAULTS } = require('../../shared/constants');
const logger = require('../../shared/logger');

/**
 * Parameter Management Utility
 * Handles parameter validation, defaults, and provider mapping
 */
class ParameterManager {
  constructor(providerName) {
    this.providerName = providerName;
    this.defaults = this.getProviderDefaults();
  }

  getProviderDefaults() {
    // Provider-specific default overrides
    const providerDefaults = {
      'openai': {
        model: 'gpt-4o',
        temperature: 0.1,
        maxTokens: 4000,
        topP: 1.0,
        frequencyPenalty: 0.0,
        presencePenalty: 0.0
      },
      'azure-openai': {
        model: 'gpt-4',
        temperature: 0.1,
        maxTokens: 4000,
        topP: 1.0,
        frequencyPenalty: 0.0,
        presencePenalty: 0.0,
        apiVersion: '2024-02-15-preview'
      },
      'gemini': {
        model: 'gemini-1.5-pro',
        temperature: 0.1,
        maxTokens: 4000,
        topP: 1.0,
        topK: 32
      },
      'glm': {
        model: 'glm-4',
        temperature: 0.1,
        maxTokens: 4000,
        topP: 1.0
      },
      'local': {
        model: 'custom',
        temperature: 0.1,
        maxTokens: 4000,
        topP: 1.0
      }
    };

    return {
      ...DEFAULTS.AI_SETTINGS,
      ...providerDefaults[this.providerName]
    };
  }

  mergeWithDefaults(userSettings) {
    const merged = { ...this.defaults, ...userSettings };

    // Validate and clamp values
    return this.validateAndClampParameters(merged);
  }

  validateAndClampParameters(params) {
    const validated = { ...params };

    // Clamp temperature
    if (validated.temperature !== undefined) {
      validated.temperature = Math.max(0, Math.min(1, validated.temperature));
    }

    // Clamp maxTokens
    if (validated.maxTokens !== undefined) {
      validated.maxTokens = Math.max(1, Math.min(8000, validated.maxTokens));
    }

    // Clamp topP
    if (validated.topP !== undefined) {
      validated.topP = Math.max(0, Math.min(1, validated.topP));
    }

    // Clamp penalties
    if (validated.frequencyPenalty !== undefined) {
      validated.frequencyPenalty = Math.max(-2, Math.min(2, validated.frequencyPenalty));
    }

    if (validated.presencePenalty !== undefined) {
      validated.presencePenalty = Math.max(-2, Math.min(2, validated.presencePenalty));
    }

    // Clamp topK (for Gemini)
    if (validated.topK !== undefined) {
      validated.topK = Math.max(1, validated.topK);
    }

    return validated;
  }

  prepareGenerationParams(options = {}) {
    const config = this.getProviderConfig();
    const params = {};

    // Map parameters based on provider configuration
    Object.entries(config.parameterMapping).forEach(([ourParam, providerParam]) => {
      const value = options[ourParam] ?? this.defaults[ourParam];
      if (value !== undefined) {
        params[providerParam] = value;
      }
    });

    // Add provider-specific parameters
    this.addProviderSpecificParams(params, options);

    logger.debug(`Prepared generation parameters for ${this.providerName}`, {
      params: this.sanitizeParamsForLogging(params)
    });

    return params;
  }

  getProviderConfig() {
    const ProviderConfiguration = require('../ai-providers/config/provider-configuration');
    const configManager = new ProviderConfiguration();
    return configManager.getConfig(this.providerName);
  }

  addProviderSpecificParams(params, options) {
    switch (this.providerName) {
      case 'openai':
        params.stream = false;
        if (options.organization) {
          params.organization = options.organization;
        }
        break;

      case 'azure-openai':
        params.stream = false;
        params.model = options.deploymentName || params.model;
        break;

      case 'gemini':
        // Gemini uses a different structure
        const generationConfig = {};
        if (params.temperature) generationConfig.temperature = params.temperature;
        if (params.maxOutputTokens) generationConfig.maxOutputTokens = params.maxOutputTokens;
        if (params.topP) generationConfig.topP = params.topP;
        if (params.topK) generationConfig.topK = params.topK;

        params.generationConfig = generationConfig;
        // Remove the individual params as they're now in generationConfig
        delete params.temperature;
        delete params.maxOutputTokens;
        delete params.topP;
        delete params.topK;
        break;

      case 'glm':
        params.stream = false;
        break;

      case 'local':
        params.stream = false;
        break;
    }
  }

  sanitizeParamsForLogging(params) {
    const sanitized = { ...params };

    // Remove sensitive information
    delete sanitized.apiKey;
    delete sanitized['api-key'];
    delete sanitized.Authorization;

    return sanitized;
  }

  optimizeForSCLGeneration(baseParams) {
    const optimized = { ...baseParams };

    // SCL-specific optimizations
    switch (this.providerName) {
      case 'openai':
      case 'azure-openai':
        // Lower temperature for more consistent code generation
        optimized.temperature = Math.min(optimized.temperature, 0.3);
        // Slightly higher frequency penalty to reduce repetition
        optimized.frequency_penalty = Math.max(optimized.frequency_penalty, 0.1);
        break;

      case 'gemini':
        optimized.temperature = Math.min(optimized.temperature, 0.3);
        if (optimized.generationConfig) {
          optimized.generationConfig.temperature = Math.min(optimized.generationConfig.temperature, 0.3);
        }
        break;

      case 'glm':
        optimized.temperature = Math.min(optimized.temperature, 0.3);
        break;

      case 'local':
        // Local models might need different tuning
        optimized.temperature = Math.min(optimized.temperature, 0.2);
        break;
    }

    return optimized;
  }
}

module.exports = ParameterManager;