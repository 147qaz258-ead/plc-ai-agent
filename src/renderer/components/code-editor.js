/**
 * Monaco Editor Component for PLC AI Agent
 */
class CodeEditor {
  constructor(container, options = {}) {
    this.container = container;
    this.options = {
      language: 'plaintext',
      theme: 'vs-dark',
      fontSize: 14,
      wordWrap: 'on',
      minimap: { enabled: false },
      lineNumbers: 'on',
      automaticLayout: true,
      scrollBeyondLastLine: false,
      tabSize: 4,
      insertSpaces: true,
      ...options
    };
    this.editor = null;
    this.initialized = false;
  }

  /**
   * Initialize the editor
   */
  async initialize() {
    try {
      if (this.initialized) return;

      // Wait for Monaco to be available
      await this.waitForMonaco();

      // Create editor instance
      this.editor = monaco.editor.create(this.container, this.options);

      // Setup custom SCL language
      this.setupSCLLanguage();

      // Setup event handlers
      this.setupEventHandlers();

      this.initialized = true;
      console.log('Code editor initialized');
    } catch (error) {
      console.error('Failed to initialize code editor:', error);
      throw error;
    }
  }

  /**
   * Wait for Monaco to be available
   */
  waitForMonaco() {
    return new Promise((resolve) => {
      const checkMonaco = () => {
        if (typeof monaco !== 'undefined' && monaco.editor) {
          resolve();
        } else {
          setTimeout(checkMonaco, 100);
        }
      };
      checkMonaco();
    });
  }

  /**
   * Setup SCL language highlighting
   */
  setupSCLLanguage() {
    // Register SCL language with Monaco
    monaco.languages.register({ id: 'scl' });

    // Define language tokens
    monaco.languages.setMonarchTokensProvider('scl', {
      tokenizer: {
        root: [
          // Keywords
          [/\b(FUNCTION_BLOCK|FUNCTION|DATA_BLOCK|ORGANIZATION_BLOCK|VAR_INPUT|VAR_OUTPUT|VAR_TEMP|VAR|END_VAR|BEGIN|END|IF|THEN|ELSIF|ELSE|END_IF|FOR|TO|BY|DO|END_FOR|WHILE|END_WHILE|REPEAT|UNTIL|END_REPEAT|CASE|OF|END_CASE|TRUE|FALSE|NOT|AND|OR|XOR)\b/, 'keyword'],

          // Data types
          [/\b(BOOL|INT|DINT|REAL|TIME|DATE|STRING|BYTE|WORD|DWORD|TIME_OF_DAY|TOD|CHAR|ARRAY|STRUCT)\b/, 'type'],

          // Built-in functions and blocks
          [/\b(TON|TOF|TP|CTU|CTD|CTUD|MOVE|ADD|SUB|MUL|DIV|MOD|SHL|SHR|AND|OR|XOR|NOT|GT|GE|LT|LE|EQ|NE)\b/, 'function'],

          // Numbers
          [/\b\d+(\.\d+)?([KMG]?)\b/, 'number'],

          // Time literals
          [/T#\d+[SMHD]/, 'time'],

          // Strings
          [/'([^'\\]|\\.)*'/, 'string'],

          // Comments
          [/\/\/.*$/, 'comment'],
          [/\(\*[\s\S]*?\*\)/, 'comment'],

          // Identifiers
          [/[a-zA-Z_][a-zA-Z0-9_]*/, 'identifier'],

          // Operators
          [/:=|:=|\+|\-|\*|\/|>|<|>=|<=|=|<>/, 'operator'],
        ]
      },
    });

    // Set theme for SCL
    monaco.editor.defineTheme('scl-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'keyword', foreground: '569CD6' }, // Blue
        { token: 'type', foreground: '4EC9B0' }, // Orange
        { token: 'function', foreground: 'B5CEA8' }, // Green
        { token: 'number', foreground: 'B5CEA8' }, // Green
        { token: 'time', foreground: 'B5CEA8' }, // Green
        { token: 'string', foreground: 'CE9178' }, // Yellow
        { token: 'comment', foreground: '6A9955', fontStyle: 'italic' }, // Green
        { token: 'operator', foreground: 'D4D4D4' }, // Gray
      ],
      colors: {
        'editor.background': '#1E1E1E',
        'editor.foreground': '#D4D4D4',
        'editorCursor.foreground': '#AEAFAD',
        'editor.lineHighlightBackground': '#333333',
        'editor.selectionBackground': '#264F78',
        'editor.inactiveSelectionBackground': '#3A3D41',
      }
    });
  }

  /**
   * Setup event handlers
   */
  setupEventHandlers() {
    if (!this.editor) return;

    // Content change handler
    this.editor.onDidChangeModelContent((e) => {
      this.onContentChange(e);
    });

    // Cursor position change handler
    this.editor.onDidChangeCursorPosition((e) => {
      this.onCursorPositionChange(e);
    });

    // Selection change handler
    this.editor.onDidChangeCursorSelection((e) => {
      this.onSelectionChange(e);
    });

    // Focus/blur handlers
    this.editor.onDidFocusEditorText(() => {
      this.onFocus();
    });

    this.editor.onDidBlurEditorText(() => {
      this.onBlur();
    });

    // Keyboard shortcuts
    this.editor.addAction({
      id: 'format-scl',
      label: 'Format SCL Code',
      keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyF],
      run: () => {
        this.formatCode();
      }
    });

    this.editor.addAction({
      id: 'comment-selection',
      label: 'Toggle Comment',
      keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyCode.Slash],
      run: () => {
        this.toggleComment();
      }
    });
  }

  /**
   * Set editor content
   */
  setContent(content, language = 'scl') {
    if (!this.editor) return;

    // Create or get model
    let model = this.editor.getModel();
    if (!model) {
      model = monaco.editor.createModel(content, language);
      this.editor.setModel(model);
    } else {
      model.setValue(content);
      monaco.editor.setModelLanguage(model, language);
    }
  }

  /**
   * Get editor content
   */
  getContent() {
    if (!this.editor) return '';
    return this.editor.getValue();
  }

  /**
   * Get selected text
   */
  getSelectedText() {
    if (!this.editor) return '';
    return this.editor.getModel().getValueInRange(this.editor.getSelection());
  }

  /**
   * Insert text at cursor position
   */
  insertText(text) {
    if (!this.editor) return;

    const position = this.editor.getPosition();
    const model = this.editor.getModel();

    model.pushEditOperations([], [{
      range: new monaco.Range(
        position.lineNumber,
        position.column,
        position.lineNumber,
        position.column
      ),
      text: text
    }]);
  }

  /**
   * Format code
   */
  formatCode() {
    if (!this.editor) return;

    const model = this.editor.getModel();
    const content = model.getValue();

    try {
      // Basic SCL formatting
      const formatted = this.formatSCLCode(content);
      this.setContent(formatted);
    } catch (error) {
      console.error('Failed to format SCL code:', error);
    }
  }

  /**
   * Format SCL code
   */
  formatSCLCode(code) {
    return code
      // Normalize indentation
      .replace(/\t/g, '    ')
      // Add spacing around operators
      .replace(/([=:<>+\-*/])/g, ' $1 ')
      .replace(/([=:<>+\-*/])\s+/g, ' $1')
      // Format IF blocks
      .replace(/IF\s+(.+)\s+THEN\s+/gi, 'IF $1 THEN\n    ')
      .replace(/ELSIF\s+(.+)\s+THEN\s+/gi, 'ELSIF $1 THEN\n    ')
      .replace(/ELSE\s+/gi, 'ELSE\n    ')
      .replace(/END_IF\s+/gi, 'END_IF\n')
      // Format variable declarations
      .replace(/(VAR_INPUT|VAR_OUTPUT|VAR_TEMP|VAR)\s+/gi, '$1\n    ')
      .replace(/END_VAR\s+/gi, 'END_VAR\n')
      // Format FOR blocks
      .replace(/FOR\s+(.+)\s+TO\s+(.+)\s+BY\s+(.+)\s+DO\s+/gi, 'FOR $1 TO $2 BY $3 DO\n    ')
      .replace(/END_FOR\s+/gi, 'END_FOR\n')
      .trim();
  }

  /**
   * Toggle comment for selected lines
   */
  toggleComment() {
    if (!this.editor) return;

    const model = this.editor.getModel();
    const selection = this.editor.getSelection();
    const startLine = selection.startLineNumber;
    const endLine = selection.endLineNumber;

    const edits = [];
    for (let line = startLine; line <= endLine; line++) {
      const lineContent = model.getLineContent(line);
      const isCommented = lineContent.trim().startsWith('//');

      if (isCommented) {
        // Remove comment
        edits.push({
          range: new monaco.Range(line, 1, line, lineContent.indexOf('//') + 1),
          text: ''
        });
      } else {
        // Add comment
        edits.push({
          range: new monaco.Range(line, lineContent.length, line, lineContent.length),
          text: '  // '
        });
      }
    }

    model.pushEditOperations([], edits);
  }

  /**
   * Copy to clipboard
   */
  copyToClipboard() {
    if (!this.editor) return;

    const selectedText = this.getSelectedText();
    const content = selectedText || this.getContent();

    navigator.clipboard.writeText(content).then(() => {
      console.log('Code copied to clipboard');
    }).catch(error => {
      console.error('Failed to copy to clipboard:', error);
    });
  }

  /**
   * Select all
   */
  selectAll() {
    if (!this.editor) return;

    const model = this.editor.getModel();
    this.editor.setSelection(model.getFullModelRange());
  }

  /**
   * Find and replace
   */
  find(searchTerm, replaceTerm, options = {}) {
    if (!this.editor) return;

    const model = this.editor.getModel();
    const matches = model.findMatches(searchTerm, {
      caseSensitive: options.caseSensitive || false,
      wholeWord: options.wholeWord || false,
      regex: options.regex || false,
      includeComments: options.includeComments !== false,
      includeSearch: options.includeSearch !== false
    });

    if (replaceTerm && matches.length > 0) {
      const edits = matches.map(match => ({
        range: match.range,
        text: replaceTerm
      }));

      model.pushEditOperations([], edits);
    }

    return matches;
  }

  /**
   * Set language mode
   */
  setLanguage(language) {
    if (!this.editor) return;

    const model = this.editor.getModel();
    if (model) {
      monaco.editor.setModelLanguage(model, language);
    }
  }

  /**
   * Set theme
   */
  setTheme(theme) {
    if (!this.editor) return;

    monaco.editor.setTheme(theme);
    this.options.theme = theme;
  }

  /**
   * Set font size
   */
  setFontSize(size) {
    if (!this.editor) return;

    this.editor.updateOptions({ fontSize: size });
    this.options.fontSize = size;
  }

  /**
   * Get cursor position
   */
  getCursorPosition() {
    if (!this.editor) return null;
    return this.editor.getPosition();
  }

  /**
   * Set cursor position
   */
  setCursorPosition(lineNumber, column) {
    if (!this.editor) return;

    this.editor.setPosition({
      lineNumber: lineNumber,
      column: column
    });
  }

  /**
   * Get line count
   */
  getLineCount() {
    if (!this.editor) return 0;
    return this.editor.getModel().getLineCount();
  }

  /**
   * Go to line
   */
  goToLine(lineNumber) {
    if (!this.editor) return;

    this.editor.revealLineInCenter(lineNumber);
    this.editor.setPosition({ lineNumber, column: 1 });
  }

  /**
   * Focus editor
   */
  focus() {
    if (!this.editor) return;
    this.editor.focus();
  }

  /**
   * Dispose editor
   */
  dispose() {
    if (this.editor) {
      this.editor.dispose();
      this.editor = null;
    }
    this.initialized = false;
  }

  /**
   * Content change handler
   */
  onContentChange(event) {
    // Emit custom event or call callback
    if (this.options.onContentChange) {
      this.options.onContentChange(event);
    }
  }

  /**
   * Cursor position change handler
   */
  onCursorPositionChange(event) {
    if (this.options.onCursorPositionChange) {
      this.options.onCursorPositionChange(event);
    }
  }

  /**
   * Selection change handler
   */
  onSelectionChange(event) {
    if (this.options.onSelectionChange) {
      this.options.onSelectionChange(event);
    }
  }

  /**
   * Focus handler
   */
  onFocus() {
    if (this.options.onFocus) {
      this.options.onFocus();
    }
  }

  /**
   * Blur handler
   */
  onBlur() {
    if (this.options.onBlur) {
      this.options.onBlur();
    }
  }
}

// Export for use in browser
window.CodeEditor = CodeEditor;