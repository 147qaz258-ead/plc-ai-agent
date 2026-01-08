/**
 * Progress Indicator Component for PLC AI Agent
 */
class ProgressIndicator {
  constructor(container, options = {}) {
    this.container = container;
    this.options = {
      showPercentage: true,
      showMessage: true,
      showSteps: false,
      ...options
    };
    this.currentProgress = 0;
    this.currentMessage = '';
    this.steps = [];
    this.currentStep = 0;
    this.visible = false;
    this.initialized = false;
  }

  /**
   * Initialize the progress indicator
   */
  initialize() {
    if (this.initialized) return;

    try {
      this.setupHTML();
      this.initialized = true;
      console.log('Progress indicator initialized');
    } catch (error) {
      console.error('Failed to initialize progress indicator:', error);
    }
  }

  /**
   * Setup HTML structure
   */
  setupHTML() {
    this.container.innerHTML = `
      <div class="progress-indicator ${this.options.showSteps ? 'with-steps' : ''}">
        ${this.options.showSteps ? this.createStepsHTML() : ''}

        <div class="progress-main">
          ${this.options.showMessage ? this.createMessageHTML() : ''}
          ${this.options.showPercentage ? this.createProgressBarHTML() : ''}
        </div>

        <div class="progress-details" id="progress-details" style="display: none;">
          <div class="progress-time-elapsed" id="time-elapsed">Time: 0s</div>
          <div class="progress-estimated-time" id="estimated-time">ETA: --</div>
        </div>
      </div>
    `;

    this.addStyles();
    this.hide();
  }

  /**
   * Create steps HTML
   */
  createStepsHTML() {
    return `
      <div class="progress-steps">
        <div class="steps-list" id="steps-list">
          <!-- Steps will be added dynamically -->
        </div>
      </div>
    `;
  }

  /**
   * Create message HTML
   */
  createMessageHTML() {
    return `
      <div class="progress-message-container">
        <div class="progress-icon" id="progress-icon">
          <div class="spinner"></div>
        </div>
        <div class="progress-message" id="progress-message">
          Ready
        </div>
      </div>
    `;
  }

  /**
   * Create progress bar HTML
   */
  createProgressBarHTML() {
    return `
      <div class="progress-bar-container">
        <div class="progress-bar-bg">
          <div class="progress-bar-fill" id="progress-bar-fill" style="width: 0%;"></div>
        </div>
        <div class="progress-percentage" id="progress-percentage">0%</div>
        <div class="progress-status" id="progress-status" data-status="ready">Ready</div>
      </div>
    `;
  }

  /**
   * Add CSS styles
   */
  addStyles() {
    if (document.getElementById('progress-indicator-styles')) return;

    const style = document.createElement('style');
    style.id = 'progress-indicator-styles';
    style.textContent = `
      .progress-indicator {
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: rgba(255, 255, 255, 0.95);
        border-radius: 12px;
        padding: 20px;
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
        z-index: 10000;
        min-width: 300px;
        max-width: 500px;
        backdrop-filter: blur(10px);
        opacity: 0;
        transition: opacity 0.3s ease;
      }

      .progress-indicator.visible {
        opacity: 1;
      }

      .progress-indicator.with-steps {
        display: flex;
        flex-direction: column;
        align-items: center;
      }

      .progress-steps {
        margin-bottom: 20px;
        text-align: center;
      }

      .steps-list {
        display: flex;
        gap: 10px;
        justify-content: center;
        flex-wrap: wrap;
        margin-bottom: 15px;
      }

      .step {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px 12px;
        border-radius: 20px;
        font-size: 12px;
        font-weight: 500;
        background: #e0e0e0;
        color: #6c757d;
        transition: all 0.3s ease;
      }

      .step.completed {
        background: #28a745;
        color: white;
      }

      .step.current {
        background: #007bff;
        color: white;
        animation: pulse 2s infinite;
      }

      .step.pending {
        background: #6c757d;
        color: white;
      }

      @keyframes pulse {
        0% { transform: scale(1); }
        50% { transform: scale(1.05); }
        100% { transform: scale(1); }
      }

      .progress-main {
        text-align: center;
        width: 100%;
      }

      .progress-message-container {
        display: flex;
        align-items: center;
        gap: 15px;
        margin-bottom: 15px;
      }

      .progress-icon {
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .spinner {
        width: 24px;
        height: 24px;
        border: 3px solid #e0e0e0;
        border-top: 3px solid #007bff;
        border-radius: 50%;
        animation: spin 1s linear infinite;
      }

      @keyframes spin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
      }

      .progress-icon.success .spinner {
        border-top-color: #28a745;
        animation: none;
      }

      .progress-icon.error .spinner {
        border-top-color: #dc3545;
        animation: none;
      }

      .progress-message {
        font-size: 16px;
        font-weight: 500;
        color: #495057;
        max-width: 300px;
        text-align: center;
      }

      .progress-bar-container {
        position: relative;
        width: 100%;
        height: 8px;
        background: #e9ecef;
        border-radius: 4px;
        overflow: hidden;
        margin-bottom: 10px;
      }

      .progress-bar-bg {
        width: 100%;
        height: 100%;
        background: #e9ecef;
        border-radius: 4px;
        position: relative;
      }

      .progress-bar-fill {
        height: 100%;
        background: linear-gradient(90deg, #007bff, #0056b3);
        border-radius: 4px;
        transition: width 0.3s ease;
        position: relative;
        overflow: hidden;
      }

      .progress-bar-fill::after {
        content: '';
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.3));
        animation: shimmer 2s infinite;
      }

      @keyframes shimmer {
        0% { transform: translateX(-100%); }
        100% { transform: translateX(100%); }
      }

      .progress-percentage {
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        font-size: 12px;
        font-weight: 600;
        color: white;
        text-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
      }

      .progress-status {
        margin-top: 10px;
        font-size: 14px;
        font-weight: 500;
        padding: 6px 12px;
        border-radius: 15px;
        background: #f8f9fa;
        color: #6c757d;
        border: 1px solid #e9ecef;
        transition: all 0.3s ease;
      }

      .progress-status[data-status="processing"] {
        background: #cce5ff;
        color: #004085;
        border-color: #b3d7ff;
      }

      .progress-status[data-status="completed"] {
        background: #d4edda;
        color: #155724;
        border-color: #c3e6cb;
      }

      .progress-status[data-status="error"] {
        background: #f8d7da;
        color: #721c24;
        border-color: #f5c6cb;
      }

      .progress-details {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-top: 15px;
        padding-top: 10px;
        border-top: 1px solid #e9ecef;
        font-size: 12px;
        color: #6c757d;
      }

      .progress-time-elapsed,
      .progress-estimated-time {
        padding: 4px 8px;
        background: #f8f9fa;
        border-radius: 4px;
        border: 1px solid #e9ecef;
      }

      /* Responsive styles */
      @media (max-width: 480px) {
        .progress-indicator {
          width: 90%;
          padding: 15px;
        }

        .steps-list {
          flex-direction: column;
          align-items: center;
        }

        .progress-message {
          font-size: 14px;
          max-width: 200px;
        }
      }
    `;

    document.head.appendChild(style);
  }

  /**
   * Show the progress indicator
   */
  show() {
    if (this.visible) return;

    const indicator = this.container.querySelector('.progress-indicator');
    if (indicator) {
      indicator.classList.add('visible');
    }
    this.visible = true;

    // Start time tracking
    this.startTime = Date.now();
    this.updateTimer();
  }

  /**
   * Hide the progress indicator
   */
  hide() {
    if (!this.visible) return;

    const indicator = this.container.querySelector('.progress-indicator');
    if (indicator) {
      indicator.classList.remove('visible');
    }
    this.visible = false;
  }

  /**
   * Update progress
   */
  updateProgress(progress, message = '', steps = []) {
    this.currentProgress = Math.max(0, Math.min(100, progress));
    this.currentMessage = message;

    if (!this.visible) {
      this.show();
    }

    // Update progress bar
    if (this.options.showPercentage) {
      this.updateProgressBar();
    }

    // Update message
    if (this.options.showMessage) {
      this.updateMessage(message);
    }

    // Update steps
    if (this.options.showSteps && steps.length > 0) {
      this.updateSteps(steps);
    }

    // Update status
    this.updateStatus(progress);
  }

  /**
   * Update progress bar
   */
  updateProgressBar() {
    const fill = this.container.querySelector('#progress-bar-fill');
    const percentage = this.container.querySelector('#progress-percentage');

    if (fill) {
      fill.style.width = `${this.currentProgress}%`;
    }

    if (percentage) {
      percentage.textContent = `${Math.round(this.currentProgress)}%`;
    }
  }

  /**
   * Update message
   */
  updateMessage(message) {
    const messageElement = this.container.querySelector('#progress-message');
    const iconElement = this.container.querySelector('#progress-icon');

    if (messageElement) {
      messageElement.textContent = message;
    }

    if (iconElement) {
      // Update icon based on message
      if (message.toLowerCase().includes('error') || message.toLowerCase().includes('failed')) {
        iconElement.classList.add('error');
      } else if (message.toLowerCase().includes('complet') || message.toLowerCase().includes('success')) {
        iconElement.classList.add('success');
      } else {
        iconElement.classList.remove('error', 'success');
      }
    }
  }

  /**
   * Update steps
   */
  updateSteps(steps) {
    const stepsList = this.container.querySelector('#steps-list');
    if (!stepsList) return;

    this.steps = steps;

    // Clear existing steps
    stepsList.innerHTML = '';

    // Create step elements
    steps.forEach((step, index) => {
      const stepElement = document.createElement('div');
      stepElement.className = 'step';

      // Determine step status
      if (index < this.currentStep) {
        stepElement.classList.add('completed');
      } else if (index === this.currentStep) {
        stepElement.classList.add('current');
      } else {
        stepElement.classList.add('pending');
      }

      // Add step number and name
      stepElement.innerHTML = `
        <span class="step-number">${index + 1}</span>
        <span class="step-name">${step.name}</span>
      `;

      stepsList.appendChild(stepElement);
    });

    this.currentStep = steps.findIndex(step => step.status === 'current') || 0;
  }

  /**
   * Update status
   */
  updateStatus(progress) {
    const statusElement = this.container.querySelector('#progress-status');
    if (!statusElement) return;

    let status = 'ready';
    if (progress > 0 && progress < 100) {
      status = 'processing';
    } else if (progress >= 100) {
      status = 'completed';
    }

    statusElement.setAttribute('data-status', status);

    // Update status text
    if (status === 'processing') {
      statusElement.textContent = 'Processing...';
    } else if (status === 'completed') {
      statusElement.textContent = 'Completed';
    } else {
      statusElement.textContent = 'Ready';
    }
  }

  /**
   * Set error state
   */
  setError(message, error = null) {
    this.updateProgress(100, message || 'An error occurred');

    const iconElement = this.container.querySelector('#progress-icon');
    if (iconElement) {
      iconElement.classList.add('error');
    }

    const statusElement = this.container.querySelector('#progress-status');
    if (statusElement) {
      statusElement.setAttribute('data-status', 'error');
      statusElement.textContent = 'Error';
    }

    // Stop the spinner
    this.stopSpinner();

    // Log error
    console.error('Progress indicator error:', { message, error });
  }

  /**
   * Set success state
   */
  setSuccess(message = 'Operation completed successfully') {
    this.updateProgress(100, message);

    const iconElement = this.container.querySelector('#progress-icon');
    if (iconElement) {
      iconElement.classList.add('success');
    }

    const statusElement = this.container.querySelector('#progress-status');
    if (statusElement) {
      statusElement.setAttribute('data-status', 'completed');
      statusElement.textContent = 'Success';
    }

    this.stopSpinner();
  }

  /**
   * Stop the spinner
   */
  stopSpinner() {
    const spinner = this.container.querySelector('.spinner');
    if (spinner) {
      spinner.style.animation = 'none';
    }
  }

  /**
   * Update timer
   */
  updateTimer() {
    if (!this.startTime) return;

    const elapsed = Date.now() - this.startTime;
    const elapsedElement = this.container.querySelector('#time-elapsed');

    if (elapsedElement) {
      const seconds = Math.floor(elapsed / 1000);
      const minutes = Math.floor(seconds / 60);
      const hours = Math.floor(minutes / 60);

      let timeString = '';
      if (hours > 0) {
        timeString += `${hours}h `;
      }
      if (minutes > 0) {
        timeString += `${minutes % 60}m `;
      }
      timeString += `${seconds % 60}s`;

      elapsedElement.textContent = `Time: ${timeString}`;
    }

    // Update ETA (very basic estimation)
    if (this.currentProgress > 0 && this.currentProgress < 100) {
      const etaElement = this.container.querySelector('#estimated-time');
      if (etaElement) {
        const remainingPercent = 100 - this.currentProgress;
        const avgTimePerPercent = elapsed / this.currentProgress;
        const etaMs = remainingPercent * avgTimePerPercent;
        const etaSeconds = Math.floor(etaMs / 1000);

        if (etaSeconds > 0 && etaSeconds < 3600) { // Less than 1 hour
          etaElement.textContent = `ETA: ${Math.floor(etaSeconds / 60)}m ${etaSeconds % 60}s`;
        } else if (etaSeconds >= 3600) {
          etaElement.textContent = `ETA: ${Math.floor(etaSeconds / 3600)}h ${Math.floor((etaSeconds % 3600) / 60)}m`;
        }
      }
    }
  }

  /**
   * Show details
   */
  showDetails() {
    const detailsElement = this.container.querySelector('#progress-details');
    if (detailsElement) {
      detailsElement.style.display = 'flex';
    }
  }

  /**
   * Hide details
   */
  hideDetails() {
    const detailsElement = this.container.querySelector('#progress-details');
    if (detailsElement) {
      detailsElement.style.display = 'none';
    }
  }

  /**
   * Dispose the progress indicator
   */
  dispose() {
    if (this.container) {
      this.container.innerHTML = '';
    }
    this.initialized = false;
    this.visible = false;
  }

  /**
   * Create steps for common operations
   */
  static createCodeGenerationSteps() {
    return [
      { name: 'Validate Input', status: 'pending' },
      { name: 'Generate Code', status: 'pending' },
      { name: 'Validate Syntax', status: 'pending' },
      { name: 'Convert Format', status: 'pending' },
      { name: 'Save Results', status: 'pending' }
    ];
  }

  static createTIAImportSteps() {
    return [
      { name: 'Connect to TIA', status: 'pending' },
      { name: 'Open Project', status: 'pending' },
      { name: 'Import Block', status: 'pending' },
      { name: 'Compile Project', status: 'pending' },
      { name: 'Save Changes', status: 'pending' }
    ];
  }

  static createValidationSteps() {
    return [
      { name: 'Check Syntax', status: 'pending' },
      { name: 'Validate Variables', status: 'pending' },
      { name: 'Check Logic', status: 'pending' },
      { name: 'Generate Report', status: 'pending' }
    ];
  }
}

// Export for use in browser
window.ProgressIndicator = ProgressIndicator;