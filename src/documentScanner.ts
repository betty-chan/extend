import * as vscode from 'vscode';

export interface WordPosition {
    word: string;
    range: vscode.Range;
    line: number;
    startChar: number;
    endChar: number;
}

export interface DocumentScanner {
    scanDocument(document: vscode.TextDocument): WordPosition[];
    scanRange(document: vscode.TextDocument, range: vscode.Range): WordPosition[];
}

export class TextDocumentScanner implements DocumentScanner {
    private wordRegex: RegExp;
    private excludeComments: boolean;
    private excludeStrings: boolean;

    constructor(options: {
        excludeComments?: boolean;
        excludeStrings?: boolean;
    } = {}) {
        this.wordRegex = /\b[a-zA-Z]+\b/g;
        this.excludeComments = options.excludeComments ?? true;
        this.excludeStrings = options.excludeStrings ?? true;
    }

    /**
     * 扫描整个文档，提取所有单词及其位置
     */
    public scanDocument(document: vscode.TextDocument): WordPosition[] {
        const words: WordPosition[] = [];
        const totalLines = document.lineCount;

        for (let lineNumber = 0; lineNumber < totalLines; lineNumber++) {
            const line = document.lineAt(lineNumber);
            const lineWords = this.scanLine(line, document.languageId);
            words.push(...lineWords);
        }

        return words;
    }

    /**
     * 扫描指定范围内的单词
     */
    public scanRange(document: vscode.TextDocument, range: vscode.Range): WordPosition[] {
        const words: WordPosition[] = [];
        
        for (let lineNumber = range.start.line; lineNumber <= range.end.line; lineNumber++) {
            const line = document.lineAt(lineNumber);
            let lineText = line.text;
            
            // 如果是第一行，从指定的起始字符开始
            if (lineNumber === range.start.line) {
                lineText = lineText.substring(range.start.character);
            }
            
            // 如果是最后一行，到指定的结束字符为止
            if (lineNumber === range.end.line) {
                const endChar = lineNumber === range.start.line 
                    ? range.end.character - range.start.character
                    : range.end.character;
                lineText = lineText.substring(0, endChar);
            }
            
            const lineWords = this.scanLineText(
                lineText,
                lineNumber,
                lineNumber === range.start.line ? range.start.character : 0,
                document.languageId
            );
            words.push(...lineWords);
        }

        return words;
    }

    /**
     * 扫描单行文本
     */
    private scanLine(line: vscode.TextLine, languageId: string): WordPosition[] {
        return this.scanLineText(line.text, line.lineNumber, 0, languageId);
    }

    /**
     * 扫描行文本内容
     */
    private scanLineText(
        text: string,
        lineNumber: number,
        startOffset: number,
        languageId: string
    ): WordPosition[] {
        const words: WordPosition[] = [];
        
        // 根据语言类型处理特殊区域（注释、字符串等）
        const excludeRanges = this.getExcludeRanges(text, languageId);
        
        // 重置正则表达式索引
        this.wordRegex.lastIndex = 0;
        
        let match: RegExpExecArray | null;
        while ((match = this.wordRegex.exec(text)) !== null) {
            const word = match[0];
            const startChar = match.index + startOffset;
            const endChar = startChar + word.length;
            
            // 检查这个单词是否在排除范围内
            if (!this.isInExcludeRange(match.index, excludeRanges)) {
                const range = new vscode.Range(
                    new vscode.Position(lineNumber, startChar),
                    new vscode.Position(lineNumber, endChar)
                );
                
                words.push({
                    word,
                    range,
                    line: lineNumber,
                    startChar,
                    endChar
                });
            }
        }
        
        return words;
    }

    /**
     * 获取需要排除的文本范围（注释、字符串等）
     */
    private getExcludeRanges(text: string, languageId: string): Array<{ start: number; end: number }> {
        const ranges: Array<{ start: number; end: number }> = [];
        
        if (this.excludeComments) {
            ranges.push(...this.getCommentRanges(text, languageId));
        }
        
        if (this.excludeStrings) {
            ranges.push(...this.getStringRanges(text, languageId));
        }
        
        return ranges;
    }

    /**
     * 获取注释范围
     */
    private getCommentRanges(text: string, languageId: string): Array<{ start: number; end: number }> {
        const ranges: Array<{ start: number; end: number }> = [];
        
        switch (languageId) {
            case 'typescript':
            case 'javascript':
            case 'java':
            case 'csharp':
            case 'cpp':
            case 'c':
                // 单行注释 //
                const singleLineRegex = /\/\/.*$/gm;
                let match: RegExpExecArray | null;
                
                singleLineRegex.lastIndex = 0;
                while ((match = singleLineRegex.exec(text)) !== null) {
                    ranges.push({
                        start: match.index,
                        end: match.index + match[0].length
                    });
                }
                
                // 多行注释 /* */
                const multiLineRegex = /\/\*[\s\S]*?\*\//gm;
                multiLineRegex.lastIndex = 0;
                while ((match = multiLineRegex.exec(text)) !== null) {
                    ranges.push({
                        start: match.index,
                        end: match.index + match[0].length
                    });
                }
                break;
                
            case 'python':
                // Python 注释 #
                const pythonCommentRegex = /#.*$/gm;
                pythonCommentRegex.lastIndex = 0;
                while ((match = pythonCommentRegex.exec(text)) !== null) {
                    ranges.push({
                        start: match.index,
                        end: match.index + match[0].length
                    });
                }
                break;
                
            case 'html':
            case 'xml':
                // HTML/XML 注释 <!-- -->
                const htmlCommentRegex = /<!--[\s\S]*?-->/gm;
                htmlCommentRegex.lastIndex = 0;
                while ((match = htmlCommentRegex.exec(text)) !== null) {
                    ranges.push({
                        start: match.index,
                        end: match.index + match[0].length
                    });
                }
                break;
        }
        
        return ranges;
    }

    /**
     * 获取字符串范围
     */
    private getStringRanges(text: string, languageId: string): Array<{ start: number; end: number }> {
        const ranges: Array<{ start: number; end: number }> = [];
        
        // 双引号字符串
        const doubleQuoteRegex = /"(?:[^"\\]|\\.)*"/g;
        let match: RegExpExecArray | null;
        
        doubleQuoteRegex.lastIndex = 0;
        while ((match = doubleQuoteRegex.exec(text)) !== null) {
            ranges.push({
                start: match.index,
                end: match.index + match[0].length
            });
        }
        
        // 单引号字符串
        const singleQuoteRegex = /'(?:[^'\\]|\\.)*'/g;
        singleQuoteRegex.lastIndex = 0;
        while ((match = singleQuoteRegex.exec(text)) !== null) {
            ranges.push({
                start: match.index,
                end: match.index + match[0].length
            });
        }
        
        // 模板字符串（TypeScript/JavaScript）
        if (languageId === 'typescript' || languageId === 'javascript') {
            const templateRegex = /`(?:[^`\\]|\\.)*`/g;
            templateRegex.lastIndex = 0;
            while ((match = templateRegex.exec(text)) !== null) {
                ranges.push({
                    start: match.index,
                    end: match.index + match[0].length
                });
            }
        }
        
        return ranges;
    }

    /**
     * 检查位置是否在排除范围内
     */
    private isInExcludeRange(position: number, ranges: Array<{ start: number; end: number }>): boolean {
        return ranges.some(range => position >= range.start && position < range.end);
    }

    /**
     * 更新扫描选项
     */
    public updateOptions(options: {
        excludeComments?: boolean;
        excludeStrings?: boolean;
    }): void {
        if (options.excludeComments !== undefined) {
            this.excludeComments = options.excludeComments;
        }
        if (options.excludeStrings !== undefined) {
            this.excludeStrings = options.excludeStrings;
        }
    }
}

/**
 * 文档变化监听器
 */
export class DocumentChangeWatcher {
    private disposables: vscode.Disposable[] = [];
    private onChangeCallback?: (document: vscode.TextDocument, range: vscode.Range) => void;

    constructor() {
        // 监听文档内容变化
        this.disposables.push(
            vscode.workspace.onDidChangeTextDocument(this.onDocumentChanged, this)
        );
        
        // 监听活动编辑器变化
        this.disposables.push(
            vscode.window.onDidChangeActiveTextEditor(this.onActiveEditorChanged, this)
        );
    }

    /**
     * 设置变化回调
     */
    public onChange(callback: (document: vscode.TextDocument, range: vscode.Range) => void): void {
        this.onChangeCallback = callback;
    }

    /**
     * 文档内容变化处理
     */
    private onDocumentChanged(event: vscode.TextDocumentChangeEvent): void {
        if (!this.onChangeCallback || event.contentChanges.length === 0) {
            return;
        }

        // 计算总的变化范围
        let minLine = Number.MAX_VALUE;
        let maxLine = Number.MIN_VALUE;

        for (const change of event.contentChanges) {
            minLine = Math.min(minLine, change.range.start.line);
            maxLine = Math.max(maxLine, change.range.end.line);
        }

        // 扩展范围以包含可能受影响的行
        const startLine = Math.max(0, minLine);
        const endLine = Math.min(event.document.lineCount - 1, maxLine);
        
        const range = new vscode.Range(
            new vscode.Position(startLine, 0),
            new vscode.Position(endLine, event.document.lineAt(endLine).text.length)
        );

        this.onChangeCallback(event.document, range);
    }

    /**
     * 活动编辑器变化处理
     */
    private onActiveEditorChanged(editor: vscode.TextEditor | undefined): void {
        if (!editor || !this.onChangeCallback) {
            return;
        }

        // 当切换到新文档时，扫描整个文档
        const document = editor.document;
        const range = new vscode.Range(
            new vscode.Position(0, 0),
            new vscode.Position(document.lineCount - 1, document.lineAt(document.lineCount - 1).text.length)
        );

        this.onChangeCallback(document, range);
    }

    /**
     * 释放资源
     */
    public dispose(): void {
        this.disposables.forEach(d => d.dispose());
        this.disposables = [];
    }
}