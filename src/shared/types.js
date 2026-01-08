const { GENERATION_STATUS, AI_PROVIDERS, TIA } = require('./constants');

/**
 * Session interface
 * @typedef {Object} Session
 * @property {string} id - UUID
 * @property {string} name - User-defined session name
 * @property {string} [description] - Session description
 * @property {Date} createdAt - Creation timestamp
 * @property {Date} updatedAt - Last modification timestamp
 * @property {SessionSettings} settings - Session-specific settings
 */

/**
 * Session Settings interface
 * @typedef {Object} SessionSettings
 * @property {string} aiProvider - AI provider name
 * @property {string} tiaVersion - Target TIA Portal version
 * @property {'scl'|'lad'} outputFormat - Preferred output format
 * @property {boolean} autoImport - Auto-import to TIA flag
 * @property {boolean} validateBeforeImport - Validation flag
 */

/**
 * Code Generation interface
 * @typedef {Object} CodeGeneration
 * @property {string} id - UUID
 * @property {string} sessionId - Parent session ID
 * @property {string} userInput - Natural language input
 * @property {string} [sclCode] - Generated SCL code
 * @property {string} [ladXml] - Converted LAD XML
 * @property {ImportResult} [importResult] - TIA import result
 * @property {Date} timestamp - Generation timestamp
 * @property {string} status - Processing status
 * @property {string} [error] - Error message if failed
 */

/**
 * Import Result interface
 * @typedef {Object} ImportResult
 * @property {boolean} success - Import success flag
 * @property {string} [projectId] - TIA project ID
 * @property {string} [blockName] - Imported block name
 * @property {boolean} [compileSuccess] - Compilation result
 * @property {string} [error] - Import error message
 * @property {Date} timestamp - Import timestamp
 */

/**
 * AI Service Settings interface
 * @typedef {Object} AISettings
 * @property {string} provider - AI provider name
 * @property {string} model - AI model name
 * @property {number} [temperature] - Sampling temperature (0-1)
 * @property {number} [maxTokens] - Maximum response tokens
 * @property {number} [topP] - Nucleus sampling parameter
 * @property {number} [frequencyPenalty] - Frequency penalty (-2 to 2)
 * @property {number} [presencePenalty] - Presence penalty (-2 to 2)
 * @property {string} [apiKey] - API key (should be encrypted)
 * @property {string} [endpoint] - Custom endpoint URL (for Azure)
 */

/**
 * TIA Portal Settings interface
 * @typedef {Object} TiaSettings
 * @property {string} version - TIA Portal version
 * @property {string} [projectPath] - Path to TIA project file
 * @property {string} plcType - PLC type
 * @property {boolean} [backupBeforeSave] - Create backup before saving
 * @property {boolean} [incrementalCompile] - Use incremental compilation
 */

/**
 * Generate Code Request interface
 * @typedef {Object} GenerateCodeRequest
 * @property {string} sessionId - Session ID
 * @property {string} userInput - Natural language input
 * @property {SessionSettings} settings - Generation settings
 */

/**
 * Generate Code Response interface
 * @typedef {Object} GenerateCodeResponse
 * @property {string} generationId - Generation ID
 * @property {string} status - Generation status
 * @property {string} [sclCode] - Generated SCL code
 * @property {string} [ladXml] - Converted LAD XML
 * @property {string} [error] - Error message
 * @property {number} timestamp - Response timestamp
 */

/**
 * Generation Progress interface
 * @typedef {Object} GenerationProgress
 * @property {string} generationId - Generation ID
 * @property {'ai-processing'|'validation'|'conversion'|'import'} stage - Current stage
 * @property {number} progress - Progress percentage (0-100)
 * @property {string} message - Progress message
 * @property {number} timestamp - Progress timestamp
 */

/**
 * Import to TIA Request interface
 * @typedef {Object} ImportToTiaRequest
 * @property {string} generationId - Generation ID
 * @property {string} [projectPath] - TIA project path
 * @property {string} [blockName] - Block name
 * @property {string} [folderPath] - Target folder path
 */

/**
 * Import to TIA Response interface
 * @typedef {Object} ImportToTiaResponse
 * @property {boolean} success - Import success
 * @property {string} [projectId] - Project ID
 * @property {string} [blockName] - Block name
 * @property {'success'|'warnings'|'errors'} [compileResult] - Compilation result
 * @property {string[]} [warnings] - Compilation warnings
 * @property {string[]} [errors] - Compilation errors
 * @property {string} [error] - Error message
 */

/**
 * App Status interface
 * @typedef {Object} AppStatus
 * @property {boolean} tiaInstalled - TIA Portal installed flag
 * @property {string} [tiaVersion] - Detected TIA version
 * @property {boolean} aiConnected - AI service connection status
 * @property {string} [currentSession] - Current session ID
 */

/**
 * Error Message interface
 * @typedef {Object} ErrorMessage
 * @property {string} code - Error code
 * @property {string} message - User-friendly message
 * @property {any} [details] - Technical details
 * @property {number} timestamp - Error timestamp
 */

/**
 * File Info interface
 * @typedef {Object} FileInfo
 * @property {string} path - File path
 * @property {string} name - File name
 * @property {string} extension - File extension
 * @property {number} size - File size in bytes
 * @property {Date} createdAt - Creation timestamp
 * @property {Date} modifiedAt - Last modification timestamp
 */

/**
 * TIA Project Info interface
 * @typedef {Object} TiaProjectInfo
 * @property {string} projectId - Project ID
 * @property {string} projectName - Project name
 * @property {string} projectPath - Project file path
 * @property {string} plcType - PLC type
 * @property {string} version - TIA version
 * @property {TiaBlockInfo[]} blocks - Project blocks
 */

/**
 * TIA Block Info interface
 * @typedef {Object} TiaBlockInfo
 * @property {string} name - Block name
 * @property {string} type - Block type
 * @property {string} language - Programming language
 * @property {string} [folder] - Folder location
 * @property {Date} [modifiedAt] - Last modification timestamp
 */

/**
 * Compilation Result interface
 * @typedef {Object} CompilationResult
 * @property {'success'|'warnings'|'errors'} result - Overall result
 * @property {CompilationMessage[]} warnings - Warning messages
 * @property {CompilationMessage[]} errors - Error messages
 * @property {Date} compiledAt - Compilation timestamp
 */

/**
 * Compilation Message interface
 * @typedef {Object} CompilationMessage
 * @property {string} message - Message text
 * @property {string} [block] - Block name
 * @property {number} [line] - Line number
 * @property {number} [column] - Column number
 * @property {string} type - Message type (warning/error)
 */

/**
 * Session List Item interface
 * @typedef {Object} SessionListItem
 * @property {string} id - Session ID
 * @property {string} name - Session name
 * @property {string} [description] - Session description
 * @property {Date} updatedAt - Last update timestamp
 * @property {number} generationCount - Number of generations
 * @property {string} lastStatus - Status of last generation
 */

/**
 * Export Settings interface
 * @typedef {Object} ExportSettings
 * @property {'json'|'csv'|'pdf'} format - Export format
 * @property {boolean} includeCode - Include generated code
 * @property {boolean} includeHistory - Include generation history
 * @property {boolean} includeSettings - Include session settings
 * @property {DateRange} [dateRange] - Date range filter
 */

/**
 * Date Range interface
 * @typedef {Object} DateRange
 * @property {Date} startDate - Start date
 * @property {Date} endDate - End date
 */

/**
 * UI State interface
 * @typedef {Object} UIState
 * @property {string} currentView - Current view name
 * @property {string} [currentSession] - Current session ID
 * @property {string} [currentGeneration] - Current generation ID
 * @property {Object} [editorState] - Editor state
 * @property {boolean} [sidebarCollapsed] - Sidebar collapsed state
 * @property {string} [theme] - Current theme
 */

/**
 * Progress Update interface
 * @typedef {Object} ProgressUpdate
 * @property {string} operation - Operation name
 * @property {number} progress - Progress percentage (0-100)
 * @property {string} message - Status message
 * @property {Object} [details] - Additional details
 * @property {Date} timestamp - Update timestamp
 */

// Export type utilities
class TypeUtils {
  /**
   * Check if value is a valid UUID
   * @param {any} value - Value to check
   * @returns {boolean} True if valid UUID
   */
  static isValidUuid(value) {
    return typeof value === 'string' &&
           /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
  }

  /**
   * Check if value is a valid generation status
   * @param {any} value - Value to check
   * @returns {boolean} True if valid status
   */
  static isValidGenerationStatus(value) {
    return typeof value === 'string' && Object.values(GENERATION_STATUS).includes(value);
  }

  /**
   * Check if value is a valid AI provider
   * @param {any} value - Value to check
   * @returns {boolean} True if valid provider
   */
  static isValidAiProvider(value) {
    return typeof value === 'string' && Object.values(AI_PROVIDERS).includes(value);
  }

  /**
   * Check if value is a valid TIA version
   * @param {any} value - Value to check
   * @returns {boolean} True if valid version
   */
  static isValidTiaVersion(value) {
    return typeof value === 'string' && Object.values(TIA.VERSIONS).includes(value);
  }

  /**
   * Check if value is a valid TIA PLC type
   * @param {any} value - Value to check
   * @returns {boolean} True if valid PLC type
   */
  static isValidPlcType(value) {
    return typeof value === 'string' && Object.values(TIA.PLC_TYPES).includes(value);
  }

  /**
   * Validate session object structure
   * @param {any} session - Session to validate
   * @returns {boolean} True if valid session
   */
  static isValidSession(session) {
    return session &&
           typeof session === 'object' &&
           this.isValidUuid(session.id) &&
           typeof session.name === 'string' &&
           session.name.trim().length > 0 &&
           typeof session.settings === 'object' &&
           this.isValidAiProvider(session.settings.aiProvider) &&
           this.isValidTiaVersion(session.settings.tiaVersion);
  }

  /**
   * Validate generation object structure
   * @param {any} generation - Generation to validate
   * @returns {boolean} True if valid generation
   */
  static isValidGeneration(generation) {
    return generation &&
           typeof generation === 'object' &&
           this.isValidUuid(generation.id) &&
           this.isValidUuid(generation.sessionId) &&
           typeof generation.userInput === 'string' &&
           this.isValidGenerationStatus(generation.status);
  }
}

module.exports = {
  TypeUtils,
  // Export constant enums for external use
  GENERATION_STATUS,
  AI_PROVIDERS,
  TIA
};