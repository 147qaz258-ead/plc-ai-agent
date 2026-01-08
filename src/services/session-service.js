const { v4: uuidv4 } = require('uuid');
const database = require('./database');
const logger = require('../shared/logger');
const { ValidationFramework } = require('../shared/validation');
const { DEFAULTS, GENERATION_STATUS } = require('../shared/constants');

/**
 * 会话服务类
 * 管理用户会话和代码生成历史记录
 */
class SessionService {
  constructor() {
    this.initialized = false;    // 初始化状态标志
  }

  /**
   * 初始化会话服务
   */
  async initialize() {
    if (this.initialized) return;

    try {
      // 确保数据库可用
      if (!database.getDatabase()) {
        throw new Error('Database not initialized');
      }

      this.initialized = true;
      logger.info('Session service initialized');
    } catch (error) {
      logger.error('Failed to initialize session service:', error);
      throw error;
    }
  }

  /**
   * Create a new session
   */
  async createSession(sessionData) {
    try {
      if (!this.initialized) {
        await this.initialize();
      }

      // Validate session data
      const session = {
        id: uuidv4(),
        name: sessionData.name || DEFAULTS.SESSION.NAME,
        description: sessionData.description || DEFAULTS.SESSION.DESCRIPTION,
        createdAt: new Date(),
        updatedAt: new Date(),
        settings: {
          aiProvider: sessionData.aiProvider || DEFAULTS.SESSION.AI_PROVIDER,
          tiaVersion: sessionData.tiaVersion || DEFAULTS.SESSION.TIA_VERSION,
          outputFormat: sessionData.outputFormat || DEFAULTS.SESSION.OUTPUT_FORMAT,
          autoImport: sessionData.autoImport || DEFAULTS.SESSION.AUTO_IMPORT,
          validateBeforeImport: sessionData.validateBeforeImport || DEFAULTS.SESSION.VALIDATE_BEFORE_IMPORT,
          ...sessionData.settings
        }
      };

      ValidationFramework.validateSession(session);

      // Insert into database
      await database.run(
        `INSERT INTO sessions (id, name, description, created_at, updated_at, settings)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          session.id,
          session.name,
          session.description,
          session.createdAt.toISOString(),
          session.updatedAt.toISOString(),
          JSON.stringify(session.settings)
        ]
      );

      logger.info('Session created', { sessionId: session.id, name: session.name });
      return session;
    } catch (error) {
      logger.error('Failed to create session:', error);
      throw error;
    }
  }

  /**
   * Get session by ID
   */
  async getSession(sessionId) {
    try {
      if (!this.initialized) {
        await this.initialize();
      }

      const row = await database.get(
        `SELECT id, name, description, created_at, updated_at, settings
         FROM sessions WHERE id = ?`,
        [sessionId]
      );

      if (!row) {
        throw new Error(`Session not found: ${sessionId}`);
      }

      const session = {
        id: row.id,
        name: row.name,
        description: row.description,
        createdAt: new Date(row.created_at),
        updatedAt: new Date(row.updated_at),
        settings: JSON.parse(row.settings)
      };

      logger.debug('Session retrieved', { sessionId: session.id });
      return session;
    } catch (error) {
      logger.error('Failed to get session:', error);
      throw error;
    }
  }

  /**
   * Update session
   */
  async updateSession(sessionId, updates) {
    try {
      if (!this.initialized) {
        await this.initialize();
      }

      // Get existing session
      const existingSession = await this.getSession(sessionId);

      // Merge updates
      const updatedSession = {
        ...existingSession,
        ...updates,
        updatedAt: new Date()
      };

      // Validate updated session
      ValidationFramework.validateSession(updatedSession);

      // Update database
      await database.run(
        `UPDATE sessions
         SET name = ?, description = ?, updated_at = ?, settings = ?
         WHERE id = ?`,
        [
          updatedSession.name,
          updatedSession.description,
          updatedSession.updatedAt.toISOString(),
          JSON.stringify(updatedSession.settings),
          sessionId
        ]
      );

      logger.info('Session updated', { sessionId: sessionId, updates: Object.keys(updates) });
      return updatedSession;
    } catch (error) {
      logger.error('Failed to update session:', error);
      throw error;
    }
  }

  /**
   * Delete session
   */
  async deleteSession(sessionId) {
    try {
      if (!this.initialized) {
        await this.initialize();
      }

      // Start transaction
      await database.beginTransaction();

      // Delete generations first (foreign key constraint)
      await database.run(
        `DELETE FROM generations WHERE session_id = ?`,
        [sessionId]
      );

      // Delete session
      await database.run(
        `DELETE FROM sessions WHERE id = ?`,
        [sessionId]
      );

      // Commit transaction
      await database.commit();

      logger.info('Session deleted', { sessionId });
    } catch (error) {
      await database.rollback();
      logger.error('Failed to delete session:', error);
      throw error;
    }
  }

  /**
   * List all sessions
   */
  async listSessions(options = {}) {
    try {
      if (!this.initialized) {
        await this.initialize();
      }

      const limit = options.limit || 50;
      const offset = options.offset || 0;

      const rows = await database.all(
        `SELECT s.id, s.name, s.description, s.updated_at,
                COUNT(g.id) as generation_count,
                MAX(g.status) as last_status
         FROM sessions s
         LEFT JOIN generations g ON s.id = g.session_id
         GROUP BY s.id
         ORDER BY s.updated_at DESC
         LIMIT ? OFFSET ?`,
        [limit, offset]
      );

      const sessions = rows.map(row => ({
        id: row.id,
        name: row.name,
        description: row.description,
        updatedAt: new Date(row.updated_at),
        generationCount: row.generation_count || 0,
        lastStatus: row.last_status || 'none'
      }));

      logger.debug('Sessions listed', { count: sessions.length });
      return sessions;
    } catch (error) {
      logger.error('Failed to list sessions:', error);
      throw error;
    }
  }

  /**
   * Create a new code generation
   */
  async createGeneration(sessionId, generationData) {
    try {
      if (!this.initialized) {
        await this.initialize();
      }

      // Verify session exists
      await this.getSession(sessionId);

      // Validate generation data
      const generation = {
        id: uuidv4(),
        sessionId: sessionId,
        userInput: generationData.userInput,
        sclCode: generationData.sclCode || null,
        ladXml: generationData.ladXml || null,
        timestamp: new Date(),
        status: generationData.status || GENERATION_STATUS.PENDING,
        error: generationData.error || null
      };

      ValidationFramework.validateGeneration(generation);

      // Insert into database
      await database.run(
        `INSERT INTO generations
         (id, session_id, user_input, scl_code, lad_xml, timestamp, status, error)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          generation.id,
          generation.sessionId,
          generation.userInput,
          generation.sclCode,
          generation.ladXml,
          generation.timestamp.toISOString(),
          generation.status,
          generation.error
        ]
      );

      // Update session's updated timestamp
      await this.updateSession(sessionId, { updatedAt: new Date() });

      logger.info('Generation created', {
        generationId: generation.id,
        sessionId: sessionId,
        status: generation.status
      });

      return generation;
    } catch (error) {
      logger.error('Failed to create generation:', error);
      throw error;
    }
  }

  /**
   * Get generation by ID
   */
  async getGeneration(generationId) {
    try {
      if (!this.initialized) {
        await this.initialize();
      }

      const row = await database.get(
        `SELECT id, session_id, user_input, scl_code, lad_xml, timestamp, status, error,
               COALESCE(import_result, '{}') as import_result
         FROM generations WHERE id = ?`,
        [generationId]
      );

      if (!row) {
        throw new Error(`Generation not found: ${generationId}`);
      }

      const generation = {
        id: row.id,
        sessionId: row.session_id,
        userInput: row.user_input,
        sclCode: row.scl_code,
        ladXml: row.lad_xml,
        timestamp: new Date(row.timestamp),
        status: row.status,
        error: row.error,
        importResult: JSON.parse(row.import_result)
      };

      logger.debug('Generation retrieved', { generationId: generation.id });
      return generation;
    } catch (error) {
      logger.error('Failed to get generation:', error);
      throw error;
    }
  }

  /**
   * Update generation
   */
  async updateGeneration(generationId, updates) {
    try {
      if (!this.initialized) {
        await this.initialize();
      }

      // Get existing generation
      const existingGeneration = await this.getGeneration(generationId);

      // Merge updates
      const updatedGeneration = {
        ...existingGeneration,
        ...updates,
        status: updates.status || existingGeneration.status
      };

      // Validate updated generation
      ValidationFramework.validateGeneration(updatedGeneration);

      // Update database
      await database.run(
        `UPDATE generations
         SET scl_code = ?, lad_xml = ?, status = ?, error = ?, import_result = ?
         WHERE id = ?`,
        [
          updatedGeneration.sclCode,
          updatedGeneration.ladXml,
          updatedGeneration.status,
          updatedGeneration.error,
          JSON.stringify(updatedGeneration.importResult || {}),
          generationId
        ]
      );

      logger.info('Generation updated', {
        generationId: generationId,
        updates: Object.keys(updates)
      });

      return updatedGeneration;
    } catch (error) {
      logger.error('Failed to update generation:', error);
      throw error;
    }
  }

  /**
   * List generations for a session
   */
  async listGenerations(sessionId, options = {}) {
    try {
      if (!this.initialized) {
        await this.initialize();
      }

      const limit = options.limit || 20;
      const offset = options.offset || 0;

      const rows = await database.all(
        `SELECT id, user_input, timestamp, status, error
         FROM generations
         WHERE session_id = ?
         ORDER BY timestamp DESC
         LIMIT ? OFFSET ?`,
        [sessionId, limit, offset]
      );

      const generations = rows.map(row => ({
        id: row.id,
        sessionId: sessionId,
        userInput: row.user_input,
        timestamp: new Date(row.timestamp),
        status: row.status,
        error: row.error
      }));

      logger.debug('Generations listed', {
        sessionId: sessionId,
        count: generations.length
      });

      return generations;
    } catch (error) {
      logger.error('Failed to list generations:', error);
      throw error;
    }
  }

  /**
   * Delete generation
   */
  async deleteGeneration(generationId) {
    try {
      if (!this.initialized) {
        await this.initialize();
      }

      await database.run(
        `DELETE FROM generations WHERE id = ?`,
        [generationId]
      );

      logger.info('Generation deleted', { generationId });
    } catch (error) {
      logger.error('Failed to delete generation:', error);
      throw error;
    }
  }

  /**
   * Get session with all generations
   */
  async getSessionWithGenerations(sessionId) {
    try {
      const session = await this.getSession(sessionId);
      const generations = await this.listGenerations(sessionId);

      return {
        ...session,
        generations
      };
    } catch (error) {
      logger.error('Failed to get session with generations:', error);
      throw error;
    }
  }

  /**
   * Search sessions
   */
  async searchSessions(query, options = {}) {
    try {
      if (!this.initialized) {
        await this.initialize();
      }

      const limit = options.limit || 20;
      const searchTerm = `%${query}%`;

      const rows = await database.all(
        `SELECT id, name, description, updated_at,
                COUNT(g.id) as generation_count
         FROM sessions s
         LEFT JOIN generations g ON s.id = g.session_id
         WHERE s.name LIKE ? OR s.description LIKE ?
         GROUP BY s.id
         ORDER BY s.updated_at DESC
         LIMIT ?`,
        [searchTerm, searchTerm, limit]
      );

      const sessions = rows.map(row => ({
        id: row.id,
        name: row.name,
        description: row.description,
        updatedAt: new Date(row.updated_at),
        generationCount: row.generation_count || 0
      }));

      logger.debug('Sessions searched', { query, count: sessions.length });
      return sessions;
    } catch (error) {
      logger.error('Failed to search sessions:', error);
      throw error;
    }
  }

  /**
   * Get session statistics
   */
  async getSessionStats(sessionId) {
    try {
      const stats = await database.get(
        `SELECT
           COUNT(*) as total_generations,
           COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_generations,
           COUNT(CASE WHEN status = 'failed' THEN 1 END) as failed_generations,
           MIN(timestamp) as first_generation,
           MAX(timestamp) as last_generation
         FROM generations
         WHERE session_id = ?`,
        [sessionId]
      );

      logger.debug('Session stats retrieved', { sessionId });
      return stats;
    } catch (error) {
      logger.error('Failed to get session stats:', error);
      throw error;
    }
  }

  /**
   * Clean up old sessions
   */
  async cleanupOldSessions(maxAgeDays = 30) {
    try {
      const cutoffDate = new Date(Date.now() - maxAgeDays * 24 * 60 * 60 * 1000);

      const result = await database.run(
        `DELETE FROM sessions WHERE updated_at < ?`,
        [cutoffDate.toISOString()]
      );

      logger.info('Old sessions cleaned up', {
        deletedCount: result.changes,
        cutoffDate: cutoffDate
      });

      return result.changes;
    } catch (error) {
      logger.error('Failed to cleanup old sessions:', error);
      throw error;
    }
  }
}

// Export singleton instance
module.exports = new SessionService();