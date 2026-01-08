# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

PLC AI Agent is an Electron desktop application that converts natural language descriptions into Siemens PLC SCL (Structured Control Language) code, with TIA Portal integration. The application features AI-powered code generation, SCL-to-LAD conversion, and direct import into TIA Portal projects.

## Development Commands

### Core Development
- `npm run dev` - Start development with hot reload for both main and renderer processes
- `npm run dev:main` - Development mode for main process only
- `npm run dev:renderer` - Development mode for renderer process only (webpack dev server on port 3000)

### Building and Packaging
- `npm run build` - Build both main and renderer processes for production
- `npm run build:renderer` - Build renderer process only
- `npm run build:main` - Build main process only
- `npm run package` - Package application for current platform
- `npm run package:win` - Package for Windows
- `npm run package:linux` - Package for Linux
- `npm run package:mac` - Package for macOS
- `npm run dist` - Build and package for distribution

### Code Quality
- `npm run lint` - Run ESLint on all source files
- `npm run lint:fix` - Run ESLint with auto-fix
- `npm run format` - Format code with Prettier
- `npm run format:check` - Check code formatting

### Testing
- `npm test` - Run Jest tests
- `npm run test:watch` - Run tests in watch mode
- `npm run test:coverage` - Run tests with coverage report

### Maintenance
- `npm run clean` - Remove build artifacts and coverage reports
- `npm run clean:deps` - Remove and reinstall dependencies
- `npm run rebuild:deps` - Full dependency rebuild including native modules

## Architecture Overview

### Electron Process Architecture
- **Main Process** (`src/main/`): Node.js backend handling system operations, AI services, database, and file management
- **Renderer Process** (`src/renderer/`): Browser-based UI with Monaco Editor for SCL code editing
- **IPC Bridge** (`src/main/preload.js`): Secure communication layer using contextBridge

### Service Layer (`src/services/`)
- **AIService**: Central AI orchestration with factory pattern for multiple providers
- **SessionService**: Manages user sessions and code generation history
- **DatabaseService**: SQLite persistence for sessions and generations
- **FileManager**: File operations and temporary file management
- **SCLValidator**: SCL code validation and syntax checking

### AI Provider System (`src/services/ai-providers/`)
- Factory pattern implementation supporting OpenAI, Azure OpenAI, Gemini, GLM, and Local providers
- Extensible design for adding new AI providers
- Centralized configuration and error handling

### UI Components (`src/renderer/components/`)
- **CodeEditor**: Monaco Editor with custom SCL syntax highlighting and validation
- **InputPanel**: Natural language input with templates and validation
- **ProgressIndicator**: Real-time generation progress with status updates

### Native Integration (`src/native/TiaHelper/`)
- C#/.NET 6.0 helper for TIA Portal Openness API integration
- Handles project creation, block import, and compilation
- Packaged as extra resource in Electron build

## Key Technical Details

### Security Architecture
- Context Bridge isolation between renderer and main processes
- Content Security Policy prevents inline scripts
- Node integration disabled in renderer for security
- No AI API keys stored in clear text

### Database Schema
- SQLite with proper indexing and foreign key constraints
- Session-based storage with generation history
- Automatic cleanup of temporary files

### Build Configuration
- Webpack for renderer process bundling
- ESLint with strict rules for code quality
- Prettier for consistent code formatting
- Electron Builder for cross-platform packaging

### Performance Requirements
- Code generation: <3 seconds
- LAD conversion: <5 seconds
- TIA import: <10 seconds
- Memory usage: <100MB
- Application startup: <5 seconds

## Development Guidelines

### Code Style
- ESLint configuration enforces consistent style
- Single quotes for strings, trailing commas for multiline
- 2-space indentation, 120-character line limit
- No var declarations, prefer const/let
- Arrow functions preferred over function expressions

### File Organization
- Keep main process code in `src/main/`
- UI components in `src/renderer/components/`
- Business logic in `src/services/`
- Shared utilities in `src/shared/`
- Type definitions in `src/shared/types.js`

### Testing Strategy
- Jest for unit testing with coverage requirements
- Test files in `tests/` directory
- Mock external dependencies (AI providers, TIA Portal)
- Coverage targets for critical code paths

### AI Provider Development
- Extend `BaseProvider` class for new providers
- Implement required methods: generateCode(), validateConfig()
- Add provider to factory registry in `src/services/ai-providers/index.js`
- Update configuration schema and validation

### TIA Portal Integration
- Native helper runs as separate process
- CLI interface for project operations
- Error handling and progress reporting
- Compatibility with TIA Portal v17+

## Common Development Tasks

### Adding New AI Provider
1. Create new provider class extending `BaseProvider`
2. Implement required methods and error handling
3. Add to provider factory and configuration schema
4. Update tests and documentation

### Extending SCL Language Support
1. Modify Monaco Editor language configuration
2. Update syntax highlighting rules
3. Extend validation rules in `SCLValidator`
4. Test with various SCL constructs

### Adding New UI Components
1. Create component in `src/renderer/components/`
2. Follow existing patterns for IPC communication
3. Update renderer entry point if needed
4. Add responsive design considerations

### Database Schema Changes
1. Create migration scripts in `src/services/database/`
2. Update DatabaseService with new schema
3. Handle backward compatibility
4. Update test fixtures and documentation