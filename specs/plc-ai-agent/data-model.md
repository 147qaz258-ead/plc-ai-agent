# Data Model: PLC AI Agent

## Core Entities

### Session
Represents a user work session containing inputs and generated code.

```typescript
interface Session {
  id: string;                    // UUID
  name: string;                  // User-defined session name
  description?: string;          // Session description
  createdAt: Date;               // Creation timestamp
  updatedAt: Date;               // Last modification timestamp
  generations: CodeGeneration[]; // All code generations in session
  settings: SessionSettings;     // Session-specific settings
}
```

### CodeGeneration
Represents a single code generation from natural language.

```typescript
interface CodeGeneration {
  id: string;              // UUID
  sessionId: string;       // Parent session ID
  userInput: string;       // Natural language input
  sclCode: string;         // Generated SCL code
  ladXml?: string;         // Converted LAD XML (optional)
  importResult?: ImportResult; // TIA import result (optional)
  timestamp: Date;         // Generation timestamp
  status: GenerationStatus; // Processing status
  error?: string;          // Error message if failed
}
```

### ImportResult
Represents the result of importing code into TIA Portal.

```typescript
interface ImportResult {
  success: boolean;        // Import success flag
  projectId?: string;      // TIA project ID
  blockName?: string;      // Imported block name
  compileSuccess?: boolean; // Compilation result
  error?: string;          // Import error message
  timestamp: Date;         // Import timestamp
}
```

### SessionSettings
Configuration for a session.

```typescript
interface SessionSettings {
  aiProvider: string;      // AI provider name
  tiaversion: string;      // Target TIA Portal version
  outputFormat: 'scl' | 'lad'; // Preferred output format
  autoImport: boolean;     // Auto-import to TIA flag
  validateBeforeImport: boolean; // Validation flag
}
```

## Enums

### GenerationStatus
```typescript
enum GenerationStatus {
  PENDING = 'pending',     // Waiting for AI response
  GENERATING = 'generating', // AI processing
  VALIDATING = 'validating', // SCL validation
  CONVERTING = 'converting', // SCL to LAD conversion
  IMPORTING = 'importing', // TIA import in progress
  COMPLETED = 'completed', // Successfully completed
  FAILED = 'failed'        // Failed with error
}
```

## Database Schema (SQLite)

### Sessions Table
```sql
CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  settings TEXT NOT NULL -- JSON string
);
```

### Generations Table
```sql
CREATE TABLE generations (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  user_input TEXT NOT NULL,
  scl_code TEXT,
  lad_xml TEXT,
  import_result TEXT, -- JSON string
  timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
  status TEXT NOT NULL,
  error TEXT,
  FOREIGN KEY (session_id) REFERENCES sessions(id)
);
```

## File System Structure

### Temporary Files
```
temp/
├── sessions/
│   ├── {sessionId}/
│   │   ├── input.txt          # User input
│   │   ├── generated.scl      # Generated SCL
│   │   ├── converted.xml      # LAD XML
│   │   └── import_result.json # Import metadata
└── logs/
    ├── app.log               # Application logs
    └── debug.log             # Debug information
```

### Configuration Files
```
config/
├── app.json                 # Application settings
├── ai_providers.json        # AI provider configurations
└── tia_versions.json        # Supported TIA versions
```

## API Contracts

### Internal IPC Messages
```typescript
// From Renderer to Main
interface GenerateCodeRequest {
  sessionId: string;
  userInput: string;
  settings: SessionSettings;
}

interface GenerateCodeResponse {
  generationId: string;
  status: GenerationStatus;
  sclCode?: string;
  error?: string;
}

interface ImportToTiaRequest {
  generationId: string;
  projectPath?: string;
}

interface ImportToTiaResponse {
  result: ImportResult;
}
```

### C# Helper CLI Interface
```typescript
interface TiaCommand {
  command: 'create-project' | 'open-project' | 'import-block' | 'compile' | 'save';
  parameters: Record<string, any>;
}

interface TiaResponse {
  success: boolean;
  data?: any;
  error?: string;
}
```

## Data Flow

### Code Generation Flow
1. User enters natural language in UI
2. Renderer sends GenerateCodeRequest to Main process
3. Main process creates CodeGeneration record
4. AI service generates SCL code
5. SCL validator checks syntax
6. If requested, SCL converter creates LAD XML
7. Results stored in database and temporary files
8. UI updated with generation results

### TIA Import Flow
1. User clicks import button
2. Main process calls C# helper with file paths
3. C# helper opens/creates TIA project
4. Imports SCL/LAD blocks using Openness API
5. Compiles project and reports results
6. ImportResult stored in database
7. UI updated with import status

## Validation Rules

### Session Validation
- Session name required (min 3 chars)
- Settings must include valid AI provider
- TIA version must be supported

### Generation Validation
- User input required (min 10 chars)
- Generated SCL must pass syntax validation
- LAD XML must follow Siemens schema
- File paths must be within temp directory

### Import Validation
- TIA project path must exist (if provided)
- Block names must follow TIA naming conventions
- Import files must be accessible
- User must have TIA Portal installed