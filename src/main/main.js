// 导入 Electron 模块
const { app, BrowserWindow, ipcMain, dialog, Menu } = require('electron');
const path = require('path');
const { IPC_CHANNELS } = require('../shared/constants');
const logger = require('../shared/logger');
const database = require('../services/database');
const sessionService = require('../services/session-service');
const aiService = require('../services/ai-service');
const fileManager = require('../services/file-manager');
const envConfigLoader = require('../services/config/env-loader');

// 保持窗口对象的全局引用，防止被垃圾回收
let mainWindow = null;
// 应用程序退出标志
let isQuitting = false;

// 主应用程序类
class MainApplication {
  constructor() {
    this.isReady = false;
  }

  /**
   * 初始化应用程序
   */
  async initialize() {
    try {
      // 初始化日志系统
      await logger.initialize();
      logger.info('PLC AI Agent starting up...');

      // 初始化数据库
      await database.initialize();

      // 设置应用程序事件处理器
      this.setupAppHandlers();

      // 设置 IPC 通信处理器
      this.setupIpcHandlers();

      this.isReady = true;
      logger.info('Main application initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize application:', error);
      app.quit();
    }
  }

  /**
   * 设置应用程序事件处理器
   */
  setupAppHandlers() {
    // 当 Electron 完成初始化时调用此方法
    app.whenReady().then(() => {
      this.createMainWindow();
      this.setupMenu();
      logger.info('Application ready');
    });

    // 当所有窗口关闭时退出应用程序
    app.on('window-all-closed', () => {
      // 在 macOS 上，即使没有窗口应用程序也会继续运行
      if (process.platform !== 'darwin') {
        app.quit();
      }
    });

    // 当在 macOS 上点击 Dock 图标时重新创建窗口
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        this.createMainWindow();
      }
    });

    // 应用程序退出前的清理工作
    app.on('before-quit', async () => {
      isQuitting = true;
      logger.info('Application shutting down...');

      // 清理资源
      await this.cleanup();
    });

    // 安全设置
    app.on('web-contents-created', (event, contents) => {
      contents.on('new-window', (event, navigationUrl) => {
        event.preventDefault();
        logger.warn('Prevented new window creation:', navigationUrl);
      });
    });
  }

  /**
   * 创建主应用程序窗口
   */
  createMainWindow() {
    // 创建浏览器窗口
    mainWindow = new BrowserWindow({
      width: 1400,
      height: 900,
      minWidth: 1000,
      minHeight: 700,
      webPreferences: {
        nodeIntegration: false,          // 禁用 Node.js 集成以提高安全性
        contextIsolation: true,          // 启用上下文隔离
        enableRemoteModule: false,       // 禁用远程模块
        preload: path.join(__dirname, 'preload.js')  // 预加载脚本
      },
      icon: path.join(__dirname, '../../assets/icon.png'), // 稍后添加图标
      show: false,                      // 防止视觉闪烁，稍后显示
      titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default'
    });

    // 加载 index.html 文件
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));

    // 准备就绪时显示窗口，防止视觉闪烁
    mainWindow.once('ready-to-show', () => {
      mainWindow.show();
      logger.info('Main window shown');
    });

    // 处理窗口关闭事件
    mainWindow.on('closed', () => {
      mainWindow = null;
      logger.info('Main window closed');
    });

    // 处理窗口关闭（隐藏而非销毁）
    mainWindow.on('close', async (event) => {
      if (!isQuitting) {
        event.preventDefault();
        logger.info('Window close attempted, hiding instead');
        mainWindow.hide();
      }
    });

    // 在开发模式下打开开发者工具
    if (process.env.NODE_ENV === 'development') {
      mainWindow.webContents.openDevTools();
      logger.info('DevTools opened');
    }

    return mainWindow;
  }

  /**
   * 设置应用程序菜单
   */
  setupMenu() {
    const template = [
      {
        label: 'File',    // 文件菜单
        submenu: [
          {
            label: 'New Session',                    // 新建会话
            accelerator: 'CmdOrCtrl+N',
            click: () => {
              this.sendToRenderer(IPC_CHANNELS.CREATE_SESSION, {});
            }
          },
          {
            label: 'Open Session',                    // 打开会话
            accelerator: 'CmdOrCtrl+O',
            click: () => {
              // TODO: 实现会话打开对话框
            }
          },
          { type: 'separator' },
          {
            label: 'Import Code',                     // 导入代码
            accelerator: 'CmdOrCtrl+I',
            click: () => {
              // TODO: 实现代码导入功能
            }
          },
          { type: 'separator' },
          {
            label: 'Exit',                           // 退出
            accelerator: process.platform === 'darwin' ? 'Cmd+Q' : 'Ctrl+Q',
            click: () => {
              app.quit();
            }
          }
        ]
      },
      {
        label: 'Edit',    // 编辑菜单
        submenu: [
          { label: 'Undo', accelerator: 'CmdOrCtrl+Z', role: 'undo' },           // 撤销
          { label: 'Redo', accelerator: 'Shift+CmdOrCtrl+Z', role: 'redo' },   // 重做
          { type: 'separator' },
          { label: 'Cut', accelerator: 'CmdOrCtrl+X', role: 'cut' },             // 剪切
          { label: 'Copy', accelerator: 'CmdOrCtrl+C', role: 'copy' },           // 复制
          { label: 'Paste', accelerator: 'CmdOrCtrl+V', role: 'paste' },         // 粘贴
          { label: 'Select All', accelerator: 'CmdOrCtrl+A', role: 'selectAll' }  // 全选
        ]
      },
      {
        label: 'View',    // 视图菜单
        submenu: [
          { label: 'Reload', accelerator: 'CmdOrCtrl+R', role: 'reload' },                             // 重新加载
          { label: 'Force Reload', accelerator: 'CmdOrCtrl+Shift+R', role: 'forceReload' },           // 强制重新加载
          { label: 'Toggle Developer Tools', accelerator: process.platform === 'darwin' ? 'Alt+Cmd+I' : 'Ctrl+Shift+I', role: 'toggleDevTools' }, // 切换开发者工具
          { type: 'separator' },
          { label: 'Actual Size', accelerator: 'CmdOrCtrl+0', role: 'resetZoom' },                     // 实际大小
          { label: 'Zoom In', accelerator: 'CmdOrCtrl+Plus', role: 'zoomIn' },                       // 放大
          { label: 'Zoom Out', accelerator: 'CmdOrCtrl+-', role: 'zoomOut' },                         // 缩小
          { type: 'separator' },
          { label: 'Toggle Full Screen', accelerator: process.platform === 'darwin' ? 'Ctrl+Cmd+F' : 'F11', role: 'togglefullscreen' }  // 切换全屏
        ]
      },
      {
        label: 'Window',  // 窗口菜单
        submenu: [
          { label: 'Minimize', accelerator: 'CmdOrCtrl+M', role: 'minimize' },  // 最小化
          { label: 'Close', accelerator: 'CmdOrCtrl+W', role: 'close' }         // 关闭
        ]
      },
      {
        label: 'Help',    // 帮助菜单
        submenu: [
          {
            label: 'About',  // 关于
            click: () => {
              dialog.showMessageBox(mainWindow, {
                type: 'info',
                title: 'About PLC AI Agent',
                message: 'PLC AI Agent',
                detail: 'Version 1.0.0\n\nNatural language to Siemens PLC code converter with TIA Portal integration.',
                buttons: ['OK']
              });
            }
          }
        ]
      }
    ];

    const menu = Menu.buildFromTemplate(template);
    Menu.setApplicationMenu(menu);
  }

  /**
   * 设置 IPC 通信处理器
   */
  setupIpcHandlers() {
    // 代码生成处理器
    this.setupCodeGenerationHandlers();

    // TIA Portal 集成处理器
    this.setupTiaHandlers();

    // AI 提供商管理处理器
    this.setupAIProviderHandlers();

    // 会话管理处理器
    this.setupSessionHandlers();

    // 应用程序状态处理器
    this.setupAppStatusHandlers();

    logger.info('IPC handlers configured');
  }

  /**
   * 设置代码生成处理器
   */
  setupCodeGenerationHandlers() {
    ipcMain.handle(IPC_CHANNELS.GENERATE_CODE, async (event, data) => {
      try {
        logger.info('Code generation requested', data);

        // 如果需要，初始化 AI 服务
        await aiService.initialize(data.settings);

        // 创建生成记录
        const generation = await sessionService.createGeneration(data.sessionId, {
          userInput: data.userInput,
          status: 'generating'
        });

        // 发送初始响应
        const response = {
          generationId: generation.id,
          status: 'generating',
          timestamp: Date.now()
        };

        // 发送进度更新
        this.sendToRenderer(IPC_CHANNELS.GENERATION_PROGRESS, {
          generationId: generation.id,
          stage: 'ai-processing',
          progress: 10,
          message: 'Starting AI generation...'
        });

        // 生成 SCL 代码
        this.sendToRenderer(IPC_CHANNELS.GENERATION_PROGRESS, {
          generationId: generation.id,
          stage: 'ai-processing',
          progress: 50,
          message: 'Processing with AI model...'
        });

        const aiResult = await aiService.generateSCL(data.userInput, data.settings);

        this.sendToRenderer(IPC_CHANNELS.GENERATION_PROGRESS, {
          generationId: generation.id,
          stage: 'validation',
          progress: 75,
          message: 'Validating generated code...'
        });

        // 保存生成的文件
        const sclFilePath = await fileManager.writeSclFile(
          data.sessionId,
          generation.id,
          aiResult.code
        );

        const inputFilePath = await fileManager.writeInputFile(
          data.sessionId,
          generation.id,
          data.userInput
        );

        // 更新生成记录和结果
        await sessionService.updateGeneration(generation.id, {
          sclCode: aiResult.code,
          status: 'completed',
          timestamp: new Date()
        });

        // 发送完成响应
        this.sendToRenderer(IPC_CHANNELS.GENERATION_PROGRESS, {
          generationId: generation.id,
          stage: 'completed',
          progress: 100,
          message: 'Code generation completed successfully'
        });

        logger.info('Code generation completed', {
          generationId: generation.id,
          sclPath: sclFilePath
        });

        return {
          ...response,
          generationId: generation.id,
          sclCode: aiResult.code,
          provider: aiResult.provider,
          model: aiResult.model,
          usage: aiResult.usage || { totalTokens: 0 }
        };
      } catch (error) {
        logger.error('Code generation failed:', error);

        // 用错误信息更新生成记录
        if (data.sessionId && data.generationId) {
          try {
            await sessionService.updateGeneration(data.generationId, {
              status: 'failed',
              error: error.message
            });
          } catch (updateError) {
            logger.error('Failed to update generation with error:', updateError);
          }
        }

        throw error;
      }
    });

    // 进度更新处理器
    ipcMain.handle('get-generation-progress', async (event, { generationId }) => {
      try {
        const generation = await sessionService.getGeneration(generationId);
        return {
          generationId: generation.id,
          status: generation.status,
          sclCode: generation.sclCode,
          timestamp: generation.timestamp
        };
      } catch (error) {
        logger.error('Failed to get generation progress:', error);
        throw error;
      }
    });
  }

  /**
   * 设置 TIA Portal 集成处理器
   */
  setupTiaHandlers() {
    ipcMain.handle(IPC_CHANNELS.IMPORT_TO_TIA, async (event, data) => {
      try {
        logger.info('TIA import requested', data);

        // TODO: 实现 TIA Portal 导入逻辑
        const response = {
          success: false,
          error: 'TIA integration not yet implemented'
        };

        return response;
      } catch (error) {
        logger.error('TIA import failed:', error);
        throw error;
      }
    });
  }

  /**
   * 设置 AI 提供商管理处理器
   */
  setupAIProviderHandlers() {
    const ProviderConfiguration = require('../services/ai-providers/config/provider-configuration');
    const providerConfig = new ProviderConfiguration();

    // 获取所有 AI 提供商
    ipcMain.handle(IPC_CHANNELS.AI_PROVIDERS, async () => {
      try {
        logger.info('Get AI providers requested');

        const providers = providerConfig.getAllConfigs();
        const availableProviders = envConfigLoader.getAvailableProviders();

        // 获取所有可用模型和统一结构
        const allModels = aiService.getAllAvailableModels();

        const response = {
          providers: providers.map(provider => ({
            name: provider.name,
            displayName: provider.displayName,
            description: provider.description,
            supportedModels: provider.supportedModels,
            requiredSettings: provider.requiredFields,
            optionalSettings: provider.optionalFields,
            isAvailable: availableProviders.includes(provider.name),
            hasEnvConfig: envConfigLoader.isProviderAvailable(provider.name)
          })),
          models: allModels, // 带有提供商元数据的统一模型列表
          defaultProvider: envConfigLoader.getDefaultProvider(),
          hasEnvFile: envConfigLoader.hasEnvFile(),
          envFilePath: envConfigLoader.hasEnvFile() ? envConfigLoader.getEnvFilePath() : null
        };

        logger.info('AI providers retrieved successfully', { count: response.providers.length });
        return response;
      } catch (error) {
        logger.error('Get AI providers failed:', error);
        throw error;
      }
    });

    // 获取当前 AI 提供商信息
    ipcMain.handle(IPC_CHANNELS.AI_PROVIDER_INFO, async () => {
      try {
        logger.info('Get AI provider info requested');

        if (!aiService.initialized) {
          return {
            provider: null,
            model: null,
            initialized: false,
            error: 'AI service not initialized'
          };
        }

        const providerInfo = aiService.getCurrentProviderInfo();
        const response = {
          provider: providerInfo.name,
          model: providerInfo.model,
          initialized: providerInfo.initialized,
          settings: providerInfo.settings,
          capabilities: providerConfig.getConfig(providerInfo.name)
        };

        logger.info('AI provider info retrieved successfully', { provider: response.provider });
        return response;
      } catch (error) {
        logger.error('Get AI provider info failed:', error);
        throw error;
      }
    });

    // 切换 AI 提供商
    ipcMain.handle(IPC_CHANNELS.SWITCH_AI_PROVIDER, async (event, data) => {
      try {
        logger.info('Switch AI provider requested', data);

        const { provider, settings, testConnection = false } = data;

        // 验证提供商配置
        const validation = providerConfig.validateSettings(provider, settings);
        if (!validation.valid) {
          throw new Error(`Invalid provider settings: ${validation.errors.join(', ')}`);
        }

        // 如果请求则测试连接
        let testResult = null;
        if (testConnection) {
          const testProvider = require('../services/ai-providers').ProviderFactory.create(provider);
          await testProvider.initialize(settings);
          testResult = await testProvider.test();
        }

        // 切换提供商
        await aiService.initialize({ provider, ...settings });

        const response = {
          success: true,
          provider,
          model: settings.model,
          testResult,
          timestamp: Date.now()
        };

        logger.info('AI provider switched successfully', { provider, model: settings.model });
        return response;
      } catch (error) {
        logger.error('Switch AI provider failed:', error);
        return {
          success: false,
          error: error.message,
          timestamp: Date.now()
        };
      }
    });

    // 测试 AI 提供商连接
    ipcMain.handle(IPC_CHANNELS.TEST_AI_PROVIDER, async (event, data) => {
      try {
        logger.info('Test AI provider requested', data);

        const { provider, settings } = data;

        // 验证设置
        const validation = providerConfig.validateSettings(provider, settings);
        if (!validation.valid) {
          throw new Error(`Invalid provider settings: ${validation.errors.join(', ')}`);
        }

        // 创建和测试提供商
        const testProvider = require('../services/ai-providers').ProviderFactory.create(provider);
        await testProvider.initialize(settings);
        const testResult = await testProvider.test();

        const response = {
          success: testResult.success,
          provider,
          model: settings.model,
          responseTime: testResult.responseTime || Date.now(),
          error: testResult.error,
          timestamp: Date.now()
        };

        logger.info('AI provider test completed', {
          provider,
          success: response.success,
          responseTime: response.responseTime
        });
        return response;
      } catch (error) {
        logger.error('Test AI provider failed:', error);
        return {
          success: false,
          provider: data.provider,
          error: error.message,
          timestamp: Date.now()
        };
      }
    });
  }

  /**
   * 设置会话管理处理器
   */
  setupSessionHandlers() {
    // 初始化会话服务
    sessionService.initialize();

    // 创建会话
    ipcMain.handle(IPC_CHANNELS.CREATE_SESSION, async (event, data) => {
      try {
        logger.info('Create session requested', data);

        const session = await sessionService.createSession(data);

        logger.info('Session created successfully', { sessionId: session.id });
        return { session };
      } catch (error) {
        logger.error('Create session failed:', error);
        throw error;
      }
    });

    // 加载会话
    ipcMain.handle(IPC_CHANNELS.LOAD_SESSION, async (event, data) => {
      try {
        logger.info('Load session requested', data);

        const sessionWithGenerations = await sessionService.getSessionWithGenerations(data.sessionId);

        logger.info('Session loaded successfully', { sessionId: data.sessionId });
        return sessionWithGenerations;
      } catch (error) {
        logger.error('Load session failed:', error);
        throw error;
      }
    });

    // 列出会话
    ipcMain.handle(IPC_CHANNELS.LIST_SESSIONS, async () => {
      try {
        logger.info('List sessions requested');

        const sessions = await sessionService.listSessions();

        logger.info('Sessions listed successfully', { count: sessions.length });
        return { sessions };
      } catch (error) {
        logger.error('List sessions failed:', error);
        throw error;
      }
    });

    // 更新会话
    ipcMain.handle('update-session', async (event, data) => {
      try {
        logger.info('Update session requested', data);

        const session = await sessionService.updateSession(data.sessionId, data.updates);

        logger.info('Session updated successfully', { sessionId: data.sessionId });
        return { session };
      } catch (error) {
        logger.error('Update session failed:', error);
        throw error;
      }
    });

    // 删除会话
    ipcMain.handle('delete-session', async (event, { sessionId }) => {
      try {
        logger.info('Delete session requested', { sessionId });

        await sessionService.deleteSession(sessionId);

        logger.info('Session deleted successfully', { sessionId });
        return { success: true };
      } catch (error) {
        logger.error('Delete session failed:', error);
        throw error;
      }
    });

    // 获取会话的生成记录
    ipcMain.handle('get-session-generations', async (event, { sessionId }) => {
      try {
        logger.info('Get session generations requested', { sessionId });

        const generations = await sessionService.listGenerations(sessionId);

        logger.info('Session generations retrieved successfully', { sessionId, count: generations.length });
        return { generations };
      } catch (error) {
        logger.error('Get session generations failed:', error);
        throw error;
      }
    });
  }

  /**
   * 设置应用程序状态处理器
   */
  setupAppStatusHandlers() {
    // 获取应用程序状态
    ipcMain.handle(IPC_CHANNELS.APP_STATUS, async () => {
      try {
        const status = {
          tiaInstalled: await this.checkTiaInstallation(),     // TIA Portal 是否已安装
          tiaVersion: await this.getTiaVersion(),               // TIA Portal 版本
          aiConnected: false,                                   // AI 服务是否已连接（待实现）
          currentSession: null                                    // 当前会话（待实现）
        };

        return status;
      } catch (error) {
        logger.error('Get app status failed:', error);
        throw error;
      }
    });
  }

  /**
   * 向渲染进程发送消息
   */
  sendToRenderer(channel, data) {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send(channel, data);
    }
  }

  /**
   * 检查 TIA Portal 是否已安装
   */
  async checkTiaInstallation() {
    // TODO: 实现 TIA Portal 安装检查
    return false;
  }

  /**
   * 获取 TIA Portal 版本
   */
  async getTiaVersion() {
    // TODO: 实现 TIA 版本检测
    return null;
  }

  /**
   * 应用程序退出前清理资源
   */
  async cleanup() {
    try {
      // 关闭数据库
      await database.close();

      // 清理临时文件
      // TODO: 实现文件管理器清理

      logger.info('Cleanup completed');
    } catch (error) {
      logger.error('Cleanup failed:', error);
    }
  }
}

// 初始化并启动应用程序
const appInstance = new MainApplication();
appInstance.initialize().catch(error => {
  console.error('Failed to start application:', error);
  process.exit(1);
});