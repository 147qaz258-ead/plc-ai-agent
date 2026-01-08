# IPC Interfaces: Electron Renderer ↔ Main Process

## Message Types

### Code Generation

#### generate-code
**From**: Renderer → Main
**Purpose**: Request SCL code generation from natural language

```typescript
interface GenerateCodeMessage {
  type: 'generate-code';
  payload: {
    sessionId: string;
    userInput: string;
    settings: {
      aiProvider: string;
      outputFormat: 'scl' | 'lad';
      autoImport?: boolean;
    };
  };
}

interface GenerateCodeResponse {
  type: 'generate-code-response';
  payload: {
    generationId: string;
    status: 'pending' | 'generating' | 'completed' | 'failed';
    sclCode?: string;
    ladXml?: string;
    error?: string;
    timestamp: number;
  };
}
```

#### generation-progress
**From**: Main → Renderer
**Purpose**: Real-time progress updates during generation

```typescript
interface GenerationProgressMessage {
  type: 'generation-progress';
  payload: {
    generationId: string;
    stage: 'ai-processing' | 'validation' | 'conversion' | 'import';
    progress: number; // 0-100
    message: string;
  };
}
```

### TIA Integration

#### import-to-tia
**From**: Renderer → Main
**Purpose**: Import generated code into TIA Portal

```typescript
interface ImportToTiaMessage {
  type: 'import-to-tia';
  payload: {
    generationId: string;
    projectPath?: string; // Optional, creates new if not provided
    blockName?: string; // Optional, auto-generates if not provided
  };
}

interface ImportToTiaResponse {
  type: 'import-to-tia-response';
  payload: {
    success: boolean;
    projectId?: string;
    blockName?: string;
    compileResult?: 'success' | 'warnings' | 'errors';
    warnings?: string[];
    errors?: string[];
    error?: string;
  };
}
```

### Session Management

#### create-session
**From**: Renderer → Main
**Purpose**: Create new work session

```typescript
interface CreateSessionMessage {
  type: 'create-session';
  payload: {
    name: string;
    description?: string;
  };
}

interface CreateSessionResponse {
  type: 'create-session-response';
  payload: {
    sessionId: string;
    session: Session;
  };
}
```

#### load-session
**From**: Renderer → Main
**Purpose**: Load existing session

```typescript
interface LoadSessionMessage {
  type: 'load-session';
  payload: {
    sessionId: string;
  };
}

interface LoadSessionResponse {
  type: 'load-session-response';
  payload: {
    session: Session;
    generations: CodeGeneration[];
  };
}
```

#### list-sessions
**From**: Renderer → Main
**Purpose**: Get all available sessions

```typescript
interface ListSessionsMessage {
  type: 'list-sessions';
  payload: {};
}

interface ListSessionsResponse {
  type: 'list-sessions-response';
  payload: {
    sessions: Session[];
  };
}
```

### Application State

#### app-status
**From**: Main → Renderer
**Purpose**: Application status updates

```typescript
interface AppStatusMessage {
  type: 'app-status';
  payload: {
    tiaInstalled: boolean;
    tiaVersion?: string;
    aiConnected: boolean;
    currentSession?: string;
  };
}
```

## Error Handling

### Error Message Format
```typescript
interface ErrorMessage {
  type: 'error';
  payload: {
    code: string; // Error code
    message: string; // User-friendly message
    details?: any; // Technical details
    timestamp: number;
  };
}
```

### Error Codes
- `AI_SERVICE_ERROR`: AI model processing failed
- `TIA_NOT_FOUND`: TIA Portal not installed
- `TIA_CONNECTION_ERROR`: Cannot connect to TIA Portal
- `INVALID_SCL`: Generated SCL has syntax errors
- `IMPORT_FAILED`: TIA import operation failed
- `SESSION_ERROR`: Session management error
- `FILE_SYSTEM_ERROR`: File system access error

## Message Validation

### Validation Rules
- All messages must include valid `type` field
- Payload structure must match interface
- Session IDs must be valid UUIDs
- File paths must be within temp directory
- User input must be 10-5000 characters

### Security Considerations
- No file paths outside temp directory
- No direct system commands
- Input sanitization for all user data
- Rate limiting for AI requests

## Performance Requirements

### Response Times
- IPC messages: <10ms
- Code generation acknowledgment: <500ms
- Progress updates: Every 100ms during processing
- Session operations: <100ms

### Memory Limits
- Message payload: <1MB
- Code generation results: <100KB
- Session data: <10KB per session