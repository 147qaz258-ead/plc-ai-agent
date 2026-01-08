/**
 * Environment Configuration Loader
 * 支持从.env.local文件加载AI API配置
 */

const path = require('path');
const fs = require('fs');
const logger = require('../../shared/logger');

// 加载dotenv
require('dotenv').config({ path: '.env.local' });

class EnvConfigLoader {
  constructor() {
    this.config = this.loadEnvironmentConfig();
  }

  /**
   * 加载环境变量配置
   */
  loadEnvironmentConfig() {
    const config = {
      // OpenAI配置
      openai: {
        apiKey: process.env.OPENAI_API_KEY,
        model: process.env.OPENAI_MODEL || 'gpt-4o',
        organization: process.env.OPENAI_ORGANIZATION,
        temperature: this.parseFloat(process.env.OPENAI_TEMPERATURE, 0.1),
        maxTokens: this.parseInt(process.env.OPENAI_MAX_TOKENS, 4000),
        topP: this.parseFloat(process.env.OPENAI_TOP_P, 1.0),
        frequencyPenalty: 0.0,
        presencePenalty: 0.0,
        timeout: this.parseInt(process.env.API_TIMEOUT, 30000)
      },

      // Azure OpenAI配置
      'azure-openai': {
        apiKey: process.env.AZURE_OPENAI_API_KEY,
        endpoint: process.env.AZURE_OPENAI_ENDPOINT,
        deploymentName: process.env.AZURE_OPENAI_DEPLOYMENT_NAME,
        apiVersion: process.env.AZURE_OPENAI_API_VERSION || '2024-02-15-preview',
        temperature: this.parseFloat(process.env.AZURE_OPENAI_TEMPERATURE, 0.1),
        maxTokens: this.parseInt(process.env.AZURE_OPENAI_MAX_TOKENS, 4000),
        topP: this.parseFloat(process.env.AZURE_OPENAI_TOP_P, 1.0),
        frequencyPenalty: 0.0,
        presencePenalty: 0.0,
        timeout: this.parseInt(process.env.API_TIMEOUT, 30000)
      },

      // Gemini配置
      gemini: {
        apiKey: process.env.GEMINI_API_KEY,
        model: process.env.GEMINI_MODEL || 'gemini-1.5-pro',
        temperature: this.parseFloat(process.env.GEMINI_TEMPERATURE, 0.1),
        topP: this.parseFloat(process.env.GEMINI_TOP_P, 1.0),
        topK: this.parseInt(process.env.GEMINI_TOP_K, 32),
        maxTokens: this.parseInt(process.env.GEMINI_MAX_TOKENS, 4000),
        timeout: this.parseInt(process.env.API_TIMEOUT, 30000)
      },

      // GLM配置
      glm: {
        apiKey: process.env.GLM_API_KEY,
        model: process.env.GLM_MODEL || 'glm-4',
        endpoint: process.env.GLM_ENDPOINT || 'https://open.bigmodel.cn/api/paas/v4/chat/completions',
        temperature: this.parseFloat(process.env.GLM_TEMPERATURE, 0.1),
        topP: this.parseFloat(process.env.GLM_TOP_P, 1.0),
        maxTokens: this.parseInt(process.env.GLM_MAX_TOKENS, 4000),
        frequencyPenalty: 0.0,
        presencePenalty: 0.0,
        timeout: this.parseInt(process.env.API_TIMEOUT, 30000)
      },

      // Local模型配置
      local: {
        endpoint: process.env.LOCAL_ENDPOINT || 'http://localhost:8080',
        model: process.env.LOCAL_MODEL || 'custom',
        temperature: this.parseFloat(process.env.LOCAL_TEMPERATURE, 0.1),
        topP: this.parseFloat(process.env.LOCAL_TOP_P, 1.0),
        maxTokens: this.parseInt(process.env.LOCAL_MAX_TOKENS, 4000),
        timeout: this.parseInt(process.env.API_TIMEOUT, 30000)
      }
    };

    logger.info('Environment configuration loaded', {
      openai: !!config.openai.apiKey,
      azureOpenai: !!config['azure-openai'].apiKey,
      gemini: !!config.gemini.apiKey,
      glm: !!config.glm.apiKey,
      local: !!config.local.endpoint
    });

    return config;
  }

  /**
   * 获取指定提供商的配置
   * @param {string} providerName - 提供商名称
   * @returns {Object} 提供商配置
   */
  getProviderConfig(providerName) {
    const config = this.config[providerName];
    if (!config) {
      throw new Error(`Unknown provider: ${providerName}`);
    }

    // 验证必需字段
    const missingFields = this.getMissingRequiredFields(providerName, config);
    if (missingFields.length > 0) {
      logger.warn(`Missing required fields for ${providerName}:`, missingFields);
      throw new Error(`Missing required fields for ${providerName}: ${missingFields.join(', ')}`);
    }

    return { ...config }; // 返回配置的副本
  }

  /**
   * 获取所有提供商的配置
   * @returns {Object} 所有提供商配置
   */
  getAllConfigs() {
    return { ...this.config };
  }

  /**
   * 获取默认提供商
   * @returns {string} 默认提供商名称
   */
  getDefaultProvider() {
    return process.env.DEFAULT_AI_PROVIDER || 'openai';
  }

  /**
   * 检查提供商是否可用
   * @param {string} providerName - 提供商名称
   * @returns {boolean} 是否可用
   */
  isProviderAvailable(providerName) {
    const config = this.config[providerName];
    if (!config) return false;

    const requiredFields = this.getRequiredFields(providerName);
    return requiredFields.every(field => config[field]);
  }

  /**
   * 获取可用的提供商列表
   * @returns {Array} 可用的提供商名称数组
   */
  getAvailableProviders() {
    return Object.keys(this.config).filter(provider =>
      this.isProviderAvailable(provider)
    );
  }

  /**
   * 验证提供商配置
   * @param {string} providerName - 提供商名称
   * @param {Object} settings - 用户设置
   * @returns {Object} 验证结果
   */
  validateProviderSettings(providerName, settings) {
    try {
      const config = this.getProviderConfig(providerName);
      const missingFields = this.getMissingRequiredFields(providerName, { ...config, ...settings });

      return {
        valid: missingFields.length === 0,
        errors: missingFields,
        config: { ...config, ...settings }
      };
    } catch (error) {
      return {
        valid: false,
        errors: [error.message],
        config: null
      };
    }
  }

  /**
   * 获取提供商的必需字段
   * @param {string} providerName - 提供商名称
   * @returns {Array} 必需字段数组
   */
  getRequiredFields(providerName) {
    const requiredFields = {
      openai: ['apiKey'],
      'azure-openai': ['apiKey', 'endpoint', 'deploymentName'],
      gemini: ['apiKey'],
      glm: ['apiKey'],
      local: ['endpoint']
    };

    return requiredFields[providerName] || [];
  }

  /**
   * 获取缺失的必需字段
   * @param {string} providerName - 提供商名称
   * @param {Object} config - 配置对象
   * @returns {Array} 缺失字段数组
   */
  getMissingRequiredFields(providerName, config) {
    const requiredFields = this.getRequiredFields(providerName);
    return requiredFields.filter(field => !config[field]);
  }

  /**
   * 安全的整数解析
   * @param {string} value - 要解析的值
   * @param {number} defaultValue - 默认值
   * @returns {number} 解析结果
   */
  parseInt(value, defaultValue = 0) {
    const parsed = parseInt(value, 10);
    return isNaN(parsed) ? defaultValue : parsed;
  }

  /**
   * 安全的浮点数解析
   * @param {string} value - 要解析的值
   * @param {number} defaultValue - 默认值
   * @returns {number} 解析结果
   */
  parseFloat(value, defaultValue = 0) {
    const parsed = parseFloat(value);
    return isNaN(parsed) ? defaultValue : parsed;
  }

  /**
   * 检查.env.local文件是否存在
   * @returns {boolean} 文件是否存在
   */
  hasEnvFile() {
    return fs.existsSync('.env.local');
  }

  /**
   * 获取配置文件路径
   * @returns {string} 配置文件路径
   */
  getEnvFilePath() {
    return path.resolve('.env.local');
  }

  /**
   * 重新加载配置
   */
  reload() {
    // 重新加载环境变量
    require('dotenv').config({ path: '.env.local', override: true });
    this.config = this.loadEnvironmentConfig();
    logger.info('Environment configuration reloaded');
  }
}

// 创建单例实例
const envConfigLoader = new EnvConfigLoader();

module.exports = envConfigLoader;