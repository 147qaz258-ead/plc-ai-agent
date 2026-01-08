const fs = require('fs').promises;
const path = require('path');
const { app } = require('electron');

class Logger {
  constructor() {
    this.logDir = null;
    this.logFile = null;
    this.debugLogFile = null;
    this.initialized = false;
  }

  /**
   * Initialize logger
   */
  async initialize() {
    if (this.initialized) return;

    try {
      // Get user data directory
      const userDataPath = app ? app.getPath('userData') : path.join(process.cwd(), 'temp');
      this.logDir = path.join(userDataPath, 'logs');

      // Ensure log directory exists
      await fs.mkdir(this.logDir, { recursive: true });

      // Set log file paths
      const today = new Date().toISOString().split('T')[0];
      this.logFile = path.join(this.logDir, `app-${today}.log`);
      this.debugLogFile = path.join(this.logDir, `debug-${today}.log`);

      this.initialized = true;
      this.info('Logger initialized');
    } catch (error) {
      console.error('Failed to initialize logger:', error);
    }
  }

  /**
   * Write log entry to file
   */
  async writeLog(level, message, data = null) {
    if (!this.initialized) {
      await this.initialize();
    }

    try {
      const timestamp = new Date().toISOString();
      const logEntry = {
        timestamp,
        level: level.toUpperCase(),
        message,
        ...(data && { data })
      };

      const logLine = JSON.stringify(logEntry) + '\n';

      // Write to main log file
      if (this.logFile) {
        await fs.appendFile(this.logFile, logLine);
      }

      // Write debug info to debug log file
      if ((level === 'debug' || level === 'error') && this.debugLogFile) {
        await fs.appendFile(this.debugLogFile, logLine);
      }

      // Also output to console in development
      if (process.env.NODE_ENV === 'development') {
        const consoleMessage = `[${timestamp}] ${level.toUpperCase()}: ${message}`;
        switch (level) {
          case 'error':
            console.error(consoleMessage, data || '');
            break;
          case 'warn':
            console.warn(consoleMessage, data || '');
            break;
          case 'debug':
            console.debug(consoleMessage, data || '');
            break;
          default:
            console.log(consoleMessage, data || '');
        }
      }
    } catch (error) {
      console.error('Failed to write log:', error);
    }
  }

  /**
   * Log error message
   */
  error(message, data = null) {
    return this.writeLog('error', message, data);
  }

  /**
   * Log warning message
   */
  warn(message, data = null) {
    return this.writeLog('warn', message, data);
  }

  /**
   * Log info message
   */
  info(message, data = null) {
    return this.writeLog('info', message, data);
  }

  /**
   * Log debug message
   */
  debug(message, data = null) {
    return this.writeLog('debug', message, data);
  }

  /**
   * Clean old log files (older than 7 days)
   */
  async cleanOldLogs() {
    if (!this.initialized) return;

    try {
      const files = await fs.readdir(this.logDir);
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

      for (const file of files) {
        const filePath = path.join(this.logDir, file);
        const stats = await fs.stat(filePath);

        if (stats.mtime < sevenDaysAgo) {
          await fs.unlink(filePath);
          this.info(`Deleted old log file: ${file}`);
        }
      }
    } catch (error) {
      this.error('Failed to clean old logs:', error);
    }
  }

  /**
   * Get recent log entries
   */
  async getRecentLogs(lines = 100) {
    if (!this.initialized || !this.logFile) {
      return [];
    }

    try {
      const content = await fs.readFile(this.logFile, 'utf8');
      const logLines = content.trim().split('\n').filter(line => line);

      // Get last N lines and parse JSON
      const recentLines = logLines.slice(-lines);
      return recentLines.map(line => {
        try {
          return JSON.parse(line);
        } catch {
          return { timestamp: new Date().toISOString(), level: 'INFO', message: line };
        }
      });
    } catch (error) {
      this.error('Failed to read recent logs:', error);
      return [];
    }
  }
}

// Export singleton instance
module.exports = new Logger();