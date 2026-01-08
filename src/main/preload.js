const { contextBridge, ipcRenderer } = require('electron');

// 向渲染进程暴露安全的 IPC 通信接口
contextBridge.exposeInMainWorld('electronAPI', {
  // 代码生成
  generateCode: (data) => ipcRenderer.invoke('generate-code', data),

  // TIA Portal 集成
  importToTia: (data) => ipcRenderer.invoke('import-to-tia', data),

  // 会话管理
  createSession: (data) => ipcRenderer.invoke('create-session', data),    // 创建会话
  loadSession: (sessionId) => ipcRenderer.invoke('load-session', { sessionId }),  // 加载会话
  listSessions: () => ipcRenderer.invoke('list-sessions'),                    // 列出所有会话

  // 应用程序状态
  getAppStatus: () => ipcRenderer.invoke('app-status'),                    // 获取应用状态

  // AI 提供商管理
  getAIProviders: () => ipcRenderer.invoke('ai-providers'),                // 获取所有 AI 提供商
  getAIProviderInfo: () => ipcRenderer.invoke('ai-provider-info'),             // 获取当前 AI 提供商信息
  switchAIProvider: (data) => ipcRenderer.invoke('switch-ai-provider', data), // 切换 AI 提供商
  testAIProvider: (data) => ipcRenderer.invoke('test-ai-provider', data),   // 测试 AI 提供商连接

  // 主进程消息的事件监听器
  onGenerationProgress: (callback) => {
    ipcRenderer.on('generation-progress', (event, data) => callback(data));   // 代码生成进度
  },

  onAppStatus: (callback) => {
    ipcRenderer.on('app-status', (event, data) => callback(data));             // 应用程序状态更新
  },

  onError: (callback) => {
    ipcRenderer.on('error', (event, data) => callback(data));                     // 错误消息
  },

  // 移除所有监听器
  removeAllListeners: (channel) => {
    ipcRenderer.removeAllListeners(channel);
  }
});