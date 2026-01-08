const logger = require('../shared/logger');

class SCLValidator {
  constructor() {
    this.validationRules = new Map();
    this.initializeRules();
  }

  /**
   * Initialize validation rules
   */
  initializeRules() {
    // SCL keyword patterns
    this.validationRules.set('blockStructure', {
      pattern: /^(FUNCTION_BLOCK|FUNCTION|DATA_BLOCK|ORGANIZATION_BLOCK)\s+"[^"]*"\s*{[\s\S]*}VERSION\s*:\s*[\d\.]+\s*[\s\S]*END_(FUNCTION_BLOCK|FUNCTION|DATA_BLOCK|ORGANIZATION_BLOCK)\s*$/im,
      message: 'SCL block must have proper structure with BEGIN and END',
      required: true
    });

    this.validationRules.set('varSections', {
      pattern: /VAR_(INPUT|OUTPUT|TEMP|CONST|STATIC|IN_OUT)\s*$/im,
      message: 'Variable declarations must use VAR_INPUT, VAR_OUTPUT, VAR_TEMP, etc.',
      required: true
    });

    this.validationRules.set('beginEnd', {
      pattern: /BEGIN\s*$/im,
      endPattern: /END_(FUNCTION_BLOCK|FUNCTION|DATA_BLOCK|ORGANIZATION_BLOCK)\s*$/im,
      message: 'Block must contain BEGIN and END statements',
      required: true
    });

    // Common SCL patterns
    this.validationRules.set('assignment', {
      pattern: /:=/g,
      message: 'Assignments must use := operator'
    });

    this.validationRules.set('conditional', {
      pattern: /IF\s+.*\s+THEN\s+.*END_IF?\s*$/gim,
      message: 'IF statements must be properly structured with THEN and END_IF'
    });

    this.validationRules.set('loop', {
      pattern: /FOR\s+.*\s+DO\s+.*END_FOR\s*$/gim,
      message: 'FOR loops must be properly structured with DO and END_FOR'
    });
  }

  /**
   * Validate SCL code
   */
  async validate(sclCode, options = {}) {
    if (!sclCode || typeof sclCode !== 'string') {
      throw new Error('SCL code must be a non-empty string');
    }

    const validation = {
      isValid: true,
      errors: [],
      warnings: [],
      info: [],
      metrics: {}
    };

    try {
      logger.info('Starting SCL validation', { codeLength: sclCode.length });

      // Remove comments for validation
      const cleanCode = this.removeComments(sclCode);

      // Basic structure validation
      this.validateStructure(cleanCode, validation);

      // Syntax validation
      this.validateSyntax(cleanCode, validation);

      // Variable validation
      this.validateVariables(cleanCode, validation);

      // Logic validation
      this.validateLogic(cleanCode, validation);

      // Calculate metrics
      this.calculateMetrics(cleanCode, validation);

      logger.info('SCL validation completed', validation);

      return validation;
    } catch (error) {
      logger.error('SCL validation failed:', error);
      return {
        isValid: false,
        errors: [{ message: 'Validation process failed: ' + error.message, line: 0, type: 'system' }],
        warnings: [],
        info: [],
        metrics: {}
      };
    }
  }

  /**
   * Remove comments from SCL code
   */
  removeComments(code) {
    return code
      // Remove single-line comments (//)
      .replace(/\/\/.*$/gm, '')
      // Remove multi-line comments (*...*)
      .replace(/\*[\s\S]*?\*/gs, '')
      .trim();
  }

  /**
   * Validate basic SCL structure
   */
  validateStructure(code, validation) {
    const lines = code.split('\n');
    const cleanLines = lines.filter(line => line.trim().length > 0);

    // Check for block declaration
    const blockMatch = code.match(/^(FUNCTION_BLOCK|FUNCTION|DATA_BLOCK|ORGANIZATION_BLOCK)\s+"[^"]*"/im);
    if (!blockMatch) {
      validation.errors.push({
        message: 'Missing block declaration (FUNCTION_BLOCK, FUNCTION, etc.)',
        line: 0,
        type: 'structure'
      });
      validation.isValid = false;
    }

    // Check for END statement
    const endMatch = code.match(/END_(FUNCTION_BLOCK|FUNCTION|DATA_BLOCK|ORGANIZATION_BLOCK)\s*$/im);
    if (!endMatch) {
      validation.errors.push({
        message: 'Missing END statement for block',
        line: lines.length - 1,
        type: 'structure'
      });
      validation.isValid = false;
    }

    // Check for BEGIN statement
    const beginMatch = code.match(/BEGIN\s*$/im);
    if (!beginMatch) {
      validation.warnings.push({
        message: 'Missing BEGIN statement',
        line: lines.indexOf(blockMatch?.[0] || '') + 1,
        type: 'structure'
      });
    }

    // Check variable sections
    const varSections = code.match(/VAR_(INPUT|OUTPUT|TEMP|CONST|STATIC|IN_OUT)\s*$/gim);
    if (!varSections || varSections.length === 0) {
      validation.warnings.push({
        message: 'No variable declaration sections found',
        line: 0,
        type: 'structure'
      });
    }
  }

  /**
   * Validate SCL syntax
   */
  validateSyntax(code, validation) {
    const lines = code.split('\n');

    lines.forEach((line, index) => {
      const lineNum = index + 1;
      const trimmed = line.trim();

      if (trimmed.length === 0 || trimmed.startsWith('//') || trimmed.startsWith('*')) {
        return; // Skip empty lines and comments
      }

      // Check for invalid characters
      const invalidChars = /[^\w\s\-\+\*\/\=\!\>\<\&\|\(\)\[\]\{\}\:\,\.\;\#\%\$\"]/g;
      const invalidMatches = trimmed.match(invalidChars);
      if (invalidMatches) {
        validation.errors.push({
          message: `Invalid character(s) found: ${invalidMatches.join(', ')}`,
          line: lineNum,
          type: 'syntax'
        });
        validation.isValid = false;
      }

      // Check assignment syntax
      if (trimmed.includes('=') && !trimmed.includes(':=')) {
        validation.errors.push({
          message: 'Use := for assignment, not =',
          line: lineNum,
          type: 'syntax'
        });
        validation.isValid = false;
      }

      // Check IF statement structure
      if (trimmed.toUpperCase().startsWith('IF ')) {
        if (!trimmed.toUpperCase().includes('THEN')) {
          validation.errors.push({
            message: 'IF statement missing THEN',
            line: lineNum,
            type: 'syntax'
          });
          validation.isValid = false;
        }
      }

      // Check FOR loop structure
      if (trimmed.toUpperCase().startsWith('FOR ')) {
        if (!trimmed.toUpperCase().includes('TO') && !trimmed.toUpperCase().includes('DO')) {
          validation.errors.push({
            message: 'FOR loop missing TO and DO',
            line: lineNum,
            type: 'syntax'
          });
          validation.isValid = false;
        }
      }

      // Check string literal quotes
      const openQuotes = (trimmed.match(/'/g) || []).length;
      const closeQuotes = (trimmed.match(/'/g) || []).length;
      if (openQuotes !== closeQuotes) {
        validation.errors.push({
          message: 'Unmatched string literal quotes',
          line: lineNum,
          type: 'syntax'
        });
        validation.isValid = false;
      }
    });
  }

  /**
   * Validate variable usage
   */
  validateVariables(code, validation) {
    const variables = this.extractVariables(code);
    const usedVariables = this.extractUsedVariables(code);

    // Check for undeclared variables
    usedVariables.forEach(variable => {
      if (!variables.declared.has(variable.name) && !this.isSystemVariable(variable.name)) {
        validation.warnings.push({
          message: `Variable '${variable.name}' used but not declared`,
          line: variable.line,
          type: 'variable'
        });
      }
    });

    // Check for unused variables
    variables.declared.forEach((varInfo, name) => {
      if (!usedVariables.some(used => used.name === name) && !this.isSystemVariable(name)) {
        validation.info.push({
          message: `Variable '${name}' declared but never used`,
          line: varInfo.line,
          type: 'variable'
        });
      }
    });
  }

  /**
   * Validate logic flow
   */
  validateLogic(code, validation) {
    const lines = code.split('\n');
    let braceDepth = 0;
    let ifDepth = 0;

    lines.forEach((line, index) => {
      const lineNum = index + 1;
      const trimmed = line.trim().toUpperCase();

      // Check brace matching
      if (trimmed.includes('{')) braceDepth++;
      if (trimmed.includes('}')) braceDepth--;

      // Check IF/END_IF matching
      if (trimmed.startsWith('IF ')) ifDepth++;
      if (trimmed.startsWith('END_IF')) ifDepth--;

      // Check for unreachable code
      if (trimmed.includes('RETURN') && index < lines.length - 1) {
        const remainingLines = lines.slice(index + 1).filter(l =>
          !l.trim().toUpperCase().startsWith('END_') &&
          l.trim().length > 0 &&
          !l.trim().startsWith('//') &&
          !l.trim().startsWith('*')
        );

        if (remainingLines.length > 0) {
          validation.warnings.push({
            message: 'Unreachable code after RETURN statement',
            line: lineNum,
            type: 'logic'
          });
        }
      }
    });

    // Check for unmatched structures
    if (braceDepth !== 0) {
      validation.errors.push({
        message: `Unmatched braces: ${braceDepth > 0 ? 'opening' : 'closing'} braces remaining`,
        line: 0,
        type: 'logic'
      });
      validation.isValid = false;
    }

    if (ifDepth !== 0) {
      validation.errors.push({
        message: `Unmatched IF statements: ${ifDepth > 0 ? 'missing END_IF' : 'extra END_IF'}`,
        line: 0,
        type: 'logic'
      });
      validation.isValid = false;
    }
  }

  /**
   * Extract variables from declarations
   */
  extractVariables(code) {
    const variables = {
      declared: new Map(),
      input: new Set(),
      output: new Set(),
      temp: new Set()
    };

    const lines = code.split('\n');
    let currentSection = null;

    lines.forEach((line, index) => {
      const trimmed = line.trim().toUpperCase();
      const lineNum = index + 1;

      // Track variable section
      if (trimmed.startsWith('VAR_INPUT')) currentSection = 'INPUT';
      else if (trimmed.startsWith('VAR_OUTPUT')) currentSection = 'OUTPUT';
      else if (trimmed.startsWith('VAR_TEMP')) currentSection = 'TEMP';
      else if (trimmed.startsWith('VAR')) currentSection = 'TEMP';
      else if (trimmed.startsWith('END_VAR')) currentSection = null;

      // Extract variable declarations
      if (currentSection && trimmed.includes(':')) {
        const match = trimmed.match(/^(\w+)\s*:\s*(.+);?\s*$/);
        if (match) {
          const varName = match[1];
          const varType = match[2].replace(';', '');

          variables.declared.set(varName, { type: varType, line: lineNum, section: currentSection });
          variables[currentSection.toLowerCase()].add(varName);
        }
      }
    });

    return variables;
  }

  /**
   * Extract used variables from code
   */
  extractUsedVariables(code) {
    const variables = [];
    const lines = code.split('\n');
    let currentBlock = null;

    lines.forEach((line, index) => {
      const trimmed = line.trim();

      // Track current block for context
      const blockMatch = trimmed.match(/^(FUNCTION_BLOCK|FUNCTION)\s+"([^"]*)"/);
      if (blockMatch) {
        currentBlock = blockMatch[1];
      }

      // Find variable usage in assignments and expressions
      const varPattern = /\b([A-Za-z_][A-Za-z0-9_]*)\b/g;
      let match;
      while ((match = varPattern.exec(trimmed)) !== null) {
        const varName = match[1];

        // Filter out keywords and literals
        if (!this.isSCLKeyword(varName) && !this.isNumericLiteral(varName)) {
          variables.push({
            name: varName,
            line: index + 1,
            block: currentBlock
          });
        }
      }
    });

    return variables;
  }

  /**
   * Calculate code metrics
   */
  calculateMetrics(code, validation) {
    const lines = code.split('\n');
    const cleanLines = lines.filter(line =>
      line.trim().length > 0 &&
      !line.trim().startsWith('//') &&
      !line.trim().startsWith('*')
    );

    validation.metrics = {
      totalLines: lines.length,
      codeLines: cleanLines.length,
      commentLines: lines.length - cleanLines.length,
      complexity: this.calculateComplexity(code),
      estimatedExecutionTime: this.estimateExecutionTime(code)
    };
  }

  /**
   * Calculate cyclomatic complexity
   */
  calculateComplexity(code) {
    let complexity = 1; // Base complexity

    // Count decision points
    const decisionPatterns = [
      /\bIF\s+/gi,
      /\bELSIF\s+/gi,
      /\bELSE\s+/gi,
      /\bCASE\s+/gi,
      /\bFOR\s+/gi,
      /\bWHILE\s+/gi,
      /\bREPEAT\s+/gi
    ];

    decisionPatterns.forEach(pattern => {
      const matches = code.match(pattern);
      if (matches) {
        complexity += matches.length;
      }
    });

    return complexity;
  }

  /**
   * Estimate execution time (very basic)
   */
  estimateExecutionTime(code) {
    // This is a very basic estimation for PLC scan cycle time
    const lines = code.split('\n');
    const logicLines = lines.filter(line => {
      const trimmed = line.trim();
      return trimmed.length > 0 &&
             !trimmed.startsWith('//') &&
             !trimmed.startsWith('*') &&
             !trimmed.toUpperCase().includes('VAR_') &&
             !trimmed.toUpperCase().includes('END_VAR');
    });

    // Rough estimate: 0.1ms per logic line (very approximate)
    return {
      estimatedMs: logicLines.length * 0.1,
      scanCycleImpact: logicLines.length < 50 ? 'Low' : logicLines.length < 200 ? 'Medium' : 'High'
    };
  }

  /**
   * Check if word is SCL keyword
   */
  isSCLKeyword(word) {
    const keywords = [
      'IF', 'THEN', 'ELSIF', 'ELSE', 'END_IF',
      'FOR', 'TO', 'BY', 'DO', 'END_FOR',
      'WHILE', 'DO', 'END_WHILE',
      'REPEAT', 'UNTIL', 'END_REPEAT',
      'CASE', 'OF', 'END_CASE',
      'FUNCTION_BLOCK', 'FUNCTION', 'DATA_BLOCK', 'ORGANIZATION_BLOCK',
      'VAR_INPUT', 'VAR_OUTPUT', 'VAR_TEMP', 'VAR', 'END_VAR',
      'BEGIN', 'END', 'TRUE', 'FALSE',
      'AND', 'OR', 'NOT', 'XOR',
      'BOOL', 'INT', 'DINT', 'REAL', 'TIME', 'DATE', 'STRING',
      'TON', 'TOF', 'TP', 'CTU', 'CTD', 'CTUD'
    ];
    return keywords.includes(word.toUpperCase());
  }

  /**
   * Check if word is numeric literal
   */
  isNumericLiteral(word) {
    return /^-?\d+(\.\d+)?([KTGM]?)$/i.test(word);
  }

  /**
   * Check if variable is system variable
   */
  isSystemVariable(name) {
    // System variables in SCL
    const systemVars = [
      'P_FIRST_SCAN', 'P_LAST_SCAN', 'P_CYCLE', 'P_CYCLE_VAL',
      'CLK_1HZ', 'CLK_2HZ', 'CLK_10HZ'
    ];
    return systemVars.includes(name);
  }

  /**
   * Quick validation for common issues
   */
  quickValidate(code) {
    const issues = [];

    // Quick syntax checks
    if (!code.includes('BEGIN')) {
      issues.push('Missing BEGIN statement');
    }

    if (!code.includes('END_')) {
      issues.push('Missing END statement');
    }

    if (!code.includes('VAR_')) {
      issues.push('Missing variable declarations');
    }

    return {
      isValid: issues.length === 0,
      issues: issues
    };
  }
}

// Export singleton instance
module.exports = new SCLValidator();