# Implementation Plan: PLC AI Agent

**Branch**: `feature/plc-ai-agent` | **Date**: 2025-11-20 | **Spec**: N/A
**Input**: Natural language to Siemens PLC code generation requirements

## Summary

Windows desktop AI Agent application that converts natural language descriptions into valid Siemens PLC SCL code, converts SCL to LAD XML format, and automatically imports into TIA Portal using Openness API. Electron-based UI with Node.js orchestration and C# helper for TIA Portal integration.

## Technical Context

**Language/Version**: Node.js 18+, Electron 25+, C# (.NET 6.0)
**Primary Dependencies**: Electron, OpenAI API (or similar), Siemens.Tia.Portal.Openness
**Storage**: File-based (temporary XML/SCL files), SQLite for project metadata
**Testing**: Jest (Node.js), NUnit (C#), Electron integration tests
**Target Platform**: Windows 10/11 (x64) with TIA Portal v17+
**Project Type**: Desktop application
**Performance Goals**: <3s code generation, <10s TIA import, <100MB memory
**Constraints**: Windows-only, requires TIA Portal installation, offline-capable code generation
**Scale/Scope**: Single user desktop app, ~50k LOC total

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### Required Compliance Gates

- [x] **Architectural Stability**: Modular design with <300 line files, <50 line functions
- [x] **API Contract Integrity**: Stable interfaces between Electron, Node.js, and C# components
- [x] **Naming Standards**: Consistent PascalCase/CamelCase across C#, camelCase across Node.js
- [x] **Modular Design**: Separate processes for UI, orchestration, and TIA integration
- [x] **Dependency Management**: Minimal external deps, pinned versions, security audited
- [x] **File Structure**: Strict separation of concerns, established directory layout
- [x] **Planning Documentation**: Complete specification and technical design
- [x] **Quality Gates**: Comprehensive testing, linting, and security scanning

### Violation Justification (if any)

| Principle | Potential Violation | Justification Required |
|------------|-------------------|----------------------|
| N/A | N/A | All principles fully compliant |

## Project Structure

### Documentation (this feature)

```text
specs/plc-ai-agent/
├── plan.md              # This file
├── research.md          # Technical research and API analysis
├── data-model.md        # Data structures and file formats
├── quickstart.md        # Setup and usage guide
├── contracts/           # Interface specifications
│   ├── electron-nodejs.md
│   ├── nodejs-csharp.md
│   └── ai-prompt-contracts.md
└── tasks.md             # Implementation tasks
```

### Source Code (repository root)

```text
src/
├── main/                    # Electron main process
│   ├── main.js             # Electron app entry point
│   ├── ipc-handlers.js     # Inter-process communication
│   └── menu.js             # Application menu
├── renderer/                # Electron renderer (UI)
│   ├── components/         # UI components
│   │   ├── code-editor.js  # Monaco-based code editor
│   │   ├── output-panel.js # Generated code display
│   │   └── status-bar.js   # Progress and status
│   ├── styles/             # CSS styles
│   └── index.html          # Main UI
├── services/                # Node.js business logic
│   ├── ai-service.js       # AI model integration
│   ├── scl-converter.js    # SCL to LAD XML conversion
│   ├── file-manager.js     # Temporary file handling
│   └── tia-connector.js    # C# helper integration
├── native/                  # C# helper application
│   ├── TiaHelper/          # .NET 6.0 console app
│   │   ├── Program.cs      # CLI entry point
│   │   ├── TiaPortal.cs    # TIA Openness wrapper
│   │   ├── ProjectManager.cs  # Project operations
│   │   └── BlockImporter.cs    # Block import logic
│   └── build/              # Compiled C# executable
└── shared/                  # Shared utilities
    ├── constants.js        # Application constants
    ├── validation.js       # Input validation
    └── logger.js           # Logging utilities

tests/
├── unit/                   # Unit tests
│   ├── ai-service.test.js
│   ├── scl-converter.test.js
│   └── file-manager.test.js
├── integration/            # Integration tests
│   ├── tia-helper.test.js
│   └── end-to-end.test.js
└── fixtures/               # Test data
    ├── sample-scl.scl
    └── expected-lad.xml

build/                      # Build outputs
├── electron/              # Packaged Electron app
├── native/                # Compiled C# helper
└── installer/             # Windows installer

docs/                      # Documentation
├── api.md                 # API documentation
├── setup.md               # Installation guide
└── troubleshooting.md     # Common issues
```

**Structure Decision**: Modular single-project structure with clear separation between Electron UI, Node.js services, and C# native helper. This maintains simplicity while enabling independent testing and maintenance of each component.

## Architecture Overview

### High-Level Architecture

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Electron UI   │◄──►│   Node.js        │◄──►│  C# Helper      │
│   (Renderer)    │ IPC │   Orchestration │ CLI │  (.NET 6.0)     │
│                 │    │                  │    │                 │
│ - Input Forms   │    │ - AI Integration │    │ - TIA Openness  │
│ - Code Display  │    │ - SCL Generation │    │ - Project Mgmt  │
│ - Status Panel  │    │ - File Handling  │    │ - Block Import  │
└─────────────────┘    └──────────────────┘    └─────────────────┘
                                │
                                ▼
                       ┌─────────────────┐
                       │   AI Model      │
                       │   (REST API)    │
                       │                 │
                       │ - SCL Generation│
                       │ - Validation    │
                       └─────────────────┘
```

### Component Interactions

1. **User Input Flow**
   - User enters natural language description in Electron UI
   - UI sends request to Node.js via IPC
   - Node.js validates input and calls AI service
   - AI service generates SCL code
   - SCL is validated and converted to LAD XML
   - C# helper imports LAD into TIA Portal
   - Status updates flow back through chain to UI

2. **Data Flow**
   - Temporary files created in user temp directory
   - SCL and LAD XML files follow Siemens schema
   - Metadata stored in SQLite for session management
   - All temporary files cleaned up after import

## Technical Specifications

### 1. Electron UI Requirements
- Framework: Electron 25+
- UI Library: Vanilla HTML/CSS/JS (lightweight)
- Code Editor: Monaco Editor (VS Code editor)
- File Size: <50MB total app size
- Memory: <100MB during operation

### 2. Node.js Service Requirements
- Runtime: Node.js 18+ LTS
- AI Integration: HTTP client for OpenAI/Azure AI
- File Processing: DOMParser for XML manipulation
- IPC: Electron IPC for main/renderer communication
- CLI Integration: child_process for C# helper

### 3. C# Helper Requirements
- Framework: .NET 6.0 (self-contained)
- Dependencies: Siemens.Tia.Portal.Openness (TIA version-specific)
- Interface: Command-line with JSON input/output
- Error Handling: Structured exception handling with error codes
- Performance: <10s for typical block import operations

### 4. Integration Points
- **AI Service**: REST API with structured prompts
- **TIA Openness**: COM automation through .NET wrapper
- **File System**: Temporary directory management
- **Error Handling**: Consistent error propagation across layers

## Development Phases

### Phase 0: Research and Validation
- Verify TIA Portal Openness API capabilities
- Test AI model SCL generation quality
- Validate SCL to LAD XML conversion requirements
- Confirm Windows deployment requirements

### Phase 1: Core Architecture
- Set up Electron application structure
- Implement Node.js service framework
- Create C# helper CLI interface
- Establish inter-component communication

### Phase 2: Feature Implementation
- AI service integration with prompt engineering
- SCL validation and conversion logic
- TIA Portal import functionality
- UI implementation with Monaco editor

### Phase 3: Integration and Testing
- End-to-end workflow testing
- Error handling and edge cases
- Performance optimization
- User acceptance testing

## Risk Mitigation

### Technical Risks
1. **TIA Openness Compatibility**: Test with multiple TIA versions
2. **AI Code Quality**: Implement validation and user review steps
3. **Windows Dependencies**: Self-contained deployment model
4. **Performance**: Asynchronous operations and progress indicators

### Operational Risks
1. **TIA Portal Not Installed**: Clear error messaging and requirements
2. **Project Conflicts**: Backup and validation before imports
3. **Network Issues**: Offline AI model options
4. **User Errors**: Comprehensive validation and undo functionality

## Success Criteria

1. **Functional**: Successfully converts simple natural language to working TIA blocks
2. **Performance**: <3s code generation, <10s TIA import
3. **Quality**: Generated SCL compiles without errors in TIA Portal
4. **Usability**: Intuitive interface for non-programmers
5. **Reliability**: <5% failure rate for standard use cases

## Constitution Compliance Summary

This plan fully adheres to all constitution principles:
- **Modular Design**: Clear separation of concerns, small focused components
- **Architectural Stability**: No unauthorized changes, follows established patterns
- **API Integrity**: Well-defined interfaces between all components
- **Naming Standards**: Consistent conventions across all languages
- **Dependency Management**: Minimal, justified dependencies with security focus
- **File Structure**: Organized layout following project guidelines
- **Quality Gates**: Comprehensive testing and validation strategy