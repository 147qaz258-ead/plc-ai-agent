const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs').promises;
const { app } = require('electron');
const logger = require('../shared/logger');

class Database {
  constructor() {
    this.db = null;
    this.dbPath = null;
  }

  /**
   * Initialize database connection and create tables
   */
  async initialize() {
    try {
      // Get user data directory
      const userDataPath = app.getPath('userData');
      const dbDir = path.join(userDataPath, 'database');

      // Ensure database directory exists
      await fs.mkdir(dbDir, { recursive: true });

      this.dbPath = path.join(dbDir, 'plc-ai-agent.db');

      logger.info(`Initializing database at: ${this.dbPath}`);

      // Connect to database
      this.db = new sqlite3.Database(this.dbPath, (err) => {
        if (err) {
          logger.error('Error opening database:', err);
          throw err;
        }
        logger.info('Connected to SQLite database');
      });

      // Create tables
      await this.createTables();

      return this.db;
    } catch (error) {
      logger.error('Failed to initialize database:', error);
      throw error;
    }
  }

  /**
   * Create database tables
   */
  async createTables() {
    return new Promise((resolve, reject) => {
      // Sessions table
      const createSessionsTable = `
        CREATE TABLE IF NOT EXISTS sessions (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          description TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          settings TEXT NOT NULL
        )
      `;

      // Generations table
      const createGenerationsTable = `
        CREATE TABLE IF NOT EXISTS generations (
          id TEXT PRIMARY KEY,
          session_id TEXT NOT NULL,
          user_input TEXT NOT NULL,
          scl_code TEXT,
          lad_xml TEXT,
          import_result TEXT,
          timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
          status TEXT NOT NULL,
          error TEXT,
          FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
        )
      `;

      // Create indexes for better performance
      const createIndexes = [
        'CREATE INDEX IF NOT EXISTS idx_sessions_updated_at ON sessions(updated_at)',
        'CREATE INDEX IF NOT EXISTS idx_generations_session_id ON generations(session_id)',
        'CREATE INDEX IF NOT EXISTS idx_generations_timestamp ON generations(timestamp)',
        'CREATE INDEX IF NOT EXISTS idx_generations_status ON generations(status)'
      ];

      this.db.serialize(() => {
        // Create tables
        this.db.run(createSessionsTable, (err) => {
          if (err) {
            logger.error('Error creating sessions table:', err);
            return reject(err);
          }
          logger.info('Sessions table created or already exists');
        });

        this.db.run(createGenerationsTable, (err) => {
          if (err) {
            logger.error('Error creating generations table:', err);
            return reject(err);
          }
          logger.info('Generations table created or already exists');
        });

        // Create indexes
        createIndexes.forEach((indexSql, index) => {
          this.db.run(indexSql, (err) => {
            if (err) {
              logger.error(`Error creating index ${index}:`, err);
            } else {
              logger.info(`Index ${index} created or already exists`);
            }
          });
        });

        // Enable foreign keys
        this.db.run('PRAGMA foreign_keys = ON', (err) => {
          if (err) {
            logger.error('Error enabling foreign keys:', err);
            return reject(err);
          }
          logger.info('Foreign keys enabled');
          resolve();
        });
      });
    });
  }

  /**
   * Get database instance
   */
  getDatabase() {
    if (!this.db) {
      throw new Error('Database not initialized. Call initialize() first.');
    }
    return this.db;
  }

  /**
   * Close database connection
   */
  async close() {
    return new Promise((resolve, reject) => {
      if (this.db) {
        this.db.close((err) => {
          if (err) {
            logger.error('Error closing database:', err);
            return reject(err);
          }
          logger.info('Database connection closed');
          this.db = null;
          resolve();
        });
      } else {
        resolve();
      }
    });
  }

  /**
   * Run a query and return results
   */
  async run(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.run(sql, params, function(err) {
        if (err) {
          logger.error('Database run error:', err);
          return reject(err);
        }
        resolve({ id: this.lastID, changes: this.changes });
      });
    });
  }

  /**
   * Get a single row from query
   */
  async get(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.get(sql, params, (err, row) => {
        if (err) {
          logger.error('Database get error:', err);
          return reject(err);
        }
        resolve(row);
      });
    });
  }

  /**
   * Get all rows from query
   */
  async all(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.all(sql, params, (err, rows) => {
        if (err) {
          logger.error('Database all error:', err);
          return reject(err);
        }
        resolve(rows);
      });
    });
  }

  /**
   * Begin transaction
   */
  async beginTransaction() {
    await this.run('BEGIN TRANSACTION');
  }

  /**
   * Commit transaction
   */
  async commit() {
    await this.run('COMMIT');
  }

  /**
   * Rollback transaction
   */
  async rollback() {
    await this.run('ROLLBACK');
  }
}

// Export singleton instance
module.exports = new Database();