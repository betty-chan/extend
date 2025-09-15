# Test Document for Spell Checker

This document is used to test the spell checker plugin functionality.

## Test Cases

1. **Correct Words**
   - The quick brown fox jumps over the lazy dog.
   - Hello world and welcome to our application.
   - Programming languages include JavaScript, Python, and TypeScript.

2. **Misspelled Words** (These should be detected)
   - The quikc brown fox jumps ovre the lasy dog.
   - Helo wrold and welcom to our aplication.
   - Progaming languges includ JavaScrpt, Pyton, and TypeScrpt.

3. **Technical Terms** (These might need to be added to dictionary)
   - VSCode extension development
   - TypeScript interfaces and classes
   - npm packages and dependencies
   - GitHub repository and commits

4. **Mixed Content**
   - This sentnce has multipel speling erors.
   - But this sentence is perfectly correct.
   - Some wrods are mispeled while otrs are not.

5. **Edge Cases**
   - Single letters: a, I
   - Numbers: 123, 456
   - Abbreviations: USA, API, JSON, HTML, CSS
   - Special characters: hello@world.com, #hashtag, @mention

6. **Code Elements** (Should be ignored in strings/comments)
   ```javascript
   // This is a comment with mispeled words
   const message = "This string has mispeled words too";
   function calculateSomething() {
       return "result";
   }
   ```

## Expected Behavior

- Misspelled words should be underlined with a wavy red line
- Right-clicking on misspelled words should show suggestions
- Status bar should show the count of spelling errors
- Commands should be available in the command palette