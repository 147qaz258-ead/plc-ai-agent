const logger = require('../../shared/logger');

// Error codes definition
const ERROR_CODES = {
  AI_API_KEY_INVALID: 'AI_API_KEY_INVALID',
  AI_RATE_LIMIT_EXCEEDED: 'AI_RATE_LIMIT_EXCEEDED',
  AI_MODEL_UNAVAILABLE: 'AI_MODEL_UNAVAILABLE',
  AI_SERVICE_ERROR: 'AI_SERVICE_ERROR',
  TIA_NOT_INSTALLED: 'TIA_NOT_INSTALLED',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  SESSION_NOT_FOUND: 'SESSION_NOT_FOUND',
  INTERNAL_ERROR: 'INTERNAL_ERROR'
};

/**
 * Error Handling Framework
 * Centralized error handling for AI providers
 */
class ErrorHandler {
  constructor(providerName) {
    this.providerName = providerName;
  }

  createProviderError(type, originalError, context = {}) {
    const error = new Error(this.getProviderErrorMessage(type, originalError));
    error.code = ERROR_CODES[type] || 'UNKNOWN_ERROR';
    error.provider = this.providerName;
    error.originalError = originalError;
    error.context = context;
    error.timestamp = new Date().toISOString();

    logger.error(`${this.providerName} provider error:`, {
      type,
      code: error.code,
      message: error.message,
      context,
      originalError: originalError?.message
    });

    return error;
  }

  createGenerationError(originalError, context = {}) {
    const error = new Error(this.getGenerationErrorMessage(originalError, context));
    error.code = this.mapErrorCode(originalError);
    error.provider = this.providerName;
    error.originalError = originalError;
    error.context = context;
    error.timestamp = new Date().toISOString();
    error.isGenerationError = true;

    logger.error(`${this.providerName} generation failed:`, {
      code: error.code,
      message: error.message,
      context,
      originalError: originalError?.message
    });

    return error;
  }

  mapErrorCode(originalError) {
    const config = this.getProviderConfig();
    const status = originalError.status || originalError.response?.status;

    if (status && config.errorMapping[status]) {
      return ERROR_CODES[config.errorMapping[status]] || 'UNKNOWN_ERROR';
    }

    // Map based on error message content
    const message = originalError.message?.toLowerCase() || '';

    if (message.includes('rate limit') || message.includes('too many requests')) {
      return ERROR_CODES.AI_RATE_LIMIT_EXCEEDED;
    }

    if (message.includes('api key') || message.includes('unauthorized') || message.includes('authentication')) {
      return ERROR_CODES.AI_API_KEY_INVALID;
    }

    if (message.includes('model') && (message.includes('not found') || message.includes('unavailable'))) {
      return ERROR_CODES.AI_MODEL_UNAVAILABLE;
    }

    if (message.includes('timeout') || message.includes('deadline exceeded')) {
      return 'TIMEOUT_ERROR';
    }

    if (message.includes('network') || message.includes('connection')) {
      return 'NETWORK_ERROR';
    }

    return ERROR_CODES.AI_SERVICE_ERROR;
  }

  getProviderErrorMessage(type, originalError) {
    const messages = {
      INITIALIZATION_FAILED: `Failed to initialize ${this.providerName} provider: ${originalError.message}`,
      API_KEY_INVALID: `Invalid or expired API key for ${this.providerName}. Please check your credentials.`,
      RATE_LIMIT_EXCEEDED: `Rate limit exceeded for ${this.providerName}. Please try again later.`,
      MODEL_UNAVAILABLE: `The selected model is not available for ${this.providerName}. Please choose a different model.`,
      ACCESS_FORBIDDEN: `Access forbidden for ${this.providerName}. Check your API key and permissions.`,
      DEPLOYMENT_NOT_FOUND: `Azure deployment not found. Please check your deployment name and endpoint.`,
      NETWORK_ERROR: `Network error occurred while connecting to ${this.providerName}. Please check your connection.`,
      TIMEOUT_ERROR: `Request to ${this.providerName} timed out. Please try again.`,
      INVALID_REQUEST: `Invalid request sent to ${this.providerName}: ${originalError.message}`,
      UNKNOWN_ERROR: `Unknown error occurred with ${this.providerName}: ${originalError.message}`
    };

    return messages[type] || messages.UNKNOWN_ERROR;
  }

  getGenerationErrorMessage(originalError, context = {}) {
    const baseMessage = `Code generation failed with ${this.providerName}: ${originalError.message}`;

    if (context.userInput) {
      return `${baseMessage} (Input: "${context.userInput.substring(0, 50)}...")`;
    }

    return baseMessage;
  }

  getProviderConfig() {
    const ProviderConfiguration = require('../ai-providers/config/provider-configuration');
    const configManager = new ProviderConfiguration();
    return configManager.getConfig(this.providerName);
  }

  async handleRetry(error, retryCount = 0, maxRetries = 3) {
    const retryableErrors = [
      ERROR_CODES.AI_RATE_LIMIT_EXCEEDED,
      'NETWORK_ERROR',
      'TIMEOUT_ERROR'
    ];

    const isRetryable = retryableErrors.includes(error.code) &&
      retryCount < maxRetries;

    if (isRetryable) {
      const delay = Math.min(1000 * Math.pow(2, retryCount), 10000); // Exponential backoff

      logger.info(`Retrying ${this.providerName} request after ${delay}ms (attempt ${retryCount + 1}/${maxRetries})`);

      await this.sleep(delay);
      return true;
    }

    return false;
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  createErrorResponse(error, requestId) {
    return {
      success: false,
      error: {
        code: error.code,
        message: error.message,
        provider: this.providerName,
        requestId,
        timestamp: error.timestamp,
        retryable: this.isRetryableError(error),
        suggestions: this.getErrorSuggestions(error)
      }
    };
  }

  isRetryableError(error) {
    const retryableCodes = [
      ERROR_CODES.AI_RATE_LIMIT_EXCEEDED,
      'NETWORK_ERROR',
      'TIMEOUT_ERROR',
      'UNKNOWN_ERROR'
    ];

    return retryableCodes.includes(error.code);
  }

  getErrorSuggestions(error) {
    const suggestions = {
      [ERROR_CODES.AI_API_KEY_INVALID]: [
        'Check your API key is correct',
        'Ensure your API key has not expired',
        'Verify your subscription is active'
      ],
      [ERROR_CODES.AI_RATE_LIMIT_EXCEEDED]: [
        'Wait a few minutes before trying again',
        'Consider upgrading your plan for higher limits',
        'Reduce the frequency of requests'
      ],
      [ERROR_CODES.AI_MODEL_UNAVAILABLE]: [
        'Try a different model',
        'Check if the model name is spelled correctly',
        'Verify the model is available in your region'
      ],
      'NETWORK_ERROR': [
        'Check your internet connection',
        'Verify the provider endpoint is accessible',
        'Try again in a few moments'
      ],
      'TIMEOUT_ERROR': [
        'Try again with a shorter request',
        'Check your network connection',
        'Consider reducing the maximum response length'
      ]
    };

    return suggestions[error.code] || ['Try again later', 'Contact support if the problem persists'];
  }
}

module.exports = ErrorHandler;
module.exports.ERROR_CODES = ERROR_CODES;