const logger = require('../../shared/logger');
const { ValidationFramework } = require('../../shared/validation');

/**
 * Response Processing Utility
 * Handles AI response processing and SCL code extraction
 */
class ResponseProcessor {
  constructor(providerName) {
    this.providerName = providerName;
  }

  extractSCLCode(response) {
    try {
      let content = this.extractContent(response);

      // Clean the content
      content = this.cleanContent(content);

      // Extract SCL code block
      const sclCode = this.extractSCLBlock(content);

      // Post-process based on provider
      const processedCode = this.postProcessProviderSpecific(sclCode);

      logger.debug(`Extracted SCL code from ${this.providerName}`, {
        originalLength: content.length,
        extractedLength: processedCode.length
      });

      return processedCode;
    } catch (error) {
      logger.error(`Failed to extract SCL code from ${this.providerName} response:`, error);
      throw new Error(`Failed to extract SCL code: ${error.message}`);
    }
  }

  extractContent(response) {
    const config = this.getProviderConfig();
    const contentPath = config.responseMapping.content;

    if (typeof response === 'string') {
      return response;
    }

    // Handle Gemini special case
    if (contentPath === 'response.text()') {
      return typeof response.text === 'function' ? response.text() : '';
    }

    // Extract using the mapping path
    return this.getNestedProperty(response, contentPath) || '';
  }

  cleanContent(content) {
    if (!content || typeof content !== 'string') {
      return '';
    }

    let cleaned = content;

    // Remove markdown code block markers
    cleaned = cleaned.replace(/```(?:scl|pascal)?\s*[\r\n]*/gi, '');
    cleaned = cleaned.replace(/```\s*[\r\n]*/g, '');

    // Remove HTML tags (if any)
    cleaned = cleaned.replace(/<[^>]*>/g, '');

    // Remove extra whitespace while preserving SCL formatting
    cleaned = cleaned.replace(/\r\n/g, '\n');
    cleaned = cleaned.replace(/[ \t]+$/gm, ''); // Remove trailing spaces
    cleaned = cleaned.replace(/\n{3,}/g, '\n\n'); // Limit consecutive newlines

    return cleaned.trim();
  }

  extractSCLBlock(content) {
    // Look for FUNCTION_BLOCK or FUNCTION patterns
    const blockPattern = /(FUNCTION_BLOCK|FUNCTION)[\s\S]*?END_(FUNCTION_BLOCK|FUNCTION)/gi;
    const match = content.match(blockPattern);

    if (match && match[0]) {
      return match[0];
    }

    // If no clear block found, try to construct one from the content
    return this.constructSCLBlock(content);
  }

  constructSCLBlock(content) {
    // Check if content looks like it contains SCL code
    const hasSCLKeywords = /(?:VAR|BEGIN|END_|IF|THEN|ELSE|FOR|WHILE|REPEAT|CASE)/i.test(content);

    if (!hasSCLKeywords) {
      logger.warn(`No clear SCL code found in ${this.providerName} response`);
      return content;
    }

    // Try to wrap content in a FUNCTION_BLOCK if it's not already
    if (!content.includes('FUNCTION_BLOCK') && !content.includes('FUNCTION')) {
      const lines = content.split('\n').filter(line => line.trim());

      // Simple heuristic: if we have variable declarations and logic, wrap it
      const hasVarSection = lines.some(line => /^VAR/i.test(line.trim()));
      const hasBegin = lines.some(line => /^BEGIN/i.test(line.trim()));
      const hasEndBlock = lines.some(line => /^END_(?:FUNCTION_BLOCK|FUNCTION)/i.test(line.trim()));

      if (hasVarSection && hasBegin && !hasEndBlock) {
        return `FUNCTION_BLOCK "Generated_Block"
{ S7_Optimized_Access := 'TRUE' }
VERSION : 0.1

${content}

END_FUNCTION_BLOCK`;
      }
    }

    return content;
  }

  postProcessProviderSpecific(sclCode) {
    switch (this.providerName) {
      case 'gemini':
        return this.postProcessGeminiCode(sclCode);
      case 'glm':
        return this.postProcessGLMCode(sclCode);
      case 'local':
        return this.postProcessLocalCode(sclCode);
      default:
        return sclCode;
    }
  }

  postProcessGeminiCode(sclCode) {
    // Gemini sometimes adds explanatory text before the code
    let code = sclCode;

    // Remove any introductory text
    const codeStartIndex = Math.max(
      code.indexOf('FUNCTION_BLOCK'),
      code.indexOf('FUNCTION')
    );

    if (codeStartIndex > 100) { // If there's a lot of text before the code
      code = code.substring(codeStartIndex);
    }

    return code;
  }

  postProcessGLMCode(sclCode) {
    // GLM might need additional formatting
    let code = sclCode;

    // Ensure proper SCL block structure
    if (!code.includes('FUNCTION_BLOCK') && !code.includes('FUNCTION')) {
      // Try to detect if this looks like SCL code without block declaration
      const hasBegin = /BEGIN\s*$/im.test(code);
      const hasEndBlock = /END_FUNCTION_BLOCK\s*$/im.test(code);

      if (hasBegin && !hasEndBlock) {
        code += '\nEND_FUNCTION_BLOCK';
      }
    }

    return code;
  }

  postProcessLocalCode(sclCode) {
    // Local models might produce inconsistent formatting
    let code = sclCode;

    // Ensure consistent line endings
    code = code.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

    // Fix common formatting issues
    code = code.replace(/\n\s*\n\s*\n/g, '\n\n'); // Remove excessive blank lines

    return code;
  }

  validateSCLCode(sclCode, originalInput) {
    if (!sclCode || sclCode.trim().length === 0) {
      throw new Error('Generated SCL code is empty');
    }

    // Basic structural validation
    const validationErrors = [];

    const hasBegin = /BEGIN\s*$/im.test(sclCode);
    const hasEnd = /END_(FUNCTION_BLOCK|FUNCTION)\s*$/im.test(sclCode);
    const hasVarSection = /VAR_(INPUT|OUTPUT|TEMP|CONST)\s*$/im.test(sclCode);
    const hasBlockDeclaration = /^(FUNCTION_BLOCK|FUNCTION)/im.test(sclCode);

    if (!hasBlockDeclaration) {
      validationErrors.push('Missing FUNCTION_BLOCK or FUNCTION declaration');
    }

    if (!hasBegin) {
      validationErrors.push('Missing BEGIN statement');
    }

    if (!hasEnd) {
      validationErrors.push('Missing END_FUNCTION_BLOCK or END_FUNCTION statement');
    }

    if (!hasVarSection) {
      validationErrors.push('Missing variable declaration section');
    }

    // Check for common SCL keywords
    const requiredKeywords = ['IF', 'THEN', 'END_IF'];
    const hasKeywords = requiredKeywords.every(keyword => sclCode.includes(keyword));

    if (!hasKeywords) {
      logger.warn(`Generated SCL from ${this.providerName} may lack basic control structures`);
    }

    // Check for syntax issues
    const syntaxErrors = this.checkSCLSyntax(sclCode);
    validationErrors.push(...syntaxErrors);

    if (validationErrors.length > 0) {
      logger.warn(`SCL validation warnings for ${this.providerName}:`, validationErrors);

      // Don't throw errors for warnings, but log them
      if (validationErrors.some(error => error.includes('Missing'))) {
        logger.warn(`Generated SCL may be incomplete:`, validationErrors);
      }
    }

    // Use the validation framework for comprehensive checks
    try {
      if (ValidationFramework && ValidationFramework.validateSCLCode) {
        ValidationFramework.validateSCLCode(sclCode);
      }
    } catch (error) {
      logger.warn(`SCL validation failed for ${this.providerName}:`, error.message);
      // Don't throw error, just log it
    }

    return true;
  }

  checkSCLSyntax(sclCode) {
    const errors = [];
    const lines = sclCode.split('\n');

    // Check for common syntax errors
    lines.forEach((line, index) => {
      const trimmed = line.trim();

      // Check for unclosed comments
      if (trimmed.startsWith('(*') && !trimmed.includes('*)')) {
        errors.push(`Unclosed comment at line ${index + 1}`);
      }

      // Check for mismatched BEGIN/END blocks
      if (/BEGIN\s*$/i.test(trimmed)) {
        // This would need more sophisticated tracking for nested blocks
      }
    });

    return errors;
  }

  getProviderConfig() {
    const ProviderConfiguration = require('../ai-providers/config/provider-configuration');
    const configManager = new ProviderConfiguration();
    return configManager.getConfig(this.providerName);
  }

  getNestedProperty(obj, path) {
    return path.split('.').reduce((current, key) => {
      if (current && typeof current === 'object') {
        if (key.includes('[') && key.includes(']')) {
          // Handle array access like 'choices[0]'
          const [arrayKey, indexStr] = key.split('[');
          const index = parseInt(indexStr.replace(']', ''));
          return current[arrayKey]?.[index];
        }
        return current[key];
      }
      return undefined;
    }, obj);
  }
}

module.exports = ResponseProcessor;