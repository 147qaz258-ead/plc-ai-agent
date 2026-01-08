# API 文档更新总结

## 🔄 更新时间
2025-11-20

## 📋 更新内容

### 1. AI 提供商支持扩展
原有的 3 个 AI 提供商扩展到 5 个：

#### 新增提供商
- **Google Gemini**：`gemini-1.5-pro`, `gemini-1.5-flash`, `gemini-1.0-pro`
- **GLM (智谱AI)**：`glm-4`, `glm-3-turbo`, `glm-4v`, `codegeex-4`

#### 原有提供商
- **OpenAI**：新增 `gpt-4o`, `gpt-4o-mini` 模型
- **Azure OpenAI**：新增 `gpt-4o`, `gpt-4o-mini` 模型
- **本地模型**：新增 `llama-3-8b`, `llama-3-70b` 模型

### 2. 新增 API 端点

#### `/ai-providers` (GET)
- **功能**：获取所有可用的 AI 提供商列表
- **响应**：提供商信息、支持模型、配置要求

#### `/ai-provider-info` (GET)
- **功能**：获取当前激活的 AI 提供商详细信息
- **响应**：提供商状态、当前模型、初始化状态、测试结果

#### `/switch-ai-provider` (POST)
- **功能**：动态切换 AI 提供商
- **参数**：目标提供商、配置选项、是否测试连接
- **响应**：切换结果、测试状态

#### `/test-ai-provider` (POST)
- **功能**：测试 AI 提供商连接性
- **参数**：提供商名称、临时配置
- **响应**：测试结果、响应时间、错误信息

### 3. 配置参数扩展

#### AISettings Schema 新增字段
```yaml
deploymentName:  # Azure OpenAI 部署名称
apiVersion:       # Azure OpenAI API版本
organization:     # OpenAI 组织ID
topK:            # Gemini 顶部K采样
```

#### 更新的枚举值
- `aiProvider`: `["openai", "azure-openai", "gemini", "glm", "local"]`

### 4. 新增 Schema 定义

#### AIProvider Schema
```yaml
name:              # 提供商标识
displayName:       # 显示名称
description:       # 提供商描述
supportedModels:   # 支持的模型列表
requiredSettings:  # 必需配置项
optionalSettings:  # 可选配置项
isAvailable:       # 是否可用
```

#### 响应 Schema
- `GetAIProvidersResponse`: AI 提供商列表响应
- `AIProviderInfo`: 当前提供商信息响应
- `SwitchAIProviderRequest/Response`: 提供商切换请求/响应
- `TestAIProviderRequest/Response`: 提供商测试请求/响应

### 5. 功能特性

#### 运行时提供商管理
- ✅ 动态切换 AI 提供商
- ✅ 提供商连接测试
- ✅ 多提供商并行支持
- ✅ 配置验证和默认值

#### 模型支持
- ✅ 15+ AI 模型支持
- ✅ 每个提供商的专有模型
- ✅ 模型参数配置
- ✅ 错误处理和回退机制

#### 安全性
- ✅ API 密钥加密存储要求
- ✅ 配置验证
- ✅ 错误信息不泄露敏感数据
- ✅ IPC 安全令牌

## 🔗 相关文件

- **主要代码文件**：
  - `src/services/ai-service.js`
  - `src/services/ai-providers/` 目录下的所有提供商文件

- **配置文件**：
  - `src/shared/constants.js` (AI_PROVIDERS, AI_MODELS)

- **依赖包**：
  - `openai` - OpenAI 官方 SDK
  - `@google/generative-ai` - Google Gemini SDK

## 📈 技术改进

### 代码质量
- **模块化设计**：单一职责原则，每个提供商独立模块
- **可扩展性**：工厂模式，易于添加新的 AI 提供商
- **错误处理**：完善的错误分类和处理机制
- **资源管理**：正确的资源清理和生命周期管理

### API 设计
- **RESTful 设计**：符合 REST 规范的端点设计
- **版本兼容性**：向后兼容的接口设计
- **文档完整性**：详细的 OpenAPI 3.0.3 规范
- **错误处理**：统一的错误响应格式

### 用户体验
- **实时切换**：无需重启应用即可切换 AI 提供商
- **连接测试**：提供商可用性实时检测
- **配置指导**：明确的配置要求和默认值
- **错误提示**：用户友好的错误信息

## 🚀 使用示例

### 获取所有 AI 提供商
```bash
GET /ai-providers
```

### 切换到 Gemini
```bash
POST /switch-ai-provider
{
  "provider": "gemini",
  "settings": {
    "apiKey": "your-gemini-api-key",
    "model": "gemini-1.5-pro",
    "temperature": 0.1
  }
}
```

### 测试提供商连接
```bash
POST /test-ai-provider
{
  "provider": "openai",
  "settings": {
    "apiKey": "your-openai-api-key"
  }
}
```

---

本次更新使 PLC AI Agent 支持了业界主流的 AI 服务，提供了灵活的提供商管理和切换能力，大大提升了应用的兼容性和用户选择自由度。