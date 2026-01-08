const logger = require('./logger');

class ValidationError extends Error {
  constructor(message, field = null, code = null) {
    super(message);
    this.name = 'ValidationError';
    this.field = field;
    this.code = code;
  }
}

class ValidationFramework {
  /**
   * Validate session data
   */
  validateSession(session) {
    const errors = [];

    // Name validation
    if (!session.name) {
      errors.push({ field: 'name', message: 'Session name is required' });
    } else if (typeof session.name !== 'string') {
      errors.push({ field: 'name', message: 'Session name must be a string' });
    } else if (session.name.trim().length < 3) {
      errors.push({ field: 'name', message: 'Session name must be at least 3 characters' });
    } else if (session.name.trim().length > 100) {
      errors.push({ field: 'name', message: 'Session name must be less than 100 characters' });
    }

    // Description validation (optional)
    if (session.description !== undefined) {
      if (typeof session.description !== 'string') {
        errors.push({ field: 'description', message: 'Session description must be a string' });
      } else if (session.description.length > 500) {
        errors.push({ field: 'description', message: 'Session description must be less than 500 characters' });
      }
    }

    // Settings validation
    if (!session.settings) {
      errors.push({ field: 'settings', message: 'Session settings are required' });
    } else {
      try {
        if (typeof session.settings === 'string') {
          // Try to parse JSON string
          JSON.parse(session.settings);
        } else if (typeof session.settings !== 'object') {
          errors.push({ field: 'settings', message: 'Session settings must be an object or JSON string' });
        }
      } catch (error) {
        errors.push({ field: 'settings', message: 'Session settings must be valid JSON' });
      }
    }

    if (errors.length > 0) {
      throw new ValidationError('Session validation failed', null, 'SESSION_VALIDATION_ERROR', errors);
    }

    return true;
  }

  /**
   * Validate generation data
   */
  validateGeneration(generation) {
    const errors = [];

    // Session ID validation
    if (!generation.sessionId) {
      errors.push({ field: 'sessionId', message: 'Session ID is required' });
    } else if (typeof generation.sessionId !== 'string') {
      errors.push({ field: 'sessionId', message: 'Session ID must be a string' });
    }

    // User input validation
    if (!generation.userInput) {
      errors.push({ field: 'userInput', message: 'User input is required' });
    } else if (typeof generation.userInput !== 'string') {
      errors.push({ field: 'userInput', message: 'User input must be a string' });
    } else if (generation.userInput.trim().length < 10) {
      errors.push({ field: 'userInput', message: 'User input must be at least 10 characters' });
    } else if (generation.userInput.trim().length > 5000) {
      errors.push({ field: 'userInput', message: 'User input must be less than 5000 characters' });
    }

    // Status validation
    const validStatuses = ['pending', 'generating', 'validating', 'converting', 'importing', 'completed', 'failed'];
    if (generation.status && !validStatuses.includes(generation.status)) {
      errors.push({ field: 'status', message: `Invalid status. Must be one of: ${validStatuses.join(', ')}` });
    }

    // SCL code validation (optional)
    if (generation.sclCode !== undefined && generation.sclCode !== null) {
      if (typeof generation.sclCode !== 'string') {
        errors.push({ field: 'sclCode', message: 'SCL code must be a string' });
      } else if (generation.sclCode.length > 50000) {
        errors.push({ field: 'sclCode', message: 'SCL code must be less than 50,000 characters' });
      }
    }

    // LAD XML validation (optional)
    if (generation.ladXml !== undefined && generation.ladXml !== null) {
      if (typeof generation.ladXml !== 'string') {
        errors.push({ field: 'ladXml', message: 'LAD XML must be a string' });
      } else if (generation.ladXml.length > 100000) {
        errors.push({ field: 'ladXml', message: 'LAD XML must be less than 100,000 characters' });
      }
    }

    if (errors.length > 0) {
      throw new ValidationError('Generation validation failed', null, 'GENERATION_VALIDATION_ERROR', errors);
    }

    return true;
  }

  /**
   * Validate file path for security
   */
  validateFilePath(filePath, allowedBasePath = null) {
    if (!filePath || typeof filePath !== 'string') {
      throw new ValidationError('File path is required and must be a string', null, 'INVALID_FILE_PATH');
    }

    // Normalize path
    const normalizedPath = path.resolve(filePath);

    // Check for path traversal attempts
    if (filePath.includes('..') || filePath.includes('~') || filePath.startsWith('/')) {
      throw new ValidationError('Path traversal detected', null, 'PATH_TRAVERSAL_ERROR');
    }

    // Check against allowed base path if provided
    if (allowedBasePath) {
      const normalizedBasePath = path.resolve(allowedBasePath);
      if (!normalizedPath.startsWith(normalizedBasePath)) {
        throw new ValidationError('File path outside allowed directory', null, 'FILE_PATH_OUTSIDE_BOUNDS');
      }
    }

    return true;
  }

  /**
   * Validate AI provider settings
   */
  validateAiProviderSettings(settings) {
    const errors = [];

    if (!settings) {
      errors.push({ message: 'AI provider settings are required' });
      return errors;
    }

    // Provider name validation
    if (!settings.provider) {
      errors.push({ field: 'provider', message: 'AI provider name is required' });
    } else {
      const validProviders = ['openai', 'azure-openai', 'local'];
      if (!validProviders.includes(settings.provider.toLowerCase())) {
        errors.push({ field: 'provider', message: `Invalid provider. Must be one of: ${validProviders.join(', ')}` });
      }
    }

    // API key validation (for non-local providers)
    if (settings.provider !== 'local') {
      if (!settings.apiKey) {
        errors.push({ field: 'apiKey', message: 'API key is required for this provider' });
      } else if (typeof settings.apiKey !== 'string' || settings.apiKey.length < 10) {
        errors.push({ field: 'apiKey', message: 'Valid API key is required' });
      }
    }

    // Model validation
    if (settings.model) {
      const validModels = {
        openai: ['gpt-3.5-turbo', 'gpt-4', 'gpt-4-turbo-preview'],
        'azure-openai': ['gpt-35-turbo', 'gpt-4', 'gpt-4-32k'],
        local: ['codellama-7b', 'codellama-13b', 'custom']
      };

      const providerModels = validModels[settings.provider.toLowerCase()];
      if (providerModels && !providerModels.includes(settings.model)) {
        errors.push({
          field: 'model',
          message: `Invalid model for ${settings.provider}. Must be one of: ${providerModels.join(', ')}`
        });
      }
    }

    if (errors.length > 0) {
      throw new ValidationError('AI provider settings validation failed', null, 'AI_SETTINGS_VALIDATION_ERROR', errors);
    }

    return true;
  }

  /**
   * Validate TIA Portal settings
   */
  validateTiaSettings(settings) {
    const errors = [];

    if (!settings) {
      errors.push({ message: 'TIA settings are required' });
      return errors;
    }

    // Version validation
    if (!settings.version) {
      errors.push({ field: 'version', message: 'TIA Portal version is required' });
    } else {
      const validVersions = ['v17', 'v18', 'v19'];
      if (!validVersions.includes(settings.version.toLowerCase())) {
        errors.push({ field: 'version', message: `Invalid TIA version. Must be one of: ${validVersions.join(', ')}` });
      }
    }

    // Project path validation (if provided)
    if (settings.projectPath) {
      try {
        this.validateFilePath(settings.projectPath);

        // Check if path has correct extension
        if (!settings.projectPath.match(/\.ap\d+$/i)) {
          errors.push({ field: 'projectPath', message: 'TIA project must have .apXX extension' });
        }
      } catch (error) {
        errors.push({ field: 'projectPath', message: error.message });
      }
    }

    // PLC type validation
    if (settings.plcType) {
      const validPlcTypes = ['S7-1200', 'S7-1500', 'S7-300', 'S7-400'];
      if (!validPlcTypes.includes(settings.plcType)) {
        errors.push({ field: 'plcType', message: `Invalid PLC type. Must be one of: ${validPlcTypes.join(', ')}` });
      }
    }

    if (errors.length > 0) {
      throw new ValidationError('TIA settings validation failed', null, 'TIA_SETTINGS_VALIDATION_ERROR', errors);
    }

    return true;
  }

  /**
   * Sanitize string input
   */
  sanitizeString(input, maxLength = null) {
    if (typeof input !== 'string') {
      return '';
    }

    let sanitized = input.trim();

    // Remove potentially dangerous characters
    sanitized = sanitized.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');

    // Limit length if specified
    if (maxLength && sanitized.length > maxLength) {
      sanitized = sanitized.substring(0, maxLength);
    }

    return sanitized;
  }

  /**
   * Validate UUID format
   */
  isValidUuid(uuid) {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    return uuidRegex.test(uuid);
  }
}

module.exports = {
  ValidationError,
  ValidationFramework: new ValidationFramework()
};