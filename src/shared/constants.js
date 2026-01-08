const path = require('path');
const { app } = require('electron');

// 应用程序常量
const APP_NAME = 'PLC AI Agent';               // 应用程序名称
const APP_VERSION = '1.0.0';                  // 应用程序版本
const APP_ID = 'com.plc-ai-agent.app';           // 应用程序ID

// 文件路径
const PATHS = {
  // 基础路径
  USER_DATA: app ? app.getPath('userData') : path.join(process.cwd(), 'temp'),       // 用户数据目录
  TEMP: app ? path.join(app.getPath('userData'), 'temp') : path.join(process.cwd(), 'temp'), // 临时文件目录
  LOGS: app ? path.join(app.getPath('userData'), 'logs') : path.join(process.cwd(), 'temp', 'logs'), // 日志文件目录

  // 源代码路径
  MAIN_PROCESS: path.join(__dirname, '..', 'main'),       // 主进程目录
  RENDERER_PROCESS: path.join(__dirname, '..', 'renderer'), // 渲染进程目录
  SERVICES: path.join(__dirname, '..', 'services'),        // 服务层目录
  NATIVE_HELPER: path.join(__dirname, '..', 'native', 'TiaHelper'), // 原生辅助程序目录
  SHARED: path.join(__dirname),                           // 共享文件目录

  // 构建路径
  BUILD_DIR: path.join(process.cwd(), 'build'),             // 构建输出目录
  NATIVE_BUILD_DIR: path.join(process.cwd(), 'build', 'native') // 原生代码构建目录
};

// 文件扩展名
const FILE_EXTENSIONS = {
  TIA_PROJECT: ['.ap17', '.ap18', '.ap19'],  // TIA Portal 项目文件扩展名
  SCL_CODE: '.scl',                        // SCL 代码文件扩展名
  LAD_XML: '.xml',                         // LAD（梯形图）XML 文件扩展名
  CONFIG: '.json',                          // 配置文件扩展名
  LOG: '.log'                              // 日志文件扩展名
};

// AI 提供商
const AI_PROVIDERS = {
  OPENAI: 'openai',         // OpenAI 提供商
  AZURE_OPENAI: 'azure-openai', // Azure OpenAI 提供商
  GEMINI: 'gemini',         // Google Gemini 提供商
  GLM: 'glm',              // 智谱 GLM 提供商
  LOCAL: 'local'            // 本地模型提供商
};

// AI Models
const AI_MODELS = {
  [AI_PROVIDERS.OPENAI]: {
    GPT_3_5_TURBO: 'gpt-3.5-turbo',
    GPT_4: 'gpt-4',
    GPT_4_TURBO_PREVIEW: 'gpt-4-turbo-preview',
    GPT_4O: 'gpt-4o',
    GPT_4O_MINI: 'gpt-4o-mini'
  },
  [AI_PROVIDERS.AZURE_OPENAI]: {
    GPT_35_TURBO: 'gpt-35-turbo',
    GPT_4: 'gpt-4',
    GPT_4_32K: 'gpt-4-32k',
    GPT_4O: 'gpt-4o',
    GPT_4O_MINI: 'gpt-4o-mini'
  },
  [AI_PROVIDERS.GEMINI]: {
    GEMINI_1_5_PRO: 'gemini-1.5-pro',
    GEMINI_1_5_FLASH: 'gemini-1.5-flash',
    GEMINI_1_0_PRO: 'gemini-1.0-pro'
  },
  [AI_PROVIDERS.GLM]: {
    GLM_4: 'glm-4',
    GLM_3_TURBO: 'glm-3-turbo',
    GLM_4V: 'glm-4v',
    CODEGEEX_4: 'codegeex-4'
  },
  [AI_PROVIDERS.LOCAL]: {
    CODELLAMA_7B: 'codellama-7b',
    CODELLAMA_13B: 'codellama-13b',
    LLAMA_3_8B: 'llama-3-8b',
    LLAMA_3_70B: 'llama-3-70b',
    CUSTOM: 'custom'
  }
};

// TIA Portal 常量
const TIA = {
  VERSIONS: {                    // TIA Portal 版本
    V17: 'v17',                 // 版本 17
    V18: 'v18',                 // 版本 18
    V19: 'v19'                  // 版本 19
  },
  PLC_TYPES: {                    // PLC 类型
    S7_1200: 'S7-1200',         // S7-1200 系列
    S7_1500: 'S7-1500',         // S7-1500 系列
    S7_300: 'S7-300',           // S7-300 系列
    S7_400: 'S7-400'            // S7-400 系列
  },
  BLOCK_TYPES: {                   // 块类型
    FB: 'FB',                    // 功能块 (Function Block)
    FC: 'FC',                    // 功能 (Function)
    OB: 'OB'                     // 组织块 (Organization Block)
  },
  DEFAULT_FOLDERS: {              // 默认文件夹
    PROGRAM_BLOCKS: 'Program blocks',           // 程序块文件夹
    TECHNOLOGICAL_OBJECTS: 'Technological objects', // 工艺对象文件夹
    STATIONARY: 'Stationary'                   // 静态组件文件夹
  }
};

// 代码生成状态
const GENERATION_STATUS = {
  PENDING: 'pending',        // 等待中
  GENERATING: 'generating',  // 生成中
  VALIDATING: 'validating',  // 验证中
  CONVERTING: 'converting',  // 转换中
  IMPORTING: 'importing',    // 导入中
  COMPLETED: 'completed',    // 已完成
  FAILED: 'failed'           // 失败
};

// IPC 通信通道
const IPC_CHANNELS = {
  // 代码生成
  GENERATE_CODE: 'generate-code',                 // 生成代码请求
  GENERATE_CODE_RESPONSE: 'generate-code-response', // 生成代码响应
  GENERATION_PROGRESS: 'generation-progress',       // 代码生成进度更新

  // TIA Portal 集成
  IMPORT_TO_TIA: 'import-to-tia',              // 导入到 TIA Portal 请求
  IMPORT_TO_TIA_RESPONSE: 'import-to-tia-response', // 导入到 TIA Portal 响应

  // AI 提供商管理
  AI_PROVIDERS: 'ai-providers',                   // 获取 AI 提供商列表
  AI_PROVIDERS_RESPONSE: 'ai-providers-response', // AI 提供商列表响应
  AI_PROVIDER_INFO: 'ai-provider-info',            // 获取当前 AI 提供商信息
  AI_PROVIDER_INFO_RESPONSE: 'ai-provider-info-response', // AI 提供商信息响应
  SWITCH_AI_PROVIDER: 'switch-ai-provider',       // 切换 AI 提供商请求
  SWITCH_AI_PROVIDER_RESPONSE: 'switch-ai-provider-response', // 切换 AI 提供商响应
  TEST_AI_PROVIDER: 'test-ai-provider',          // 测试 AI 提供商连接
  TEST_AI_PROVIDER_RESPONSE: 'test-ai-provider-response', // AI 提供商测试响应

  // 会话管理
  CREATE_SESSION: 'create-session',               // 创建会话请求
  CREATE_SESSION_RESPONSE: 'create-session-response', // 创建会话响应
  LOAD_SESSION: 'load-session',                   // 加载会话请求
  LOAD_SESSION_RESPONSE: 'load-session-response',   // 加载会话响应
  LIST_SESSIONS: 'list-sessions',               // 列出会话请求
  LIST_SESSIONS_RESPONSE: 'list-sessions-response', // 会话列表响应

  // 应用程序状态
  APP_STATUS: 'app-status',                     // 获取应用状态
  ERROR: 'error'                                // 错误消息
};

// Error Codes
const ERROR_CODES = {
  // General errors
  UNKNOWN_ERROR: 'UNKNOWN_ERROR',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  FILE_SYSTEM_ERROR: 'FILE_SYSTEM_ERROR',

  // AI Service errors
  AI_SERVICE_ERROR: 'AI_SERVICE_ERROR',
  AI_API_KEY_INVALID: 'AI_API_KEY_INVALID',
  AI_RATE_LIMIT_EXCEEDED: 'AI_RATE_LIMIT_EXCEEDED',
  AI_MODEL_UNAVAILABLE: 'AI_MODEL_UNAVAILABLE',

  // TIA Portal errors
  TIA_NOT_INSTALLED: 'TIA_NOT_INSTALLED',
  TIA_CONNECTION_ERROR: 'TIA_CONNECTION_ERROR',
  TIA_PROJECT_NOT_FOUND: 'TIA_PROJECT_NOT_FOUND',
  TIA_VERSION_INCOMPATIBLE: 'TIA_VERSION_INCOMPATIBLE',
  TIA_PERMISSION_DENIED: 'TIA_PERMISSION_DENIED',

  // Code generation errors
  INVALID_SCL_SYNTAX: 'INVALID_SCL_SYNTAX',
  SCL_VALIDATION_FAILED: 'SCL_VALIDATION_FAILED',
  LAD_CONVERSION_FAILED: 'LAD_CONVERSION_FAILED',
  XML_VALIDATION_FAILED: 'XML_VALIDATION_FAILED',

  // Session errors
  SESSION_NOT_FOUND: 'SESSION_NOT_FOUND',
  GENERATION_NOT_FOUND: 'GENERATION_NOT_FOUND',
  SESSION_CORRUPTED: 'SESSION_CORRUPTED'
};

// Performance Constants
const PERFORMANCE = {
  // Time limits (milliseconds)
  CODE_GENERATION_TIMEOUT: 30000,     // 30 seconds
  LAD_CONVERSION_TIMEOUT: 10000,      // 10 seconds
  TIA_IMPORT_TIMEOUT: 60000,          // 60 seconds
  TIA_COMPILE_TIMEOUT: 120000,         // 2 minutes

  // File size limits (bytes)
  MAX_SCL_CODE_SIZE: 50000,           // 50KB
  MAX_LAD_XML_SIZE: 100000,           // 100KB
  MAX_USER_INPUT_SIZE: 5000,          // 5KB
  MAX_SESSION_DESCRIPTION_SIZE: 500,    // 500 bytes

  // Memory limits
  MAX_MEMORY_USAGE: 104857600,        // 100MB
  MAX_TEMP_FILES_PER_SESSION: 10       // Maximum temp files
};

// Configuration Defaults
const DEFAULTS = {
  SESSION: {
    NAME: 'New Session',
    DESCRIPTION: '',
    AI_PROVIDER: AI_PROVIDERS.OPENAI,
    AI_MODEL: AI_MODELS[AI_PROVIDERS.OPENAI].GPT_4_TURBO_PREVIEW,
    TIA_VERSION: TIA.VERSIONS.V17,
    PLC_TYPE: TIA.PLC_TYPES.S7_1500,
    OUTPUT_FORMAT: 'scl',
    AUTO_IMPORT: false,
    VALIDATE_BEFORE_IMPORT: true
  },

  AI_SETTINGS: {
    PROVIDER: AI_PROVIDERS.OPENAI,
    MODEL: AI_MODELS[AI_PROVIDERS.OPENAI].GPT_4_TURBO_PREVIEW,
    TEMPERATURE: 0.1,
    MAX_TOKENS: 4000,
    TOP_P: 1.0,
    FREQUENCY_PENALTY: 0.0,
    PRESENCE_PENALTY: 0.0
  },

  TIA_SETTINGS: {
    VERSION: TIA.VERSIONS.V17,
    PLC_TYPE: TIA.PLC_TYPES.S7_1500,
    BACKUP_BEFORE_SAVE: true,
    INCREMENTAL_COMPILE: true
  }
};

// Logging Constants
const LOGGING = {
  LEVELS: {
    ERROR: 'error',
    WARN: 'warn',
    INFO: 'info',
    DEBUG: 'debug'
  },
  LOG_RETENTION_DAYS: 7,
  MAX_LOG_SIZE: 10 * 1024 * 1024,  // 10MB
  MAX_LOG_FILES: 10
};

// UI Constants
const UI = {
  WINDOW: {
    DEFAULT_WIDTH: 1200,
    DEFAULT_HEIGHT: 800,
    MIN_WIDTH: 800,
    MIN_HEIGHT: 600,
    CENTER_SCREEN: true
  },

  THEMES: {
    LIGHT: 'light',
    DARK: 'dark',
    AUTO: 'auto'
  },

  EDITOR: {
    THEME: 'vs-dark',
    FONT_SIZE: 14,
    WORD_WRAP: 'on',
    MINIMAP: { enabled: false },
    LINE_NUMBERS: 'on'
  }
};

// Development Constants
const DEVELOPMENT = {
  IS_DEVELOPMENT: process.env.NODE_ENV === 'development',
  DEBUG_MODE: process.env.NODE_ENV === 'development' || process.env.DEBUG === 'true',
  HOT_RELOAD: process.env.NODE_ENV === 'development'
};

// Export all constants
module.exports = {
  // Application
  APP_NAME,
  APP_VERSION,
  APP_ID,

  // Paths and files
  PATHS,
  FILE_EXTENSIONS,

  // AI and models
  AI_PROVIDERS,
  AI_MODELS,

  // TIA Portal
  TIA,

  // Status and states
  GENERATION_STATUS,

  // IPC communication
  IPC_CHANNELS,

  // Error handling
  ERROR_CODES,

  // Performance limits
  PERFORMANCE,

  // Configuration defaults
  DEFAULTS,

  // Logging
  LOGGING,

  // UI
  UI,

  // Development
  DEVELOPMENT
};