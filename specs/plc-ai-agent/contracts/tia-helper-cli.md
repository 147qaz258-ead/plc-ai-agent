# TIA Helper CLI Specification

## Overview
Command-line interface for C# helper application that integrates with Siemens TIA Portal via Openness API.

## Command Structure

### Input Format
```bash
TiaHelper.exe <command> <json-parameters>
```

### Output Format
All responses are JSON objects with consistent structure:
```json
{
  "success": boolean,
  "data": object | null,
  "error": string | null,
  "timestamp": "ISO-8601"
}
```

## Commands

### create-project
Create a new TIA Portal project.

**Parameters**:
```json
{
  "projectPath": "string",           // Full path to project file
  "projectName": "string",           // Project name
  "plcType": "S7-1200" | "S7-1500", // PLC type
  "overwrite": "boolean"             // Overwrite existing project
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "projectId": "string",
    "projectPath": "string",
    "plcType": "string"
  },
  "error": null
}
```

### open-project
Open existing TIA Portal project.

**Parameters**:
```json
{
  "projectPath": "string"            // Full path to existing project
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "projectId": "string",
    "projectName": "string",
    "plcType": "string",
    "version": "string"
  },
  "error": null
}
```

### import-scl
Import SCL code block into current project.

**Parameters**:
```json
{
  "blockName": "string",             // Block name (FB, FC, etc.)
  "blockType": "FB" | "FC" | "OB",   // Block type
  "sclCode": "string",               // SCL source code
  "folderPath": "string"             // Target folder path in project
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "blockName": "string",
    "blockType": "string",
    "folderPath": "string",
    "importedAt": "ISO-8601"
  },
  "error": null
}
```

### import-lad
Import LAD XML block into current project.

**Parameters**:
```json
{
  "xmlFilePath": "string",           // Path to LAD XML file
  "blockName": "string",             // Block name (auto-detected if not provided)
  "folderPath": "string"             // Target folder path in project
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "blockName": "string",
    "blockType": "string",
    "xmlFilePath": "string",
    "importedAt": "ISO-8601"
  },
  "error": null
}
```

### compile-project
Compile the current TIA Portal project.

**Parameters**:
```json
{
  "compileType": "incremental" | "full"  // Type of compilation
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "compileResult": "success" | "warnings" | "errors",
    "warnings": [
      {
        "message": "string",
        "block": "string",
        "line": "number"
      }
    ],
    "errors": [
      {
        "message": "string",
        "block": "string",
        "line": "number"
      }
    ],
    "compiledAt": "ISO-8601"
  },
  "error": null
}
```

### save-project
Save the current TIA Portal project.

**Parameters**:
```json
{
  "backupExisting": "boolean"        // Create backup before saving
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "savedAt": "ISO-8601",
    "backupPath": "string | null"
  },
  "error": null
}
```

### close-project
Close current TIA Portal project.

**Parameters**:
```json
{}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "closedAt": "ISO-8601"
  },
  "error": null
}
```

### get-project-info
Get information about current project.

**Parameters**:
```json
{}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "projectId": "string",
    "projectName": "string",
    "projectPath": "string",
    "plcType": "string",
    "version": "string",
    "blocks": [
      {
        "name": "string",
        "type": "string",
        "language": "string"
      }
    ]
  },
  "error": null
}
```

## Error Handling

### Error Response Format
```json
{
  "success": false,
  "data": null,
  "error": {
    "code": "string",           // Error code
    "message": "string",        // User-friendly message
    "details": "string",        // Technical details
    "timestamp": "ISO-8601"
  }
}
```

### Error Codes
- `TIA_NOT_INSTALLED`: TIA Portal not found
- `PROJECT_NOT_FOUND`: Project file doesn't exist
- `PROJECT_ALREADY_OPEN`: Another project is currently open
- `INVALID_BLOCK_TYPE`: Unsupported block type
- `COMPILATION_FAILED`: Project compilation failed
- `IMPORT_FAILED`: Block import failed
- `PERMISSION_DENIED`: Insufficient permissions
- `UNKNOWN_ERROR`: Unexpected error

## Implementation Requirements

### Performance
- Command execution: <2 seconds for basic operations
- Compile operations: <30 seconds for typical projects
- Memory usage: <50MB during operation
- Startup time: <2 seconds

### Compatibility
- TIA Portal v17+
- Windows 10/11 x64
- .NET 6.0 Runtime
- Openness API 17.0+

### Security
- No external network connections
- Validate all input parameters
- Sanitize file paths
- No shell command execution

### Logging
- Debug logs to %TEMP%/TiaHelper/logs/
- Error logs with stack traces
- Operation audit trail
- Performance metrics

## Usage Examples

### Create and Import Workflow
```bash
# Create new project
TiaHelper.exe create-project "{\"projectPath\":\"C:\\Projects\\Test.ap17\",\"projectName\":\"TestProject\",\"plcType\":\"S7-1500\"}"

# Import SCL block
TiaHelper.exe import-scl "{\"blockName\":\"FB1_Test\",\"blockType\":\"FB\",\"sclCode\":\"FUNCTION_BLOCK FB1_Test...\",\"folderPath\":\"Program blocks\"}"

# Compile project
TiaHelper.exe compile-project "{\"compileType\":\"incremental\"}"

# Save project
TiaHelper.exe save-project "{\"backupExisting\":true}"
```

### Batch Operations
```bash
# Open existing project and import multiple blocks
TiaHelper.exe open-project "{\"projectPath\":\"C:\\Projects\\Existing.ap17\"}"
TiaHelper.exe import-scl "{\"blockName\":\"FC1_Motor\",\"blockType\":\"FC\",\"sclCode\":\"FUNCTION FC1_Motor...\"}"
TiaHelper.exe import-lad "{\"xmlFilePath\":\"C:\\Temp\\Block1.xml\"}"
TiaHelper.exe compile-project "{\"compileType\":\"full\"}"
```