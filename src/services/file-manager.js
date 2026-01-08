const fs = require('fs').promises;
const path = require('path');
const os = require('os');
const { v4: uuidv4 } = require('uuid');
const { PATHS, FILE_EXTENSIONS, PERFORMANCE } = require('../shared/constants');
const { ValidationFramework } = require('../shared/validation');
const logger = require('../shared/logger');

class FileManager {
  constructor() {
    this.tempDir = PATHS.TEMP;
    this.sessionDirs = new Map(); // Cache for session directories
    this.initialized = false;
  }

  /**
   * Initialize file manager
   */
  async initialize() {
    if (this.initialized) return;

    try {
      // Ensure temp directory exists
      await fs.mkdir(this.tempDir, { recursive: true });

      // Create sessions subdirectory
      const sessionsDir = path.join(this.tempDir, 'sessions');
      await fs.mkdir(sessionsDir, { recursive: true });

      // Create logs subdirectory
      const logsDir = path.join(this.tempDir, 'logs');
      await fs.mkdir(logsDir, { recursive: true });

      this.initialized = true;
      logger.info('File manager initialized', { tempDir: this.tempDir });
    } catch (error) {
      logger.error('Failed to initialize file manager:', error);
      throw error;
    }
  }

  /**
   * Get or create session directory
   */
  async getSessionDir(sessionId) {
    if (!this.initialized) {
      await this.initialize();
    }

    if (this.sessionDirs.has(sessionId)) {
      return this.sessionDirs.get(sessionId);
    }

    try {
      ValidationFramework.validateFilePath(sessionId);

      const sessionsDir = path.join(this.tempDir, 'sessions');
      const sessionDir = path.join(sessionsDir, sessionId);

      await fs.mkdir(sessionDir, { recursive: true });

      // Cache the directory path
      this.sessionDirs.set(sessionId, sessionDir);

      logger.debug('Created session directory', { sessionId, sessionDir });
      return sessionDir;
    } catch (error) {
      logger.error('Failed to create session directory:', error);
      throw error;
    }
  }

  /**
   * Create temporary file for session
   */
  async createTempFile(sessionId, fileName, content = '', encoding = 'utf8') {
    try {
      const sessionDir = await this.getSessionDir(sessionId);
      const filePath = path.join(sessionDir, fileName);

      // Validate file path
      ValidationFramework.validateFilePath(filePath, sessionDir);

      await fs.writeFile(filePath, content, encoding);

      logger.debug('Created temp file', { sessionId, fileName, filePath });
      return filePath;
    } catch (error) {
      logger.error('Failed to create temp file:', error);
      throw error;
    }
  }

  /**
   * Write SCL code to file
   */
  async writeSclFile(sessionId, generationId, sclCode) {
    try {
      const fileName = `generation-${generationId}.scl`;
      const filePath = await this.createTempFile(sessionId, fileName, sclCode);

      logger.info('Wrote SCL file', { sessionId, generationId, filePath });
      return filePath;
    } catch (error) {
      logger.error('Failed to write SCL file:', error);
      throw error;
    }
  }

  /**
   * Write LAD XML to file
   */
  async writeLadXmlFile(sessionId, generationId, ladXml) {
    try {
      const fileName = `generation-${generationId}.xml`;
      const filePath = await this.createTempFile(sessionId, fileName, ladXml);

      logger.info('Wrote LAD XML file', { sessionId, generationId, filePath });
      return filePath;
    } catch (error) {
      logger.error('Failed to write LAD XML file:', error);
      throw error;
    }
  }

  /**
   * Write user input to file
   */
  async writeInputFile(sessionId, generationId, userInput) {
    try {
      const fileName = `generation-${generationId}-input.txt`;
      const filePath = await this.createTempFile(sessionId, fileName, userInput);

      logger.info('Wrote input file', { sessionId, generationId, filePath });
      return filePath;
    } catch (error) {
      logger.error('Failed to write input file:', error);
      throw error;
    }
  }

  /**
   * Write import result to file
   */
  async writeImportResultFile(sessionId, generationId, importResult) {
    try {
      const fileName = `generation-${generationId}-import.json`;
      const content = JSON.stringify(importResult, null, 2);
      const filePath = await this.createTempFile(sessionId, fileName, content);

      logger.info('Wrote import result file', { sessionId, generationId, filePath });
      return filePath;
    } catch (error) {
      logger.error('Failed to write import result file:', error);
      throw error;
    }
  }

  /**
   * Read file content
   */
  async readFile(filePath, encoding = 'utf8') {
    try {
      ValidationFramework.validateFilePath(filePath, this.tempDir);

      const content = await fs.readFile(filePath, encoding);

      logger.debug('Read file', { filePath, size: content.length });
      return content;
    } catch (error) {
      logger.error('Failed to read file:', error);
      throw error;
    }
  }

  /**
   * Get file information
   */
  async getFileInfo(filePath) {
    try {
      ValidationFramework.validateFilePath(filePath, this.tempDir);

      const stats = await fs.stat(filePath);
      const parsedPath = path.parse(filePath);

      return {
        path: filePath,
        name: parsedPath.base,
        extension: parsedPath.ext,
        size: stats.size,
        createdAt: stats.birthtime || stats.ctime,
        modifiedAt: stats.mtime,
        isDirectory: stats.isDirectory(),
        isFile: stats.isFile()
      };
    } catch (error) {
      logger.error('Failed to get file info:', error);
      throw error;
    }
  }

  /**
   * List files in session directory
   */
  async listSessionFiles(sessionId) {
    try {
      const sessionDir = await this.getSessionDir(sessionId);
      const files = await fs.readdir(sessionDir, { withFileTypes: true });

      const fileList = [];
      for (const file of files) {
        if (file.isFile()) {
          const filePath = path.join(sessionDir, file.name);
          const fileInfo = await this.getFileInfo(filePath);
          fileList.push(fileInfo);
        }
      }

      // Sort by modification time (newest first)
      fileList.sort((a, b) => b.modifiedAt - a.modifiedAt);

      logger.debug('Listed session files', { sessionId, count: fileList.length });
      return fileList;
    } catch (error) {
      logger.error('Failed to list session files:', error);
      throw error;
    }
  }

  /**
   * Delete specific file
   */
  async deleteFile(filePath) {
    try {
      ValidationFramework.validateFilePath(filePath, this.tempDir);

      await fs.unlink(filePath);

      logger.debug('Deleted file', { filePath });
    } catch (error) {
      logger.error('Failed to delete file:', error);
      throw error;
    }
  }

  /**
   * Clean up session directory
   */
  async cleanupSession(sessionId) {
    try {
      const sessionDir = await this.getSessionDir(sessionId);
      const files = await fs.readdir(sessionDir);

      for (const file of files) {
        const filePath = path.join(sessionDir, file);
        await fs.unlink(filePath);
      }

      // Remove from cache
      this.sessionDirs.delete(sessionId);

      logger.info('Cleaned up session', { sessionId, filesDeleted: files.length });
    } catch (error) {
      logger.error('Failed to cleanup session:', error);
      throw error;
    }
  }

  /**
   * Clean up all temporary files older than specified age
   */
  async cleanupOldFiles(maxAgeHours = 24) {
    try {
      if (!this.initialized) {
        await this.initialize();
      }

      const sessionsDir = path.join(this.tempDir, 'sessions');
      const maxAge = maxAgeHours * 60 * 60 * 1000; // Convert to milliseconds
      const now = Date.now();
      let totalDeleted = 0;

      // Get all session directories
      const sessionDirs = await fs.readdir(sessionsDir, { withFileTypes: true });

      for (const sessionDir of sessionDirs) {
        if (sessionDir.isDirectory()) {
          const sessionPath = path.join(sessionsDir, sessionDir.name);
          const files = await fs.readdir(sessionPath);

          for (const file of files) {
            const filePath = path.join(sessionPath, file);
            const stats = await fs.stat(filePath);

            // Delete files older than maxAge
            if (now - stats.mtime.getTime() > maxAge) {
              await fs.unlink(filePath);
              totalDeleted++;
            }
          }

          // If session directory is empty, remove it
          const remainingFiles = await fs.readdir(sessionPath);
          if (remainingFiles.length === 0) {
            await fs.rmdir(sessionPath);
            this.sessionDirs.delete(sessionDir.name);
          }
        }
      }

      logger.info('Cleaned up old files', {
        totalDeleted,
        maxAgeHours: maxAgeHours
      });

      return totalDeleted;
    } catch (error) {
      logger.error('Failed to cleanup old files:', error);
      throw error;
    }
  }

  /**
   * Get temporary file path without creating file
   */
  getTempPath(sessionId, fileName) {
    const sessionDir = path.join(this.tempDir, 'sessions', sessionId);
    return path.join(sessionDir, fileName);
  }

  /**
   * Check if file exists
   */
  async fileExists(filePath) {
    try {
      ValidationFramework.validateFilePath(filePath, this.tempDir);
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Get total size of session files
   */
  async getSessionSize(sessionId) {
    try {
      const files = await this.listSessionFiles(sessionId);
      return files.reduce((total, file) => total + file.size, 0);
    } catch (error) {
      logger.error('Failed to get session size:', error);
      return 0;
    }
  }

  /**
   * Validate file size against limits
   */
  validateFileSize(fileSize, fileType = 'general') {
    const limits = {
      scl: PERFORMANCE.MAX_SCL_CODE_SIZE,
      lad: PERFORMANCE.MAX_LAD_XML_SIZE,
      input: PERFORMANCE.MAX_USER_INPUT_SIZE,
      general: 10 * 1024 * 1024 // 10MB default
    };

    const limit = limits[fileType] || limits.general;

    if (fileSize > limit) {
      throw new Error(`File size ${fileSize} exceeds limit of ${limit} bytes`);
    }

    return true;
  }

  /**
   * Export session files to archive
   */
  async exportSession(sessionId, exportPath) {
    // This would typically use a library like archiver or jszip
    // For now, we'll implement a basic copy operation
    try {
      const sessionDir = await this.getSessionDir(sessionId);
      const files = await fs.readdir(sessionDir);

      // Ensure export directory exists
      await fs.mkdir(exportPath, { recursive: true });

      for (const file of files) {
        const srcPath = path.join(sessionDir, file);
        const destPath = path.join(exportPath, file);
        await fs.copyFile(srcPath, destPath);
      }

      logger.info('Exported session files', { sessionId, exportPath, fileCount: files.length });
      return files.length;
    } catch (error) {
      logger.error('Failed to export session:', error);
      throw error;
    }
  }
}

// Export singleton instance
module.exports = new FileManager();