/**
 * 统一的AI系统提示词配置
 * 消除重复代码，提供一致的中文提示词
 */

const SYSTEM_PROMPTS = {
  // 主要的PLC编程助手提示词
  PLC_ASSISTANT: `你是一个专业的PLC编程助手，专门生成西门子PLC的SCL代码。请根据用户的需求生成符合IEC 61131-3标准的可编译的SCL代码。`,

  // SCL代码生成基础模板
  SCL_CODE_TEMPLATE: `你是一个专业的西门子PLC编程专家，专门生成高质量的SCL（Structured Control Language）代码。

请根据用户需求生成符合以下要求的SCL代码：

🎯 核心要求：
1. 生成语法正确的SCL代码，确保能在TIA Portal中编译通过
2. 遵循IEC 61131-3标准和西门子编程规范
3. 包含完整的变量声明，使用合适的数据类型
4. 添加详细的中文注释，解释逻辑和功能
5. 使用标准命名规范（如输入输出变量使用前缀）
6. 实现完善的错误处理和边界条件管理
7. 在适当的地方考虑安全因素

🔧 目标系统：
- PLC类型: {{plcType}}
- 程序块类型: {{blockType}}
- 生成时间: {{timestamp}}
- AI提供商: {{providerName}}

📝 用户需求:
{{userInput}}

{{#if constraints.length}}
📋 附加约束:
{{#each constraints}}
- {{this}}
{{/each}}
{{/if}}

🎨 输出格式：
仅提供SCL代码块，使用FUNCTION_BLOCK或FUNCTION包装。
包含完整的VAR_INPUT、VAR_OUTPUT、VAR_TEMP和VAR声明部分。
添加全面的注释说明逻辑流程和安全考虑。

标准结构示例：
FUNCTION_BLOCK "Block_Name"
{ S7_Optimized_Access := 'TRUE' }
VERSION : 0.1
AUTHOR : 'AI Assistant'

VAR_INPUT
    // 输入变量声明（带注释）
END_VAR

VAR_OUTPUT
    // 输出变量声明（带注释）
END_VAR

VAR_TEMP
    // 临时变量声明（带注释）
END_VAR

VAR
    // 内部变量声明（带注释）
END_VAR

BEGIN
    // 逻辑实现（带错误处理）
END_FUNCTION_BLOCK

请生成可直接使用的SCL代码：`,

  // 简化的提示词，用于快速生成
  SIMPLE_SCL_TEMPLATE: `生成西门子PLC SCL代码，要求：
1. 语法正确，可编译
2. 符合IEC 61131-3标准
3. 包含完整变量声明
4. 添加中文注释
5. 使用标准命名规范

用户需求：{{userInput}}

生成SCL代码：`,

  // 错误处理提示词
  ERROR_RECOVERY: `请修正以下SCL代码中的错误：
{{errorCode}}

修正要求：
1. 修复语法错误
2. 确保可编译
3. 保持原有功能逻辑
4. 添加必要的错误处理

修正后的代码：`,

  // 代码优化提示词
  CODE_OPTIMIZATION: `请优化以下SCL代码：
{{originalCode}}

优化方向：
1. 提高执行效率
2. 减少内存使用
3. 增强可读性
4. 改进错误处理
5. 添加诊断功能

优化后的代码：`
};

/**
 * 获取指定类型的系统提示词
 * @param {string} type - 提示词类型
 * @param {Object} context - 上下文数据（用于模板变量替换）
 * @returns {string} 处理后的提示词
 */
function getSystemPrompt(type = 'PLC_ASSISTANT', context = {}) {
  const template = SYSTEM_PROMPTS[type] || SYSTEM_PROMPTS.PLC_ASSISTANT;

  if (!context || Object.keys(context).length === 0) {
    return template;
  }

  // 简单的模板变量替换
  let result = template;

  // 替换 {{variable}} 格式的变量
  Object.entries(context).forEach(([key, value]) => {
    const regex = new RegExp(`{{\\s*${key}\\s*}}`, 'g');
    result = result.replace(regex, value);
  });

  // 处理 {{#if condition}} ... {{/if}} 条件块
  result = result.replace(/{{#if\s+(\w+)}}([\s\S]*?){{\/if}}/g, (match, condition, content) => {
    const value = context[condition];
    if (value && (Array.isArray(value) ? value.length > 0 : Boolean(value))) {
      return content;
    }
    return '';
  });

  // 处理 {{#each array}} ... {{/each}} 循环块
  result = result.replace(/{{#each\s+(\w+)}}([\s\S]*?){{\/each}}/g, (match, arrayName, itemTemplate) => {
    const array = context[arrayName];
    if (Array.isArray(array)) {
      return array.map(item => {
        return itemTemplate.replace(/{{this}}/g, item);
      }).join('\n');
    }
    return '';
  });

  return result.trim();
}

/**
 * 为特定AI提供商优化提示词
 * @param {string} providerName - 提供商名称
 * @param {string} basePrompt - 基础提示词
 * @returns {string} 优化后的提示词
 */
function optimizePromptForProvider(providerName, basePrompt) {
  // 目前使用统一的提示词，未来可以为不同提供商添加特定优化
  switch (providerName) {
    case 'gemini':
      return basePrompt;
    case 'openai':
    case 'azure-openai':
      return basePrompt;
    case 'glm':
      return basePrompt;
    case 'local':
      return basePrompt;
    default:
      return basePrompt;
  }
}

module.exports = {
  SYSTEM_PROMPTS,
  getSystemPrompt,
  optimizePromptForProvider
};