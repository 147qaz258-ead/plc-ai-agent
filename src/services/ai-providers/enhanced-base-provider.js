const logger = require('../../shared/logger');
const { ValidationFramework } = require('../../shared/validation');
const ParameterManager = require('../utils/parameter-manager');
const ErrorHandler = require('../utils/error-handler');
const ResponseProcessor = require('../utils/response-processor');
const { getSystemPrompt, optimizePromptForProvider } = require('./config/system-prompts');

/**
 * Enhanced Base AI Provider
 * Eliminates code duplication while maintaining extensibility
 */
class EnhancedBaseAIProvider {
  constructor(name, providerConfig = {}) {
    this.name = name;
    this.providerConfig = providerConfig;
    this.settings = {};
    this.initialized = false;
    this.parameterManager = new ParameterManager(name);
    this.errorHandler = new ErrorHandler(name);
    this.responseProcessor = new ResponseProcessor(name);

    // Provider-specific hooks to be overridden
    this.hooks = {
      beforeGeneration: null,
      afterGeneration: null,
      onError: null,
      onResponse: null
    };
  }

  /**
   * Initialize provider with validation and configuration
   */
  async initialize(settings = {}) {
    try {
      // Validate provider-specific settings
      this.validateProviderSettings(settings);

      // Merge with provider defaults
      this.settings = this.parameterManager.mergeWithDefaults(settings);

      // Initialize provider-specific client
      await this.initializeClient();

      // Setup provider hooks
      this.setupHooks();

      this.initialized = true;
      logger.info(`${this.name} provider initialized successfully`, {
        model: this.settings.model,
        endpoint: this.settings.endpoint
      });

    } catch (error) {
      logger.error(`${this.name} provider initialization failed:`, error);
      throw this.errorHandler.createProviderError('INITIALIZATION_FAILED', error);
    }
  }

  /**
   * Core SCL generation method - eliminates code duplication
   */
  async generateSCL(userInput, options = {}) {
    const generationId = this.generateId();

    try {
      // 1. Pre-generation validation
      this.validateGenerationInput(userInput, options);

      // 2. Execute beforeGeneration hook
      await this.executeHook('beforeGeneration', { userInput, options, generationId });

      // 3. Construct prompt with context
      const prompt = this.constructEnhancedSCLPrompt(userInput, options);

      // 4. Prepare generation parameters
      const generationParams = this.parameterManager.prepareGenerationParams(options);

      // 5. Generate content using provider-specific method
      const response = await this.generate(prompt, generationParams);

      // 6. Execute response processing hook
      const processedResponse = await this.executeHook('onResponse', { response, generationId });

      // 7. Extract and validate SCL code
      const sclCode = this.responseProcessor.extractSCLCode(processedResponse || response);
      this.responseProcessor.validateSCLCode(sclCode, userInput);

      // 8. Execute afterGeneration hook
      const enhancedCode = await this.executeHook('afterGeneration', {
        code: sclCode,
        userInput,
        options,
        generationId
      });

      // 9. Return standardized response
      return this.createStandardResponse({
        code: enhancedCode || sclCode,
        response: processedResponse || response,
        generationId,
        userInput
      });

    } catch (error) {
      // Execute error handling hook
      await this.executeHook('onError', { error, userInput, options, generationId });

      throw this.errorHandler.createGenerationError(error, {
        provider: this.name,
        userInput: userInput.substring(0, 100),
        generationId
      });
    }
  }

  /**
   * Provider-specific initialization - to be overridden
   */
  async initializeClient() {
    throw new Error('initializeClient must be implemented by subclass');
  }

  /**
   * Provider-specific generation - to be overridden
   */
  async generate(prompt, params) {
    throw new Error('generate must be implemented by subclass');
  }

  /**
   * Validate provider-specific settings - to be overridden
   */
  validateProviderSettings(settings) {
    // Default validation
    ValidationFramework.validateAiProviderSettings(settings);
  }

  /**
   * Setup provider-specific hooks - to be overridden
   */
  setupHooks() {
    // Default hooks - providers can override
  }

  /**
   * Enhanced SCL prompt construction with unified system prompts
   */
  constructEnhancedSCLPrompt(userInput, options = {}) {
    const context = this.buildPromptContext(userInput, options);

    // 使用统一的系统提示词配置
    const templateType = options.templateType || 'SCL_CODE_TEMPLATE';
    const basePrompt = getSystemPrompt(templateType, context);

    // 为特定提供商优化提示词
    return optimizePromptForProvider(this.name, basePrompt);
  }

  /**
   * Build context for prompt construction
   */
  buildPromptContext(userInput, options) {
    return {
      userInput,
      plcType: options.plcType || this.settings.plcType || 'S7-1500',
      blockType: options.blockType || 'FUNCTION_BLOCK',
      complexity: options.complexity || 'medium',
      constraints: options.constraints || [],
      examples: options.examples || [],
      providerName: this.name,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Get SCL prompt template - now uses unified system prompts
   * @deprecated 使用 constructEnhancedSCLPrompt 替代
   */
  getSCLPromptTemplate() {
    // 保持向后兼容，但推荐使用统一的提示词系统
    return getSystemPrompt('SCL_CODE_TEMPLATE');
  }

  /**
   * Hook execution system
   */
  async executeHook(hookName, data) {
    const hook = this.hooks[hookName];
    if (typeof hook === 'function') {
      try {
        return await hook.call(this, data);
      } catch (error) {
        logger.warn(`Hook ${hookName} failed for ${this.name}:`, error);
        return data; // Return original data if hook fails
      }
    }
    return data;
  }

  /**
   * Create standardized response format
   */
  createStandardResponse({ code, response, generationId, userInput }) {
    return {
      generationId,
      code,
      provider: this.name,
      model: response.model || this.settings.model,
      usage: response.usage || { totalTokens: 0 },
      timestamp: new Date().toISOString(),
      metadata: {
        inputLength: userInput.length,
        outputLength: code.length,
        generationTime: Date.now() - (response.startTime || Date.now()),
        finishReason: response.finishReason || 'stop'
      }
    };
  }

  /**
   * Validate generation input
   */
  validateGenerationInput(userInput, options) {
    if (!userInput || userInput.trim().length < 10) {
      throw new Error('User input must be at least 10 characters long');
    }

    if (userInput.length > 5000) {
      throw new Error('User input exceeds maximum length of 5000 characters');
    }

    // Additional validation based on options
    if (options.complexity && !['simple', 'medium', 'complex'].includes(options.complexity)) {
      throw new Error('Invalid complexity level. Must be: simple, medium, or complex');
    }
  }

  /**
   * Template interpolation utility with sanitization
   */
  interpolateTemplate(template, context) {
    let result = template;

    // Replace simple variables with sanitization
    Object.entries(context).forEach(([key, value]) => {
      if (typeof value === 'string' || typeof value === 'number') {
        const sanitizedValue = this.sanitizeTemplateValue(value);
        const regex = new RegExp(`{{${key}}}`, 'g');
        result = result.replace(regex, sanitizedValue);
      }
    });

    // Handle simple conditionals
    result = result.replace(/{{#if (\w+)}}([\s\S]*?){{\/if}}/g, (match, prop, content) => {
      const value = context[prop];
      if (Array.isArray(value) && value.length > 0) {
        return content.replace(/{{#each}}([\s\S]*?){{\/each}}/g, (eachMatch, eachContent) => {
          return value.map(item => {
            const sanitizedItem = this.sanitizeTemplateValue(item);
            return eachContent.replace(/{{this}}/g, sanitizedItem);
          }).join('\n');
        });
      }
      return '';
    });

    return result;
  }

  /**
   * Sanitize template values to prevent injection
   */
  sanitizeTemplateValue(value) {
    if (typeof value !== 'string') {
      return value;
    }

    // Remove potentially dangerous characters
    return value
      .replace(/[<>]/g, '') // Remove HTML brackets
      .replace(/javascript:/gi, '') // Remove JavaScript protocol
      .replace(/on\w+\s*=/gi, '') // Remove event handlers
      .replace(/[\r\n]/g, ' ') // Replace newlines with spaces
      .trim();
  }

  /**
   * Generate unique ID
   */
  generateId() {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Test provider connectivity
   */
  async test() {
    try {
      const testPrompt = 'Generate a simple SCL function block with one boolean input and output.';
      await this.generateSCL(testPrompt);
      return { success: true, provider: this.name };
    } catch (error) {
      logger.error(`${this.name} provider test failed:`, error);
      return { success: false, provider: this.name, error: error.message };
    }
  }

  /**
   * Get provider info
   */
  getInfo() {
    return {
      name: this.name,
      model: this.settings.model,
      initialized: this.initialized,
      settings: { ...this.settings }
    };
  }

  /**
   * Cleanup resources
   */
  async cleanup() {
    this.initialized = false;
    logger.info(`${this.name} provider cleaned up`);
  }
}

module.exports = EnhancedBaseAIProvider;