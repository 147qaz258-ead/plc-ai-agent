/**
 * Input Panel Component for PLC AI Agent
 */
class InputPanel {
  constructor(container, options = {}) {
    this.container = container;
    this.options = {
      maxInputLength: 5000,
      minInputLength: 10,
      placeholder: 'Describe the PLC logic you want to generate...',
      ...options
    };
    this.callbacks = {};
    this.initialized = false;
  }

  /**
   * Initialize the input panel
   */
  initialize() {
    if (this.initialized) return;

    try {
      this.setupHTML();
      this.setupEventHandlers();
      this.loadSavedSettings();
      this.initialized = true;
      console.log('Input panel initialized');
    } catch (error) {
      console.error('Failed to initialize input panel:', error);
    }
  }

  /**
   * Setup HTML structure
   */
  setupHTML() {
    this.container.innerHTML = `
      <div class="input-panel-container">
        <!-- Header -->
        <div class="input-panel-header">
          <h3>Natural Language Input</h3>
          <div class="input-panel-actions">
            <button class="btn btn-secondary btn-sm" id="clear-input-btn">
              <span class="icon">🗑</span> Clear
            </button>
            <button class="btn btn-secondary btn-sm" id="load-template-btn">
              <span class="icon">📋</span> Templates
            </button>
          </div>
        </div>

        <!-- Main input area -->
        <div class="input-panel-main">
          <textarea
            id="user-input-textarea"
            class="user-input-textarea"
            placeholder="${this.options.placeholder}"
            maxlength="${this.options.maxInputLength}"
            rows="8"
          ></textarea>

          <!-- Input metadata -->
          <div class="input-metadata">
            <div class="character-count">
              <span id="char-count">0</span> / ${this.options.maxInputLength}
            </div>
            <div class="word-count">
              <span id="word-count">0</span> words
            </div>
          </div>
        </div>

        <!-- Generation Settings -->
        <div class="input-panel-settings">
          <h4>Generation Settings</h4>

          <div class="setting-group">
            <label class="setting-label">Output Format:</label>
            <select id="output-format-select" class="setting-select">
              <option value="scl">SCL Code</option>
              <option value="lad">LAD Diagram</option>
              <option value="both">Both SCL and LAD</option>
            </select>
          </div>

          <div class="setting-group">
            <label class="setting-label">PLC Type:</label>
            <select id="plc-type-select" class="setting-select">
              <option value="S7-1200">S7-1200</option>
              <option value="S7-1500" selected>S7-1500</option>
              <option value="S7-300">S7-300</option>
              <option value="S7-400">S7-400</option>
            </select>
          </div>

          <div class="setting-group">
            <label class="setting-label">Block Type:</label>
            <select id="block-type-select" class="setting-select">
              <option value="FUNCTION_BLOCK">Function Block (FB)</option>
              <option value="FUNCTION">Function (FC)</option>
              <option value="ORGANIZATION_BLOCK">Organization Block (OB)</option>
            </select>
          </div>

          <div class="setting-group">
            <label class="setting-checkbox">
              <input type="checkbox" id="validate-before-gen">
              <span>Validate before generation</span>
            </label>
          </div>

          <div class="setting-group">
            <label class="setting-checkbox">
              <input type="checkbox" id="auto-import-tia">
              <span>Auto-import to TIA Portal</span>
            </label>
          </div>
        </div>

        <!-- Action Buttons -->
        <div class="input-panel-actions">
          <div class="primary-actions">
            <button id="generate-code-btn" class="btn btn-primary btn-lg" disabled>
              <span class="icon">⚡</span> Generate Code
            </button>
          </div>

          <div class="secondary-actions">
            <button id="validate-input-btn" class="btn btn-secondary">
              <span class="icon">✓</span> Validate
            </button>
            <button id="save-input-btn" class="btn btn-secondary">
              <span class="icon">💾</span> Save
            </button>
            <button id="load-input-btn" class="btn btn-secondary">
              <span class="icon">📂</span> Load
            </button>
          </div>
        </div>

        <!-- Help Section -->
        <div class="input-panel-help">
          <details id="help-details">
            <summary>💡 Tips for Better Generation</summary>
            <div class="help-content">
              <div class="help-tip">
                <strong>Be Specific:</strong> Instead of "motor control", use "Start motor when start button pressed, stop when stop button pressed or emergency stop activated"
              </div>
              <div class="help-tip">
                <strong>Include Variables:</strong> Mention specific inputs, outputs, and variables you want to use
              </div>
              <div class="help-tip">
                <strong>Describe Logic Flow:</strong> Explain the sequence of operations and conditions
              </div>
              <div class="help-tip">
                <strong>Specify Requirements:</strong> Include timing, safety requirements, and special conditions
              </div>
            </div>
          </details>
        </div>
      </div>
    `;

    // Add CSS styles if not already in document
    this.addStyles();
  }

  /**
   * Add CSS styles for the input panel
   */
  addStyles() {
    if (document.getElementById('input-panel-styles')) return;

    const style = document.createElement('style');
    style.id = 'input-panel-styles';
    style.textContent = `
      .input-panel-container {
        display: flex;
        flex-direction: column;
        height: 100%;
        background: #ffffff;
      }

      .input-panel-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 15px 20px;
        border-bottom: 1px solid #e0e0e0;
        background: #f8f9fa;
      }

      .input-panel-header h3 {
        margin: 0;
        font-size: 16px;
        font-weight: 600;
        color: #2c3e50;
      }

      .input-panel-actions {
        display: flex;
        gap: 10px;
      }

      .input-panel-main {
        padding: 20px;
        flex: 1;
      }

      .user-input-textarea {
        width: 100%;
        min-height: 200px;
        padding: 15px;
        border: 2px solid #e0e0e0;
        border-radius: 8px;
        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
        font-size: 14px;
        line-height: 1.5;
        resize: vertical;
        transition: border-color 0.3s ease;
      }

      .user-input-textarea:focus {
        outline: none;
        border-color: #3498db;
        box-shadow: 0 0 0 3px rgba(52, 152, 219, 0.1);
      }

      .user-input-textarea:invalid {
        border-color: #e74c3c;
      }

      .input-metadata {
        display: flex;
        justify-content: space-between;
        margin-top: 10px;
        font-size: 12px;
        color: #6c757d;
      }

      .character-count,
      .word-count {
        background: #f8f9fa;
        padding: 4px 8px;
        border-radius: 4px;
        font-weight: 500;
      }

      .input-panel-settings {
        padding: 20px;
        background: #f8f9fa;
        border-top: 1px solid #e0e0e0;
      }

      .input-panel-settings h4 {
        margin: 0 0 15px 0;
        font-size: 14px;
        font-weight: 600;
        color: #2c3e50;
      }

      .setting-group {
        margin-bottom: 15px;
      }

      .setting-label {
        display: block;
        margin-bottom: 5px;
        font-weight: 500;
        color: #495057;
      }

      .setting-select {
        width: 100%;
        padding: 8px 12px;
        border: 1px solid #ced4da;
        border-radius: 4px;
        background: white;
        font-size: 14px;
      }

      .setting-select:focus {
        outline: none;
        border-color: #3498db;
        box-shadow: 0 0 0 3px rgba(52, 152, 219, 0.1);
      }

      .setting-checkbox {
        display: flex;
        align-items: center;
        gap: 8px;
        cursor: pointer;
      }

      .setting-checkbox input[type="checkbox"] {
        width: 18px;
        height: 18px;
        cursor: pointer;
      }

      .input-panel-actions {
        padding: 20px;
        border-top: 1px solid #e0e0e0;
        background: #ffffff;
      }

      .primary-actions,
      .secondary-actions {
        display: flex;
        gap: 10px;
        margin-bottom: 10px;
      }

      .btn {
        padding: 12px 20px;
        border: none;
        border-radius: 6px;
        cursor: pointer;
        font-size: 14px;
        font-weight: 500;
        transition: all 0.3s ease;
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .btn-sm {
        padding: 6px 12px;
        font-size: 12px;
      }

      .btn-lg {
        padding: 16px 32px;
        font-size: 16px;
      }

      .btn:disabled {
        opacity: 0.6;
        cursor: not-allowed;
      }

      .btn-primary {
        background: #3498db;
        color: white;
      }

      .btn-primary:hover:not(:disabled) {
        background: #2980b9;
        transform: translateY(-1px);
      }

      .btn-secondary {
        background: #6c757d;
        color: white;
      }

      .btn-secondary:hover:not(:disabled) {
        background: #5a6268;
        transform: translateY(-1px);
      }

      .icon {
        font-size: 16px;
      }

      .input-panel-help {
        padding: 0 20px 20px;
        border-top: 1px solid #e0e0e0;
      }

      .help-details {
        background: #f8f9fa;
        border-radius: 6px;
        padding: 10px;
      }

      .help-details summary {
        font-weight: 500;
        cursor: pointer;
        padding: 10px;
        margin: -10px;
        color: #495057;
      }

      .help-content {
        margin-top: 10px;
      }

      .help-tip {
        margin-bottom: 10px;
        padding: 10px;
        background: white;
        border-left: 3px solid #3498db;
        border-radius: 4px;
      }

      .help-tip strong {
        color: #2c3e50;
      }
    `;

    document.head.appendChild(style);
  }

  /**
   * Setup event handlers
   */
  setupEventHandlers() {
    // Textarea events
    const textarea = document.getElementById('user-input-textarea');
    textarea.addEventListener('input', () => this.onInputChange());
    textarea.addEventListener('keydown', (e) => this.onKeyDown(e));

    // Button events
    document.getElementById('clear-input-btn').addEventListener('click', () => this.clearInput());
    document.getElementById('load-template-btn').addEventListener('click', () => this.showTemplates());
    document.getElementById('generate-code-btn').addEventListener('click', () => this.onGenerateCode());
    document.getElementById('validate-input-btn').addEventListener('click', () => this.validateInput());
    document.getElementById('save-input-btn').addEventListener('click', () => this.saveInput());
    document.getElementById('load-input-btn').addEventListener('click', () => this.loadInput());

    // Setting events
    document.getElementById('output-format-select').addEventListener('change', () => this.onSettingsChange());
    document.getElementById('plc-type-select').addEventListener('change', () => this.onSettingsChange());
    document.getElementById('block-type-select').addEventListener('change', () => this.onSettingsChange());
    document.getElementById('validate-before-gen').addEventListener('change', () => this.onSettingsChange());
    document.getElementById('auto-import-tia').addEventListener('change', () => this.onSettingsChange());
  }

  /**
   * Handle input change
   */
  onInputChange() {
    const textarea = document.getElementById('user-input-textarea');
    const text = textarea.value;
    const charCount = text.length;
    const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;

    // Update counters
    document.getElementById('char-count').textContent = charCount;
    document.getElementById('word-count').textContent = wordCount;

    // Update generate button state
    const generateBtn = document.getElementById('generate-code-btn');
    const isValid = charCount >= this.options.minInputLength && charCount <= this.options.maxInputLength;
    generateBtn.disabled = !isValid;

    // Validation feedback
    if (charCount > this.options.maxInputLength) {
      textarea.classList.add('invalid');
      this.showError(`Input too long. Maximum ${this.options.maxInputLength} characters allowed.`);
    } else if (charCount > 0 && charCount < this.options.minInputLength) {
      textarea.classList.add('invalid');
      this.showError(`Input too short. Minimum ${this.options.minInputLength} characters required.`);
    } else {
      textarea.classList.remove('invalid');
      this.clearError();
    }

    // Call change callback
    if (this.callbacks.onInputChange) {
      this.callbacks.onInputChange({
        text,
        charCount,
        wordCount,
        isValid
      });
    }
  }

  /**
   * Handle key down events
   */
  onKeyDown(event) {
    // Ctrl/Cmd + Enter to generate
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      this.onGenerateCode();
    }

    // Ctrl/Cmd + Shift + V to paste as plain text
    if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key === 'V') {
      event.preventDefault();
      this.pasteAsPlainText();
    }
  }

  /**
   * Handle generate code button click
   */
  onGenerateCode() {
    const input = this.getInput();
    if (!input.isValid) {
      this.showError('Please fix input errors before generating code');
      return;
    }

    // Disable button to prevent multiple clicks
    const generateBtn = document.getElementById('generate-code-btn');
    generateBtn.disabled = true;
    generateBtn.innerHTML = '<span class="icon">⏳</span> Generating...';

    try {
      // Get generation settings
      const settings = this.getSettings();

      if (this.callbacks.onGenerateCode) {
        this.callbacks.onGenerateCode({
          input: input.text,
          settings
        });
      }
    } catch (error) {
      console.error('Generation failed:', error);
      this.showError('Failed to generate code: ' + error.message);
    } finally {
      // Re-enable button after a delay
      setTimeout(() => {
        generateBtn.disabled = false;
        generateBtn.innerHTML = '<span class="icon">⚡</span> Generate Code';
      }, 2000);
    }
  }

  /**
   * Validate input
   */
  validateInput() {
    const input = this.getInput();
    if (!input.isValid) {
      this.showError('Please fix input validation errors');
      return;
    }

    // Additional validation logic
    const issues = [];

    // Check for common issues
    if (!/[.!?]$/.test(input.text.trim())) {
      issues.push('Consider ending with a period for better results');
    }

    if (input.wordCount < 3) {
      issues.push('Input may be too brief for complex logic generation');
    }

    if (!/(start|stop|motor|pump|valve|sensor|switch|button)/i.test(input.text)) {
      issues.push('Consider mentioning specific hardware components');
    }

    if (issues.length > 0) {
      this.showValidationFeedback(issues);
    } else {
      this.showSuccess('Input validation passed');
      this.clearValidationFeedback();
    }

    if (this.callbacks.onValidateInput) {
      this.callbacks.onValidateInput({
        input: input.text,
        issues,
        isValid: issues.length === 0
      });
    }
  }

  /**
   * Clear input
   */
  clearInput() {
    const textarea = document.getElementById('user-input-textarea');
    textarea.value = '';
    textarea.classList.remove('invalid');
    this.onInputChange();
    this.clearError();
  }

  /**
   * Show templates
   */
  showTemplates() {
    const templates = [
      {
        name: 'Motor Control',
        template: 'Start a motor when start button is pressed, stop when stop button is pressed or emergency stop is activated. Include timer for run time and fault detection.'
      },
      {
        name: 'Pump Control',
        template: 'Control water pump based on level sensor. Start pump when level is low, stop when level is high. Include dry run protection.'
      },
      {
        name: 'Temperature Control',
        template: 'Maintain temperature between setpoint ranges. Use PID control logic with heater and cooler outputs. Include alarm conditions.'
      },
      {
        name: 'Conveyor System',
        template: 'Control conveyor belt with start/stop buttons, photoeye sensor for object detection, and emergency stop functionality.'
      }
    ];

    const templateHtml = templates.map((t, index) => `
      <div class="template-item" data-template="${index}">
        <div class="template-name">${t.name}</div>
        <div class="template-description">${t.template}</div>
      </div>
    `).join('');

    // Create modal for templates
    const modal = document.createElement('div');
    modal.className = 'template-modal';
    modal.innerHTML = `
      <div class="template-modal-content">
        <div class="template-modal-header">
          <h3>Choose a Template</h3>
          <button class="close-btn" onclick="this.parentElement.parentElement.remove()">✕</button>
        </div>
        <div class="template-list">
          ${templateHtml}
        </div>
      </div>
    `;

    // Add modal styles
    if (!document.getElementById('template-modal-styles')) {
      const style = document.createElement('style');
      style.id = 'template-modal-styles';
      style.textContent = `
        .template-modal {
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background: rgba(0,0,0,0.5);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
        }
        .template-modal-content {
          background: white;
          border-radius: 8px;
          padding: 20px;
          max-width: 600px;
          width: 90%;
          max-height: 80%;
          overflow-y: auto;
        }
        .template-modal-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
        }
        .template-list {
          display: flex;
          flex-direction: column;
          gap: 15px;
        }
        .template-item {
          padding: 15px;
          border: 2px solid #e0e0e0;
          border-radius: 6px;
          cursor: pointer;
          transition: all 0.3s ease;
        }
        .template-item:hover {
          border-color: #3498db;
          background: #f8f9fa;
        }
        .template-name {
          font-weight: 600;
          color: #2c3e50;
          margin-bottom: 5px;
        }
        .template-description {
          color: #6c757d;
          line-height: 1.4;
        }
        .close-btn {
          background: none;
          border: none;
          font-size: 20px;
          cursor: pointer;
          color: #6c757d;
        }
      `;
      document.head.appendChild(style);
    }

    // Add click handlers for templates
    modal.addEventListener('click', (e) => {
      const templateItem = e.target.closest('.template-item');
      if (templateItem) {
        const templateIndex = parseInt(templateItem.dataset.template);
        const template = templates[templateIndex];
        this.setInput(template.template);
        modal.remove();
      }
    });

    document.body.appendChild(modal);
  }

  /**
   * Save input
   */
  saveInput() {
    const input = this.getInput();
    if (!input.text.trim()) {
      this.showError('No input to save');
      return;
    }

    // Create a download link for the input
    const blob = new Blob([input.text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `plc-input-${new Date().toISOString().split('T')[0]}.txt`;
    a.click();
    URL.revokeObjectURL(url);

    this.showSuccess('Input saved to file');
  }

  /**
   * Load input
   */
  loadInput() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.txt';
    input.onchange = (e) => {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (e) => {
          this.setInput(e.target.result);
          this.showSuccess('Input loaded from file');
        };
        reader.readAsText(file);
      }
    };
    input.click();
  }

  /**
   * Paste as plain text
   */
  pasteAsPlainText() {
    navigator.clipboard.readText().then(text => {
      const textarea = document.getElementById('user-input-textarea');
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const value = textarea.value;
      const newValue = value.substring(0, start) + text + value.substring(end);
      textarea.value = newValue;
      textarea.selectionStart = textarea.selectionEnd = start + text.length;
      this.onInputChange();
    });
  }

  /**
   * Get current input
   */
  getInput() {
    const textarea = document.getElementById('user-input-textarea');
    const text = textarea.value;
    const charCount = text.length;
    const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
    const isValid = charCount >= this.options.minInputLength && charCount <= this.options.maxInputLength;

    return {
      text,
      charCount,
      wordCount,
      isValid
    };
  }

  /**
   * Set input text
   */
  setInput(text) {
    const textarea = document.getElementById('user-input-textarea');
    textarea.value = text;
    this.onInputChange();
  }

  /**
   * Get current settings
   */
  getSettings() {
    return {
      outputFormat: document.getElementById('output-format-select').value,
      plcType: document.getElementById('plc-type-select').value,
      blockType: document.getElementById('block-type-select').value,
      validateBeforeGen: document.getElementById('validate-before-gen').checked,
      autoImportTia: document.getElementById('auto-import-tia').checked
    };
  }

  /**
   * Set settings
   */
  setSettings(settings) {
    if (settings.outputFormat) {
      document.getElementById('output-format-select').value = settings.outputFormat;
    }
    if (settings.plcType) {
      document.getElementById('plc-type-select').value = settings.plcType;
    }
    if (settings.blockType) {
      document.getElementById('block-type-select').value = settings.blockType;
    }
    if (settings.validateBeforeGen !== undefined) {
      document.getElementById('validate-before-gen').checked = settings.validateBeforeGen;
    }
    if (settings.autoImportTia !== undefined) {
      document.getElementById('auto-import-tia').checked = settings.autoImportTia;
    }
  }

  /**
   * Save settings to localStorage
   */
  saveSettings() {
    const settings = this.getSettings();
    localStorage.setItem('plc-input-panel-settings', JSON.stringify(settings));
  }

  /**
   * Load settings from localStorage
   */
  loadSavedSettings() {
    try {
      const saved = localStorage.getItem('plc-input-panel-settings');
      if (saved) {
        this.setSettings(JSON.parse(saved));
      }
    } catch (error) {
      console.error('Failed to load saved settings:', error);
    }
  }

  /**
   * Handle settings change
   */
  onSettingsChange() {
    this.saveSettings();
    if (this.callbacks.onSettingsChange) {
      this.callbacks.onSettingsChange(this.getSettings());
    }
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
   * Show validation feedback
   */
  showValidationFeedback(issues) {
    const feedbackHtml = issues.map(issue => `
      <div class="validation-issue">
        <span class="issue-icon">⚠️</span>
        <span class="issue-text">${issue}</span>
      </div>
    `).join('');

    // Create or update feedback container
    let feedbackContainer = document.querySelector('.validation-feedback');
    if (!feedbackContainer) {
      feedbackContainer = document.createElement('div');
      feedbackContainer.className = 'validation-feedback';
      document.getElementById('user-input-textarea').after(feedbackContainer);
    }

    feedbackContainer.innerHTML = feedbackHtml;
  }

  /**
   * Clear validation feedback
   */
  clearValidationFeedback() {
    const feedbackContainer = document.querySelector('.validation-feedback');
    if (feedbackContainer) {
      feedbackContainer.remove();
    }
  }

  /**
   * Show message
   */
  showMessage(message, type = 'info') {
    const messageDiv = document.createElement('div');
    messageDiv.className = `input-panel-message ${type}`;
    messageDiv.textContent = message;

    // Add message styles if not already present
    if (!document.getElementById('input-message-styles')) {
      const style = document.createElement('style');
      style.id = 'input-message-styles';
      style.textContent = `
        .input-panel-message {
          position: fixed;
          top: 20px;
          right: 20px;
          padding: 12px 20px;
          border-radius: 6px;
          z-index: 1001;
          font-size: 14px;
          max-width: 300px;
          box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        }
        .input-panel-message.error {
          background: #dc3545;
          color: white;
        }
        .input-panel-message.success {
          background: #28a745;
          color: white;
        }
        .input-panel-message.info {
          background: #17a2b8;
          color: white;
        }
        .validation-issue {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px 12px;
          background: #fff3cd;
          border: 1px solid #ffeaa7;
          border-radius: 4px;
          margin-bottom: 8px;
        }
        .issue-icon {
          font-size: 14px;
        }
        .issue-text {
          font-size: 13px;
          color: #856404;
        }
      `;
      document.head.appendChild(style);
    }

    document.body.appendChild(messageDiv);

    // Auto-remove after 5 seconds
    setTimeout(() => {
      if (messageDiv.parentNode) {
        messageDiv.parentNode.removeChild(messageDiv);
      }
    }, 5000);
  }

  /**
   * Clear error
   */
  clearError() {
    const errorMessages = document.querySelectorAll('.input-panel-message.error');
    errorMessages.forEach(msg => msg.remove());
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
    this.callbacks = {};
    this.initialized = false;
  }
}

// Export for use in browser
window.InputPanel = InputPanel;