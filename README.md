# Spell Checker Plus

Advanced spell checker extension for Visual Studio Code with custom dictionary support.

## Features

- **Real-time spell checking**: Check spelling as you type
- **Multiple language support**: Built-in English dictionary with expansion capabilities
- **Custom dictionary**: Add your own words and technical terms
- **Smart suggestions**: Get intelligent spelling suggestions using Levenshtein distance algorithm
- **Quick fixes**: Fix spelling errors with a single click
- **Configurable**: Customize ignored patterns, minimum word length, and more
- **Multi-language file support**: Works with Markdown, TypeScript, JavaScript, Python, HTML, CSS, and plain text

## Usage

1. Install the extension
2. Open any supported file type
3. Misspelled words will be underlined in red
4. Right-click on misspelled words to see suggestions
5. Use the command palette to toggle spell checking on/off

## Commands

- `Spell Checker: Enable` - Enable spell checking
- `Spell Checker: Disable` - Disable spell checking  
- `Spell Checker: Add to Dictionary` - Add selected word to custom dictionary
- `Spell Checker: Remove from Dictionary` - Remove word from custom dictionary
- `Spell Checker: Toggle Spell Check` - Toggle spell checking

## Configuration

Configure the extension through VS Code settings:

```json
{
  "spellChecker.enabled": true,
  "spellChecker.language": "en",
  "spellChecker.customWords": [],
  "spellChecker.minWordLength": 3,
  "spellChecker.maxSuggestions": 5
}
```

## Requirements

- Visual Studio Code 1.74.0 or higher

## Release Notes

### 1.0.0

Initial release of Spell Checker Plus

- Basic spell checking functionality
- Custom dictionary support
- Configurable settings
- Multi-language file support