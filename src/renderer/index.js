// PLC AI Agent 渲染进程 JavaScript
const { GENERATION_STATUS, IPC_CHANNELS } = require('../shared/constants');

/**
 * PLC 渲染器主类
 * 管理用户界面和与主进程的通信
 */
class PLCRenderer {
  constructor() {
    this.currentSession = null;      // 当前会话ID
    this.currentGeneration = null;   // 当前生成记录ID
    this.monacoEditor = null;       // Monaco 编辑器实例
    this.isGenerating = false;       // 代码生成状态标志
    this.initialize();
  }

  /**
   * 初始化渲染器
   */
  async initialize() {
    try {
      // 等待 DOM 准备就绪
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => this.onDomReady());
      } else {
        this.onDomReady();
      }

      console.log('PLC Renderer initialized');
    } catch (error) {
      console.error('Failed to initialize renderer:', error);
      this.showError('Failed to initialize application');
    }
  }

  /**
   * Initialize components
   */
  async initializeComponents() {
    try {
      // Initialize AI Provider Panel
      const aiProviderContainer = document.getElementById('ai-provider-panel-container');
      if (aiProviderContainer && window.AIProviderPanel) {
        this.aiProviderPanel = new window.AIProviderPanel(aiProviderContainer, {
          autoTestOnSelection: true,
          showProviderInfo: true
        });

        // Setup callbacks
        this.aiProviderPanel.on('modelChange', (modelInfo) => {
          this.onAIModelChange(modelInfo);
        });

        this.aiProviderPanel.on('connectionTest', (result) => {
          this.onAIConnectionTest(result);
        });

        this.aiProviderPanel.on('providersLoaded', (data) => {
          console.log('AI providers loaded:', data);
        });

        await this.aiProviderPanel.initialize();
        console.log('AI Provider Panel initialized');
      }

      // Initialize Input Panel if available
      const inputPanelContainer = document.querySelector('.input-content');
      if (inputPanelContainer && window.InputPanel) {
        // This would replace the existing input panel if needed
        console.log('Input Panel component available');
      }

    } catch (error) {
      console.error('Failed to initialize components:', error);
      this.showError('Failed to initialize AI Provider Panel: ' + error.message);
    }
  }

  /**
   * Called when DOM is ready
   */
  async onDomReady() {
    // Initialize components
    await this.initializeComponents();

    // Load Monaco Editor
    await this.loadMonacoEditor();

    // Setup event listeners
    this.setupEventListeners();

    // Initialize UI
    this.setupTabs();
    this.updateAppStatus();

    // Load session list
    await this.loadSessions();
  }

  /**
   * 加载 Monaco 编辑器
   */
  async loadMonacoEditor() {
    try {
      // 使用 webpack 导入 Monaco 编辑器
      const monaco = await import('monaco-editor');
      window.monaco = monaco;

      // 导入后设置 Monaco 编辑器
      this.setupMonacoEditor();
    } catch (error) {
      console.error('Failed to load Monaco Editor:', error);
      // 如果 Monaco 加载失败，回退到文本框
      this.setupFallbackEditor();
    }
  }

  /**
   * 设置 Monaco 编辑器
   */
  setupMonacoEditor() {
    const editorContainer = document.getElementById('code-editor');
    if (!editorContainer) return;

    this.monacoEditor = monaco.editor.create(editorContainer, {
      value: '// SCL code will appear here after generation\n// You can also paste existing SCL code here for editing', // 初始内容
      language: 'plaintext', // 稍后将添加 SCL 语言支持
      theme: 'vs-dark',           // 暗色主题
      fontSize: 14,               // 字体大小
      wordWrap: 'on',             // 自动换行
      minimap: { enabled: false }, // 禁用小地图
      lineNumbers: 'on',           // 显示行号
      automaticLayout: true,        // 自动布局
      scrollBeyondLastLine: false,  // 不滚动到最后一行之外
      tabSize: 4,                // 制表符大小
      insertSpaces: true           // 插入空格而非制表符
    });

    // 编辑器内容变更处理器
    this.monacoEditor.onDidChangeModelContent(() => {
      this.onEditorContentChange();
    });

    console.log('Monaco Editor setup complete');
  }

  /**
   * Setup fallback textarea editor
   */
  setupFallbackEditor() {
    const editorContainer = document.getElementById('code-editor');
    if (!editorContainer) return;

    editorContainer.innerHTML = `
      <textarea
        id="fallback-editor"
        style="width: 100%; height: 100%; border: none; outline: none; font-family: 'Consolas', monospace; font-size: 14px; resize: none; padding: 20px; line-height: 1.5;"
        placeholder="// SCL code will appear here after generation&#10;// You can also paste existing SCL code here for editing"
      ></textarea>
    `;

    const fallbackEditor = document.getElementById('fallback-editor');
    fallbackEditor.addEventListener('input', () => {
      this.onEditorContentChange();
    });

    console.log('Fallback editor setup complete');
  }

  /**
   * Setup event listeners
   */
  setupEventListeners() {
    // Button events
    document.getElementById('generate-btn').addEventListener('click', () => this.onGenerateCode());
    document.getElementById('validate-btn').addEventListener('click', () => this.onValidateCode());
    document.getElementById('import-tia-btn').addEventListener('click', () => this.onImportToTia());
    document.getElementById('new-session-btn').addEventListener('click', () => this.onNewSession());

    // Input change events
    document.getElementById('user-input').addEventListener('input', () => this.onUserInputChange());
    document.getElementById('output-format').addEventListener('change', () => this.onOutputFormatChange());

    // Tab events
    document.querySelectorAll('.tab').forEach(tab => {
      tab.addEventListener('click', (e) => this.onTabClick(e.target.dataset.tab));
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => this.handleKeyboardShortcut(e));

    console.log('Event listeners setup complete');
  }

  /**
   * Setup tabs
   */
  setupTabs() {
    const tabs = document.querySelectorAll('.tab');
    tabs.forEach(tab => {
      if (tab.dataset.tab === 'scl') {
        tab.classList.add('active');
      }
    });
  }

  /**
   * Load sessions
   */
  async loadSessions() {
    try {
      const response = await window.electronAPI.listSessions();
      this.displaySessions(response.sessions);
    } catch (error) {
      console.error('Failed to load sessions:', error);
    }
  }

  /**
   * Display sessions in sidebar
   */
  displaySessions(sessions) {
    const container = document.getElementById('session-list-container');
    if (!container) return;

    container.innerHTML = '';

    if (sessions.length === 0) {
      container.innerHTML = '<div style="color: #95a5a6; font-size: 12px;">No sessions yet</div>';
      return;
    }

    sessions.forEach(session => {
      const sessionElement = document.createElement('div');
      sessionElement.className = 'session-item';
      sessionElement.innerHTML = `
        <div class="session-name">${this.escapeHtml(session.name)}</div>
        <div class="session-meta">Updated ${new Date(session.updatedAt).toLocaleDateString()}</div>
      `;

      sessionElement.addEventListener('click', () => this.loadSession(session.id));
      container.appendChild(sessionElement);
    });
  }

  /**
   * 处理生成代码按钮点击
   */
  async onGenerateCode() {
    if (this.isGenerating) {
      console.warn('Generation already in progress');
      return;
    }

    const userInput = document.getElementById('user-input').value.trim();
    if (!userInput) {
      this.showError('Please enter a description of the PLC logic you want to generate');
      return;
    }

    if (!this.currentSession) {
      // 如果不存在会话，创建默认会话
      await this.createNewSession();
    }

    this.isGenerating = true;
    this.showLoading('Generating code...');

    try {
      const outputFormat = document.getElementById('output-format').value;  // 输出格式
      const autoImport = document.getElementById('auto-import').checked;    // 自动导入选项

      const request = {
        sessionId: this.currentSession,
        userInput: userInput,
        settings: {
          outputFormat: outputFormat,
          autoImport: autoImport,
          // 如果可用，包含 AI 模型选择
          aiProvider: this.currentAIModel ? this.currentAIModel.provider : undefined,
          aiModel: this.currentAIModel ? this.currentAIModel.model : undefined
        }
      };

      const response = await window.electronAPI.generateCode(request);
      this.currentGeneration = response.generationId;

      // 监听实时生成进度
      this.setupProgressListener();

      // 完成时用生成代码更新编辑器
      if (response.sclCode) {
        this.updateEditorWithCode(response.sclCode);
        this.hideLoading();
        this.isGenerating = false;
        this.updateStatus('Code generation completed');
      } else {
        // 等待进度更新
        this.updateStatus('Waiting for generation to complete...');
      }

    } catch (error) {
      console.error('Code generation failed:', error);
      this.showError('Failed to generate code: ' + error.message);
      this.hideLoading();
      this.isGenerating = false;
    }
  }

  /**
   * Handle validate code button click
   */
  async onValidateCode() {
    const code = this.getEditorContent();
    if (!code.trim()) {
      this.showError('No code to validate');
      return;
    }

    // TODO: Implement SCL validation
    this.showStatus('Code validation not yet implemented');
  }

  /**
   * Handle import to TIA button click
   */
  async onImportToTia() {
    if (!this.currentGeneration) {
      this.showError('No generated code to import');
      return;
    }

    this.showLoading('Importing to TIA Portal...');

    try {
      const response = await window.electronAPI.importToTia({
        generationId: this.currentGeneration
      });

      if (response.success) {
        this.showStatus('Successfully imported to TIA Portal');
      } else {
        this.showError('Failed to import: ' + response.error);
      }
    } catch (error) {
      console.error('TIA import failed:', error);
      this.showError('Failed to import to TIA Portal: ' + error.message);
    } finally {
      this.hideLoading();
    }
  }

  /**
   * Handle new session button click
   */
  async onNewSession() {
    try {
      const response = await window.electronAPI.createSession({
        name: 'New Session',
        description: '',
        settings: {}
      });

      this.currentSession = response.session.id;
      this.updateSessionName(response.session.name);
      this.clearEditor();
      await this.loadSessions();
    } catch (error) {
      console.error('Failed to create session:', error);
      this.showError('Failed to create session');
    }
  }

  /**
   * Create new session
   */
  async createNewSession() {
    const response = await window.electronAPI.createSession({
      name: 'Default Session',
      description: '',
      settings: {}
    });

    this.currentSession = response.session.id;
    this.updateSessionName(response.session.name);
    await this.loadSessions();
  }

  /**
   * Load a specific session
   */
  async loadSession(sessionId) {
    try {
      const response = await window.electronAPI.loadSession(sessionId);
      this.currentSession = sessionId;
      this.updateSessionName(response.session.name);

      // Update active session in UI
      document.querySelectorAll('.session-item').forEach(item => {
        item.classList.remove('active');
      });

      event.target.closest('.session-item').classList.add('active');
    } catch (error) {
      console.error('Failed to load session:', error);
      this.showError('Failed to load session');
    }
  }

  /**
   * Handle tab click
   */
  onTabClick(tabName) {
    document.querySelectorAll('.tab').forEach(tab => {
      tab.classList.remove('active');
    });

    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

    // TODO: Implement tab content switching
    console.log('Tab clicked:', tabName);
  }

  /**
   * Handle keyboard shortcuts
   */
  handleKeyboardShortcut(event) {
    // Ctrl/Cmd + Enter to generate code
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      this.onGenerateCode();
    }

    // Ctrl/Cmd + S to save/session
    if ((event.ctrlKey || event.metaKey) && event.key === 's') {
      event.preventDefault();
      // TODO: Implement save functionality
    }
  }

  /**
   * Update application status
   */
  async updateAppStatus() {
    try {
      const status = await window.electronAPI.getAppStatus();

      // Update status indicators
      this.updateStatusIndicator('ai-status', status.aiConnected, 'AI Service');
      this.updateStatusIndicator('tia-status', status.tiaInstalled, 'TIA Portal');

    } catch (error) {
      console.error('Failed to update app status:', error);
    }
  }

  /**
   * Update status indicator
   */
  updateStatusIndicator(elementId, isConnected, defaultText) {
    const indicator = document.getElementById(elementId);
    const text = document.getElementById(elementId.replace('-status', '-status-text'));

    if (indicator && text) {
      indicator.className = `status-indicator ${isConnected ? 'connected' : ''}`;
      text.textContent = isConnected ? 'Connected' : defaultText;
    }
  }

  /**
   * Update session name in header
   */
  updateSessionName(name) {
    const header = document.getElementById('current-session-name');
    if (header) {
      header.textContent = name || 'No Session Selected';
    }
  }

  /**
   * Get editor content
   */
  getEditorContent() {
    if (this.monacoEditor) {
      return this.monacoEditor.getValue();
    }

    const fallbackEditor = document.getElementById('fallback-editor');
    return fallbackEditor ? fallbackEditor.value : '';
  }

  /**
   * Update editor with demo code
   */
  updateEditorWithDemoCode() {
    const demoCode = `FUNCTION_BLOCK "Motor_Control"
{ S7_Optimized_Access := 'TRUE' }
VERSION : 0.1
   VAR_INPUT
      Start : Bool;
      Stop : Bool;
      Emergency_Stop : Bool;
   END_VAR

   VAR_OUTPUT
      Motor_Run : Bool;
      Fault : Bool;
   END_VAR

   VAR
      Timer_Instance : TON;
   END_VAR

BEGIN
   // Emergency stop has highest priority
   IF Emergency_Stop THEN
      Motor_Run := FALSE;
      Fault := TRUE;
   ELSIF Stop THEN
      Motor_Run := FALSE;
      Fault := FALSE;
      Timer_Instance(IN := FALSE, PT := T#5S);
   ELSIF Start AND NOT Fault THEN
      Motor_Run := TRUE;
      Timer_Instance(IN := TRUE, PT := T#5S);
   END_IF;

   // Auto-reset fault condition after 5 seconds
   IF Timer_Instance.Q THEN
      Fault := FALSE;
   END_IF;
END_FUNCTION_BLOCK`;

    if (this.monacoEditor) {
      this.monacoEditor.setValue(demoCode);
    } else {
      const fallbackEditor = document.getElementById('fallback-editor');
      if (fallbackEditor) {
        fallbackEditor.value = demoCode;
      }
    }
  }

  /**
   * Clear editor content
   */
  clearEditor() {
    if (this.monacoEditor) {
      this.monacoEditor.setValue('// Enter your PLC logic description above and click Generate Code');
    } else {
      const fallbackEditor = document.getElementById('fallback-editor');
      if (fallbackEditor) {
        fallbackEditor.value = '// Enter your PLC logic description above and click Generate Code';
      }
    }
  }

  /**
   * Simulate generation progress
   */
  simulateGenerationProgress() {
    const progressSteps = [
      { progress: 25, message: 'Processing with AI model...' },
      { progress: 50, message: 'Validating SCL syntax...' },
      { progress: 75, message: 'Converting to desired format...' },
      { progress: 100, message: 'Generation complete!' }
    ];

    let currentStep = 0;
    const interval = setInterval(() => {
      if (currentStep < progressSteps.length) {
        const step = progressSteps[currentStep];
        this.showStatus(step.message);
        currentStep++;
      } else {
        clearInterval(interval);
      }
    }, 500);
  }

  /**
   * Show loading overlay
   */
  showLoading(message = 'Loading...') {
    const overlay = document.getElementById('loading-overlay');
    const text = document.getElementById('loading-text');

    if (overlay && text) {
      text.textContent = message;
      overlay.classList.remove('hidden');
    }
  }

  /**
   * Hide loading overlay
   */
  hideLoading() {
    const overlay = document.getElementById('loading-overlay');
    if (overlay) {
      overlay.classList.add('hidden');
    }
  }

  /**
   * Show status message
   */
  showStatus(message) {
    const statusElement = document.getElementById('status-message');
    if (statusElement) {
      statusElement.textContent = message;
    }
  }

  /**
   * Show error message
   */
  showError(message) {
    this.showStatus(message);
    // TODO: Implement proper error dialog
    console.error(message);
  }

  /**
   * Escape HTML to prevent XSS
   */
  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  /**
   * Handle editor content change
   */
  onEditorContentChange() {
    // TODO: Implement change tracking, validation, etc.
  }

  /**
   * Handle AI model change
   */
  onAIModelChange(modelInfo) {
    console.log('AI model changed:', modelInfo);

    // Store the current AI model selection
    this.currentAIModel = modelInfo;

    // Update UI to reflect the new model
    this.showStatus(`AI Model: ${modelInfo.providerName} - ${modelInfo.model}`);

    // Switch to the new provider if needed
    this.switchAIProvider(modelInfo);
  }

  /**
   * Handle AI connection test result
   */
  onAIConnectionTest(result) {
    if (result.success) {
      this.showStatus(`AI connection successful: ${result.provider}`);
    } else {
      this.showError(`AI connection failed: ${result.error}`);
    }
  }

  /**
   * Switch to a new AI provider
   */
  async switchAIProvider(modelInfo) {
    try {
      const response = await window.electronAPI.switchAIProvider({
        provider: modelInfo.provider,
        model: modelInfo.model,
        testConnection: true
      });

      if (response.success) {
        console.log('AI provider switched successfully:', response);
        this.showStatus(`Switched to ${modelInfo.providerName}: ${modelInfo.model}`);
      } else {
        this.showError(`Failed to switch AI provider: ${response.error}`);
      }
    } catch (error) {
      console.error('Failed to switch AI provider:', error);
      this.showError('Failed to switch AI provider: ' + error.message);
    }
  }

  /**
   * Handle user input change
   */
  onUserInputChange() {
    // TODO: Implement input validation
  }

  /**
   * Handle output format change
   */
  onOutputFormatChange() {
    // TODO: Update UI based on selected format
  }

  /**
   * Setup progress listener for real-time updates
   */
  setupProgressListener() {
    if (!window.electronAPI || !window.electronAPI.onGenerationProgress) {
      console.warn('Generation progress listener not available');
      return;
    }

    // Listen for generation progress updates
    window.electronAPI.onGenerationProgress((progress) => {
      if (progress.generationId === this.currentGeneration) {
        this.updateStatus(progress.message);
        this.updateProgress(progress.progress);

        if (progress.status === 'completed' && progress.sclCode) {
          this.updateEditorWithCode(progress.sclCode);
          this.hideLoading();
          this.isGenerating = false;
        } else if (progress.status === 'failed') {
          this.showError('Generation failed: ' + (progress.error || 'Unknown error'));
          this.hideLoading();
          this.isGenerating = false;
        }
      }
    });
  }

  /**
   * Update editor with generated code
   */
  updateEditorWithCode(code) {
    if (this.monacoEditor) {
      this.monacoEditor.setValue(code);
    } else {
      const fallbackEditor = document.getElementById('fallback-editor');
      if (fallbackEditor) {
        fallbackEditor.value = code;
      }
    }
  }

  /**
   * Update progress indicator
   */
  updateProgress(progress) {
    const progressElement = document.getElementById('generation-progress');
    if (progressElement) {
      progressElement.style.width = `${progress}%`;
      progressElement.setAttribute('aria-valuenow', progress);
    }
  }
}

// Initialize the renderer when the page loads
window.addEventListener('DOMContentLoaded', () => {
  new PLCRenderer();
});