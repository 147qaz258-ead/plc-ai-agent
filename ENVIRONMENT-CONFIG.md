# 环境变量配置指南

本文档说明如何使用 `.env.local` 文件进行统一的AI API配置。

## 📁 配置文件

### 创建配置文件

1. 复制模板文件：
```bash
cp .env.example .env.local
```

2. 编辑 `.env.local` 文件，填入您的API密钥

## 🔑 API配置

### OpenAI
```env
OPENAI_API_KEY=sk-your-openai-api-key-here
OPENAI_MODEL=gpt-4o
OPENAI_ORGANIZATION=org-your-organization-id-here
OPENAI_TEMPERATURE=0.1
OPENAI_MAX_TOKENS=4000
```

### Azure OpenAI
```env
AZURE_OPENAI_API_KEY=your-azure-openai-api-key-here
AZURE_OPENAI_ENDPOINT=https://your-resource-name.openai.azure.com/
AZURE_OPENAI_DEPLOYMENT_NAME=your-deployment-name
AZURE_OPENAI_API_VERSION=2024-02-15-preview
```

### Google Gemini
```env
GEMINI_API_KEY=AIza-your-gemini-api-key-here
GEMINI_MODEL=gemini-1.5-pro
GEMINI_TEMPERATURE=0.1
```

### GLM (智谱AI)
```env
GLM_API_KEY=your-glm-api-key-here
GLM_MODEL=glm-4
GLM_ENDPOINT=https://open.bigmodel.cn/api/paas/v4/chat/completions
```

### 本地模型
```env
LOCAL_ENDPOINT=http://localhost:8080
LOCAL_MODEL=custom
```

## ⚙️ 通用配置

```env
# 默认AI提供商
DEFAULT_AI_PROVIDER=openai

# 应用配置
NODE_ENV=development
LOG_LEVEL=info
API_TIMEOUT=30000

# TIA Portal配置
TIA_VERSION=v17
DEFAULT_PLC_TYPE=S7-1500
AUTO_VALIDATE_SCL=true
```

## 🏠 获取API密钥

### OpenAI
- 访问：https://platform.openai.com/api-keys
- 创建新的API密钥
- 复制密钥到 `OPENAI_API_KEY`

### Azure OpenAI
- 登录Azure Portal
- 创建Azure OpenAI Service资源
- 在"Keys and Endpoint"页面获取密钥和端点

### Google Gemini
- 访问：https://makersuite.google.com/app/apikey
- 创建新的API密钥
- 复制密钥到 `GEMINI_API_KEY`

### GLM (智谱AI)
- 访问：https://open.bigmodel.cn/usercenter/apikeys
- 创建新的API密钥
- 复制密钥到 `GLM_API_KEY`

## 🚀 使用方法

### 1. 自动配置应用启动
应用启动时会自动加载 `.env.local` 中的配置：

```javascript
// AI服务会自动使用环境变量
await aiService.initialize({
  provider: 'openai' // 可选，不指定则使用DEFAULT_AI_PROVIDER
});
```

### 2. 运行时切换提供商
```javascript
// 切换到配置好的提供商
await aiService.initialize({
  provider: 'gemini' // 会自动加载GEMINI_*环境变量
});
```

### 3. 覆盖环境变量
```javascript
// 用户设置会覆盖环境变量
await aiService.initialize({
  provider: 'openai',
  model: 'gpt-3.5-turbo',  // 覆盖OPENAI_MODEL
  temperature: 0.5         // 覆盖OPENAI_TEMPERATURE
});
```

## 🔍 验证配置

### 检查配置状态
```javascript
const envConfigLoader = require('./src/services/config/env-loader');

console.log('环境文件存在:', envConfigLoader.hasEnvFile());
console.log('默认提供商:', envConfigLoader.getDefaultProvider());
console.log('可用提供商:', envConfigLoader.getAvailableProviders());
```

### 测试特定提供商
```javascript
try {
  const config = envConfigLoader.getProviderConfig('openai');
  console.log('OpenAI配置有效:', !!config.apiKey);
} catch (error) {
  console.log('OpenAI配置无效:', error.message);
}
```

## 🛡️ 安全注意事项

1. **不要提交 `.env.local` 到版本控制**
   - 文件已在 `.gitignore` 中排除

2. **定期轮换API密钥**
   - 定期更新API密钥以提高安全性

3. **使用环境变量管理**
   - 生产环境可以使用系统环境变量

4. **限制API密钥权限**
   - 只授予必要的权限
   - 设置使用限额

## 🔧 故障排除

### 配置未生效
1. 检查 `.env.local` 文件是否在项目根目录
2. 验证环境变量名称是否正确
3. 确保没有拼写错误

### API调用失败
1. 验证API密钥是否有效
2. 检查网络连接
3. 确认API配额是否充足

### 提供商不可用
1. 运行配置验证脚本检查设置
2. 查看应用日志获取详细错误信息
3. 确认必需字段都已配置

## 📝 示例配置

完整的 `.env.local` 示例：

```env
# 主要AI服务
DEFAULT_AI_PROVIDER=openai

# OpenAI配置
OPENAI_API_KEY=sk-your-openai-key
OPENAI_MODEL=gpt-4o
OPENAI_TEMPERATURE=0.1

# 备用服务
GEMINI_API_KEY=AIza-your-gemini-key
GEMINI_MODEL=gemini-1.5-pro

# 应用设置
NODE_ENV=development
LOG_LEVEL=info
```

这样配置后，应用会：
1. 默认使用OpenAI
2. 可以随时切换到Gemini
3. 无需在代码中硬编码API密钥
4. 支持开发和生产环境的不同配置