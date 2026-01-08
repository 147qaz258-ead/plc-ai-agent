/**
 * AI Provider Panel Component for PLC AI Agent
 * Provides backend-driven AI provider and model selection
 */
class AIProviderPanel {
  constructor(container, options = {}) {
    this.container = container;
    this.options = {
      autoTestOnSelection: true,
      showProviderInfo: true,
      ...options
    };
    this.callbacks = {};
    this.initialized = false;
    this.availableProviders = [];
    this.availableModels = [];
    this.currentSelection = null;
    this.isLoading = false;
  }

  /**
   * Initialize the AI provider panel
   */
  async initialize() {
    if (this.initialized) return;

    try {
      this.setupHTML();
      this.setupEventHandlers();
      this.loadSavedSettings();
      await this.loadProvidersAndModels();
      this.initialized = true;
      console.log('AI Provider panel initialized');
    } catch (error) {
      console.error('Failed to initialize AI Provider panel:', error);
      this.showError('Failed to load AI providers: ' + error.message);
    }
  }

  /**
   * Setup HTML structure
   */
  setupHTML() {
    this.container.innerHTML = `
      <div class="ai-provider-panel-container">
        <!-- Header -->
        <div class="ai-provider-panel-header">
          <h3>AI Provider Settings</h3>
          <div class="ai-provider-status">
            <span id="ai-status-indicator" class="status-indicator status-unknown">●</span>
            <span id="ai-status-text">Loading...</span>
          </div>
        </div>

        <!-- Main Content -->
        <div class="ai-provider-panel-main">
          <!-- Model Selection -->
          <div class="setting-group">
            <label class="setting-label">AI Model:</label>
            <div class="model-selection-container">
              <select id="ai-model-select" class="setting-select model-select" disabled>
                <option value="">Loading models...</option>
              </select>
              <button id="refresh-models-btn" class="btn btn-secondary btn-sm" title="Refresh models">
                <span class="icon">🔄</span>
              </button>
            </div>
            <div class="model-info" id="model-info">
              <!-- Model information will be populated here -->
            </div>
          </div>

          <!-- Provider Information -->
          <div class="provider-info-section" id="provider-info-section">
            <h4>Provider Information</h4>
            <div id="provider-details">
              <!-- Provider details will be populated here -->
            </div>
          </div>

          <!-- Configuration Status -->
          <div class="config-status-section">
            <h4>Configuration Status</h4>
            <div id="config-status-list">
              <!-- Configuration status will be populated here -->
            </div>
          </div>

          <!-- Actions -->
          <div class="ai-provider-actions">
            <button id="test-connection-btn" class="btn btn-secondary" disabled>
              <span class="icon">🔗</span> Test Connection
            </button>
            <button id="configure-provider-btn" class="btn btn-secondary">
              <span class="icon">⚙️</span> Configure
            </button>
          </div>
        </div>

        <!-- Loading Overlay -->
        <div class="loading-overlay" id="loading-overlay" style="display: none;">
          <div class="loading-content">
            <span class="loading-spinner">⟳</span>
            <span class="loading-text">Testing connection...</span>
          </div>
        </div>
      </div>
    `;

    this.addStyles();
  }

  /**
   * Add CSS styles for the AI provider panel
   */
  addStyles() {
    if (document.getElementById('ai-provider-panel-styles')) return;

    const style = document.createElement('style');
    style.id = 'ai-provider-panel-styles';
    style.textContent = `
      .ai-provider-panel-container {
        display: flex;
        flex-direction: column;
        height: 100%;
        background: #ffffff;
        border-radius: 8px;
        overflow: hidden;
      }

      .ai-provider-panel-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 15px 20px;
        border-bottom: 1px solid #e0e0e0;
        background: #f8f9fa;
      }

      .ai-provider-panel-header h3 {
        margin: 0;
        font-size: 16px;
        font-weight: 600;
        color: #2c3e50;
      }

      .ai-provider-status {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 12px;
        font-weight: 500;
      }

      .status-indicator {
        font-size: 10px;
      }

      .status-unknown { color: #6c757d; }
      .status-online { color: #28a745; }
      .status-offline { color: #dc3545; }
      .status-testing { color: #ffc107; }

      .ai-provider-panel-main {
        padding: 20px;
        flex: 1;
        overflow-y: auto;
      }

      .model-selection-container {
        display: flex;
        gap: 10px;
        align-items: stretch;
      }

      .model-select {
        flex: 1;
        min-width: 0;
      }

      .model-info {
        margin-top: 10px;
        padding: 10px;
        background: #f8f9fa;
        border-radius: 6px;
        font-size: 12px;
        color: #6c757d;
        display: none;
      }

      .model-info.show {
        display: block;
      }

      .provider-info-section {
        margin-top: 20px;
        padding: 15px;
        background: #f8f9fa;
        border-radius: 6px;
        border: 1px solid #e0e0e0;
      }

      .provider-info-section h4 {
        margin: 0 0 10px 0;
        font-size: 14px;
        font-weight: 600;
        color: #2c3e50;
      }

      .provider-details {
        font-size: 12px;
        line-height: 1.4;
      }

      .provider-detail-row {
        display: flex;
        margin-bottom: 5px;
      }

      .provider-detail-label {
        font-weight: 500;
        color: #495057;
        min-width: 80px;
      }

      .provider-detail-value {
        color: #6c757d;
        flex: 1;
      }

      .config-status-section {
        margin-top: 15px;
      }

      .config-status-section h4 {
        margin: 0 0 10px 0;
        font-size: 14px;
        font-weight: 600;
        color: #2c3e50;
      }

      .config-status-item {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px 0;
        font-size: 12px;
        border-bottom: 1px solid #f0f0f0;
      }

      .config-status-item:last-child {
        border-bottom: none;
      }

      .config-status-icon {
        font-size: 12px;
      }

      .config-status-ok { color: #28a745; }
      .config-status-warning { color: #ffc107; }
      .config-status-error { color: #dc3545; }

      .config-status-text {
        flex: 1;
      }

      .ai-provider-actions {
        margin-top: 20px;
        display: flex;
        gap: 10px;
      }

      .loading-overlay {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(255, 255, 255, 0.9);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 1000;
      }

      .loading-content {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 10px;
        padding: 20px;
        background: white;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      }

      .loading-spinner {
        font-size: 24px;
        animation: spin 1s linear infinite;
      }

      .loading-text {
        font-size: 14px;
        color: #495057;
        font-weight: 500;
      }

      @keyframes spin {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
      }

      .btn:disabled {
        opacity: 0.6;
        cursor: not-allowed;
      }

      .btn {
        padding: 8px 16px;
        border: none;
        border-radius: 4px;
        cursor: pointer;
        font-size: 12px;
        font-weight: 500;
        transition: all 0.3s ease;
        display: flex;
        align-items: center;
        gap: 6px;
      }

      .btn-secondary {
        background: #6c757d;
        color: white;
      }

      .btn-secondary:hover:not(:disabled) {
        background: #5a6268;
        transform: translateY(-1px);
      }

      .btn-sm {
        padding: 6px 12px;
        font-size: 11px;
      }

      .icon {
        font-size: 12px;
      }

      .setting-group {
        margin-bottom: 15px;
      }

      .setting-label {
        display: block;
        margin-bottom: 5px;
        font-weight: 500;
        color: #495057;
        font-size: 13px;
      }

      .setting-select {
        width: 100%;
        padding: 8px 12px;
        border: 1px solid #ced4da;
        border-radius: 4px;
        background: white;
        font-size: 13px;
      }

      .setting-select:focus {
        outline: none;
        border-color: #3498db;
        box-shadow: 0 0 0 3px rgba(52, 152, 219, 0.1);
      }

      .setting-select:disabled {
        background: #f8f9fa;
        color: #6c757d;
        cursor: not-allowed;
      }
    `;

    document.head.appendChild(style);
  }

  /**
   * Setup event handlers
   */
  setupEventHandlers() {
    // Model selection
    document.getElementById('ai-model-select').addEventListener('change', () => this.onModelSelection());

    // Action buttons
    document.getElementById('refresh-models-btn').addEventListener('click', () => this.refreshProviders());
    document.getElementById('test-connection-btn').addEventListener('click', () => this.testConnection());
    document.getElementById('configure-provider-btn').addEventListener('click', () => this.openConfiguration());
  }

  /**
   * Load providers and models from backend
   */
  async loadProvidersAndModels() {
    try {
      this.setLoadingState(true);

      const response = await window.electronAPI.getAIProviders();

      this.availableProviders = response.providers || [];
      this.availableModels = response.models || [];

      this.populateModelSelect();
      this.updateConfigurationStatus();
      this.updateStatus('online', 'Providers loaded');

      // Apply saved selection after providers are loaded
      this.applySavedSelection();

      if (this.callbacks.onProvidersLoaded) {
        this.callbacks.onProvidersLoaded(response);
      }
    } catch (error) {
      console.error('Failed to load providers:', error);
      this.showError('Failed to load AI providers: ' + error.message);
      this.updateStatus('offline', 'Failed to load');
    } finally {
      this.setLoadingState(false);
    }
  }

  /**
   * Populate model selection dropdown
   */
  populateModelSelect() {
    const select = document.getElementById('ai-model-select');

    if (this.availableModels.length === 0) {
      select.innerHTML = '<option value="">No models available</option>';
      select.disabled = true;
      return;
    }

    // Group models by provider
    const groupedModels = {};
    this.availableModels.forEach(model => {
      if (!groupedModels[model.providerName]) {
        groupedModels[model.providerName] = [];
      }
      groupedModels[model.providerName].push(model);
    });

    // Create dropdown with optgroups
    let html = '<option value="">Select AI Model...</option>';

    Object.keys(groupedModels).sort().forEach(providerName => {
      const models = groupedModels[providerName];
      const providerAvailable = models.some(m => m.isAvailable);

      html += `<optgroup label="${providerName}${!providerAvailable ? ' (Not Configured)' : ''}">`;

      models.forEach(model => {
        const disabled = !model.isAvailable ? 'disabled' : '';
        const defaultLabel = model.isDefault ? ' (Default)' : '';
        html += `<option value="${model.id}" ${disabled}>
          ${model.model}${defaultLabel}
        </option>`;
      });

      html += '</optgroup>';
    });

    select.innerHTML = html;
    select.disabled = false;
  }

  /**
   * Handle model selection
   */
  async onModelSelection() {
    try {
      const select = document.getElementById('ai-model-select');
      if (!select) return;

      const selectedModelId = select.value;

      if (!selectedModelId) {
        this.currentSelection = null;
        this.hideModelInfo();
        this.updateProviderInfo(null);
        const testBtn = document.getElementById('test-connection-btn');
        if (testBtn) testBtn.disabled = true;
        return;
      }

      const modelInfo = this.availableModels.find(m => m.id === selectedModelId);
      if (!modelInfo) {
        console.warn('Model not found:', selectedModelId);
        return;
      }

      this.currentSelection = modelInfo;
      this.showModelInfo(modelInfo);
      this.updateProviderInfo(modelInfo);

      // Enable test button safely
      const testBtn = document.getElementById('test-connection-btn');
      if (testBtn) testBtn.disabled = !modelInfo.isAvailable;

      // Auto-test if enabled and model is available
      if (this.options.autoTestOnSelection && modelInfo.isAvailable) {
        await this.testConnection();
      }

      // Save settings and notify callback
      this.saveSettings();
      if (this.callbacks.onModelChange) {
        this.callbacks.onModelChange(modelInfo);
      }
    } catch (error) {
      console.error('Error in model selection:', error);
      this.showError('Failed to select model: ' + error.message);
    }
  }

  /**
   * Show model information
   */
  showModelInfo(modelInfo) {
    const infoDiv = document.getElementById('model-info');
    const statusText = modelInfo.isAvailable ? 'Available' : 'Not Configured';
    const statusClass = modelInfo.isAvailable ? 'config-status-ok' : 'config-status-warning';

    infoDiv.innerHTML = `
      <div class="config-status-item">
        <span class="config-status-icon ${statusClass}">${modelInfo.isAvailable ? '✓' : '⚠'}</span>
        <span class="config-status-text">${statusText}</span>
      </div>
      <div style="margin-top: 5px; color: #495057;">
        Provider: <strong>${modelInfo.providerName}</strong>
      </div>
    `;

    infoDiv.classList.add('show');
  }

  /**
   * Hide model information
   */
  hideModelInfo() {
    const infoDiv = document.getElementById('model-info');
    infoDiv.classList.remove('show');
  }

  /**
   * Update provider information section
   */
  updateProviderInfo(modelInfo) {
    const detailsDiv = document.getElementById('provider-details');

    if (!modelInfo) {
      detailsDiv.innerHTML = '<p style="color: #6c757d;">No model selected</p>';
      return;
    }

    const provider = this.availableProviders.find(p => p.name === modelInfo.provider);
    if (!provider) return;

    detailsDiv.innerHTML = `
      <div class="provider-detail-row">
        <span class="provider-detail-label">Name:</span>
        <span class="provider-detail-value">${provider.displayName}</span>
      </div>
      <div class="provider-detail-row">
        <span class="provider-detail-label">Description:</span>
        <span class="provider-detail-value">${provider.description}</span>
      </div>
      <div class="provider-detail-row">
        <span class="provider-detail-label">Models:</span>
        <span class="provider-detail-value">${provider.supportedModels.length} available</span>
      </div>
      ${modelInfo.requiredFields && modelInfo.requiredFields.length > 0 ? `
        <div class="provider-detail-row">
          <span class="provider-detail-label">Required:</span>
          <span class="provider-detail-value">${modelInfo.requiredFields.join(', ')}</span>
        </div>
      ` : ''}
    `;
  }

  /**
   * Update configuration status section
   */
  updateConfigurationStatus() {
    const statusDiv = document.getElementById('config-status-list');
    let html = '';

    this.availableProviders.forEach(provider => {
      const hasEnvConfig = provider.hasEnvConfig;
      const isAvailable = provider.isAvailable;

      let statusIcon, statusClass, statusText;

      if (isAvailable) {
        statusIcon = '✓';
        statusClass = 'config-status-ok';
        statusText = 'Configured';
      } else if (hasEnvConfig) {
        statusIcon = '⚠';
        statusClass = 'config-status-warning';
        statusText = 'Environment variables set, but validation failed';
      } else {
        statusIcon = '✗';
        statusClass = 'config-status-error';
        statusText = 'Not configured';
      }

      html += `
        <div class="config-status-item">
          <span class="config-status-icon ${statusClass}">${statusIcon}</span>
          <span class="config-status-text">
            <strong>${provider.displayName}</strong>: ${statusText}
          </span>
        </div>
      `;
    });

    statusDiv.innerHTML = html || '<p style="color: #6c757d;">No providers found</p>';
  }

  /**
   * Test connection for current provider
   */
  async testConnection() {
    if (!this.currentSelection || !this.currentSelection.isAvailable) {
      this.showError('Cannot test: provider not available');
      return;
    }

    try {
      this.setLoadingState(true, 'Testing connection...');

      const response = await window.electronAPI.testAIProvider({
        provider: this.currentSelection.provider,
        settings: { model: this.currentSelection.model }
      });

      if (response.success) {
        this.showSuccess(`Connection successful! Response time: ${response.responseTime}ms`);
        this.updateStatus('online', 'Connected');
      } else {
        this.showError(`Connection failed: ${response.error}`);
        this.updateStatus('offline', 'Connection failed');
      }

      if (this.callbacks.onConnectionTest) {
        this.callbacks.onConnectionTest(response);
      }
    } catch (error) {
      console.error('Connection test failed:', error);
      this.showError('Connection test failed: ' + error.message);
      this.updateStatus('offline', 'Test failed');
    } finally {
      this.setLoadingState(false);
    }
  }

  /**
   * Refresh providers and models
   */
  async refreshProviders() {
    await this.loadProvidersAndModels();
  }

  /**
   * Open configuration dialog/section
   */
  openConfiguration() {
    // This would typically open a configuration modal or navigate to settings
    this.showInfo('Configuration settings can be managed through environment variables or settings file.');
  }

  /**
   * Set loading state
   */
  setLoadingState(loading, text = 'Loading...') {
    this.isLoading = loading;
    const overlay = document.getElementById('loading-overlay');
    const loadingText = overlay.querySelector('.loading-text');

    if (loading) {
      loadingText.textContent = text;
      overlay.style.display = 'flex';
    } else {
      overlay.style.display = 'none';
    }
  }

  /**
   * Update status indicator
   */
  updateStatus(status, text) {
    const indicator = document.getElementById('ai-status-indicator');
    const statusText = document.getElementById('ai-status-text');

    indicator.className = `status-indicator status-${status}`;
    statusText.textContent = text;
  }

  /**
   * Show error message
   */
  showError(message) {
    this.showMessage(message, 'error');
  }

  /**
   * Show success message
   */
  showSuccess(message) {
    this.showMessage(message, 'success');
  }

  /**
   * Show info message
   */
  showInfo(message) {
    this.showMessage(message, 'info');
  }

  /**
   * Show message
   */
  showMessage(message, type = 'info') {
    // Remove any existing messages of the same type to prevent stacking
    const existingMessages = document.querySelectorAll(`.ai-provider-message.${type}`);
    existingMessages.forEach(msg => {
      if (msg.parentNode) {
        msg.parentNode.removeChild(msg);
      }
    });

    const messageDiv = document.createElement('div');
    messageDiv.className = `ai-provider-message ${type}`;
    messageDiv.textContent = message;

    // Add message styles if not already present
    if (!document.getElementById('ai-provider-message-styles')) {
      const style = document.createElement('style');
      style.id = 'ai-provider-message-styles';
      style.textContent = `
        .ai-provider-message {
          position: fixed;
          top: 20px;
          right: 20px;
          padding: 12px 20px;
          border-radius: 6px;
          z-index: 1001;
          font-size: 13px;
          max-width: 300px;
          box-shadow: 0 4px 12px rgba(0,0,0,0.15);
          animation: slideIn 0.3s ease-out;
        }
        .ai-provider-message.error {
          background: #dc3545;
          color: white;
        }
        .ai-provider-message.success {
          background: #28a745;
          color: white;
        }
        .ai-provider-message.info {
          background: #17a2b8;
          color: white;
        }
        @keyframes slideIn {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
      `;
      document.head.appendChild(style);
    }

    document.body.appendChild(messageDiv);

    // Auto-remove after 5 seconds with cleanup
    const timeout = setTimeout(() => {
      if (messageDiv.parentNode) {
        messageDiv.parentNode.removeChild(messageDiv);
      }
    }, 5000);

    // Store timeout reference for potential cleanup
    messageDiv._timeout = timeout;
  }

  /**
   * Get current selection
   */
  getSelection() {
    return this.currentSelection;
  }

  /**
   * Set model selection
   */
  setModel(modelId) {
    const select = document.getElementById('ai-model-select');
    if (select.querySelector(`option[value="${modelId}"]`)) {
      select.value = modelId;
      this.onModelSelection();
    }
  }

  /**
   * Save settings to localStorage
   */
  saveSettings() {
    if (this.currentSelection) {
      localStorage.setItem('ai-provider-selection', JSON.stringify({
        modelId: this.currentSelection.id,
        model: this.currentSelection.model,
        provider: this.currentSelection.provider,
        timestamp: Date.now()
      }));
    }
  }

  /**
   * Load saved settings
   */
  loadSavedSettings() {
    try {
      const saved = localStorage.getItem('ai-provider-selection');
      if (saved) {
        const settings = JSON.parse(saved);
        // Model will be set after providers are loaded
        this.savedSelection = settings;
      }
    } catch (error) {
      console.error('Failed to load saved AI provider settings:', error);
    }
  }

  /**
   * Apply saved selection after providers are loaded
   */
  applySavedSelection() {
    if (this.savedSelection && this.availableModels.length > 0) {
      this.setModel(this.savedSelection.modelId);
    }
  }

  /**
   * Register callback
   */
  on(event, callback) {
    this.callbacks[event] = callback;
  }

  /**
   * Dispose component
   */
  dispose() {
    // Clean up any pending message timeouts
    const messages = document.querySelectorAll('.ai-provider-message');
    messages.forEach(msg => {
      if (msg._timeout) {
        clearTimeout(msg._timeout);
      }
      if (msg.parentNode) {
        msg.parentNode.removeChild(msg);
      }
    });

    // Clean up event listeners and state
    this.callbacks = {};
    this.availableProviders = [];
    this.availableModels = [];
    this.currentSelection = null;
    this.initialized = false;
  }
}

// Export for use in browser
window.AIProviderPanel = AIProviderPanel;