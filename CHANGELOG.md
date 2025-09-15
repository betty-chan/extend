# Change Log

All notable changes to the "spell-checker-plus" extension will be documented in this file.

## [Unreleased]

## [1.0.0] - 2025-08-26

### Added
- Initial release of Spell Checker Plus
- Real-time spell checking for multiple file types (Markdown, TypeScript, JavaScript, Python, HTML, CSS, Plain text)
- Custom dictionary support with add/remove functionality  
- Intelligent spelling suggestions using Levenshtein distance algorithm
- Quick fix actions for spelling errors
- Context-aware scanning (ignores comments and strings in code files)
- Status bar integration showing error count
- Configurable ignore patterns and minimum word length
- Import/export custom dictionary functionality
- Command palette integration with toggle, add to dictionary, and other commands
- Hover tooltips showing spelling suggestions
- Built-in English dictionary with 1000+ common words

### Features
- **Multi-language file support**: Works seamlessly with various programming languages and markup formats
- **Smart word extraction**: Intelligently identifies words while avoiding code syntax, comments, and strings
- **Customizable settings**: Configure minimum word length, maximum suggestions, and ignore patterns
- **Persistent custom dictionary**: Your added words are saved globally across VS Code sessions
- **Real-time feedback**: See spelling errors highlighted as you type
- **Quick fixes**: Right-click misspelled words for instant correction options

### Technical Details
- Built with TypeScript for type safety and better development experience
- Uses fastest-levenshtein library for efficient spelling suggestion generation
- Integrates with VS Code's diagnostic system for native error reporting
- Implements VS Code's CodeActionProvider for seamless quick fixes
- Utilizes workspace configuration for persistent settings