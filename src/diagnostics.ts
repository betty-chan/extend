import * as vscode from 'vscode';
import { SpellChecker, SpellCheckResult } from './spellChecker';
import { DocumentScanner, WordPosition, TextDocumentScanner } from './documentScanner';

export interface DiagnosticProvider {
    provideDiagnostics(document: vscode.TextDocument): vscode.Diagnostic[];
    updateDiagnostics(document: vscode.TextDocument, range?: vscode.Range): void;
}

export class SpellCheckDiagnosticProvider implements DiagnosticProvider {
    private diagnosticCollection: vscode.DiagnosticCollection;
    private spellChecker: SpellChecker;
    private documentScanner: DocumentScanner;
    private enabled: boolean = true;

    constructor(
        spellChecker: SpellChecker,
        context: vscode.ExtensionContext
    ) {
        this.spellChecker = spellChecker;
        this.documentScanner = new TextDocumentScanner({
            excludeComments: true,
            excludeStrings: true
        });
        
        // 创建诊断集合
        this.diagnosticCollection = vscode.languages.createDiagnosticCollection('spellChecker');
        context.subscriptions.push(this.diagnosticCollection);
    }

    /**
     * 为文档提供诊断信息
     */
    public provideDiagnostics(document: vscode.TextDocument): vscode.Diagnostic[] {
        if (!this.enabled || !this.shouldCheckDocument(document)) {
            return [];
        }

        const diagnostics: vscode.Diagnostic[] = [];
        const words = this.documentScanner.scanDocument(document);
        
        for (const wordPos of words) {
            const result = this.spellChecker.checkWord(wordPos.word);
            
            if (!result.isCorrect) {
                const diagnostic = this.createDiagnostic(wordPos, result);
                diagnostics.push(diagnostic);
            }
        }

        return diagnostics;
    }

    /**
     * 更新文档的诊断信息
     */
    public updateDiagnostics(document: vscode.TextDocument, range?: vscode.Range): void {
        if (!this.enabled || !this.shouldCheckDocument(document)) {
            this.diagnosticCollection.delete(document.uri);
            return;
        }

        let diagnostics: vscode.Diagnostic[];
        
        if (range) {
            // 增量更新：只检查指定范围
            const existingDiagnostics = this.diagnosticCollection.get(document.uri) || [];
            const updatedDiagnostics = this.updateRangeDiagnostics(document, range, existingDiagnostics);
            diagnostics = updatedDiagnostics;
        } else {
            // 全量更新：检查整个文档
            diagnostics = this.provideDiagnostics(document);
        }

        this.diagnosticCollection.set(document.uri, diagnostics);
    }

    /**
     * 更新指定范围的诊断
     */
    private updateRangeDiagnostics(
        document: vscode.TextDocument,
        range: vscode.Range,
        existingDiagnostics: readonly vscode.Diagnostic[]
    ): vscode.Diagnostic[] {
        // 移除范围内的旧诊断
        const filteredDiagnostics = existingDiagnostics.filter(diagnostic => 
            !range.intersection(diagnostic.range)
        );

        // 扫描范围内的新单词
        const words = this.documentScanner.scanRange(document, range);
        const newDiagnostics: vscode.Diagnostic[] = [];

        for (const wordPos of words) {
            const result = this.spellChecker.checkWord(wordPos.word);
            
            if (!result.isCorrect) {
                const diagnostic = this.createDiagnostic(wordPos, result);
                newDiagnostics.push(diagnostic);
            }
        }

        return [...filteredDiagnostics, ...newDiagnostics];
    }

    /**
     * 创建诊断信息
     */
    private createDiagnostic(wordPos: WordPosition, result: SpellCheckResult): vscode.Diagnostic {
        const diagnostic = new vscode.Diagnostic(
            wordPos.range,
            `Spelling: "${wordPos.word}" is not recognized`,
            vscode.DiagnosticSeverity.Information
        );

        diagnostic.source = 'Spell Checker';
        diagnostic.code = 'spelling';
        
        // 添加建议作为相关信息
        if (result.suggestions.length > 0) {
            diagnostic.message += `. Suggestions: ${result.suggestions.slice(0, 3).join(', ')}`;
        }

        // 设置标签
        diagnostic.tags = [vscode.DiagnosticTag.Unnecessary];

        return diagnostic;
    }

    /**
     * 检查是否应该对文档进行拼写检查
     */
    private shouldCheckDocument(document: vscode.TextDocument): boolean {
        // 检查文件类型
        const supportedLanguages = [
            'plaintext',
            'markdown',
            'typescript',
            'javascript',
            'python',
            'html',
            'css',
            'json',
            'yaml',
            'xml'
        ];

        if (!supportedLanguages.includes(document.languageId)) {
            return false;
        }

        // 检查文件大小（避免处理过大文件）
        const maxFileSize = 1024 * 1024; // 1MB
        if (document.getText().length > maxFileSize) {
            return false;
        }

        // 检查文件名模式
        const excludePatterns = [
            /node_modules/,
            /\.min\./,
            /\.map$/,
            /\.d\.ts$/,
            /package-lock\.json$/
        ];

        const fileName = document.fileName;
        return !excludePatterns.some(pattern => pattern.test(fileName));
    }

    /**
     * 清除文档的所有诊断
     */
    public clearDiagnostics(document?: vscode.TextDocument): void {
        if (document) {
            this.diagnosticCollection.delete(document.uri);
        } else {
            this.diagnosticCollection.clear();
        }
    }

    /**
     * 启用/禁用诊断
     */
    public setEnabled(enabled: boolean): void {
        this.enabled = enabled;
        
        if (!enabled) {
            this.diagnosticCollection.clear();
        } else {
            // 重新检查当前文档
            const activeEditor = vscode.window.activeTextEditor;
            if (activeEditor) {
                this.updateDiagnostics(activeEditor.document);
            }
        }
    }

    /**
     * 获取启用状态
     */
    public isEnabled(): boolean {
        return this.enabled;
    }

    /**
     * 获取诊断集合
     */
    public getDiagnosticCollection(): vscode.DiagnosticCollection {
        return this.diagnosticCollection;
    }

    /**
     * 释放资源
     */
    public dispose(): void {
        this.diagnosticCollection.dispose();
    }
}

/**
 * 装饰器提供者 - 用于高亮显示拼写错误
 */
export class SpellCheckDecorationProvider {
    private decorationType: vscode.TextEditorDecorationType;
    private enabled: boolean = true;

    constructor() {
        // 创建装饰类型
        this.decorationType = vscode.window.createTextEditorDecorationType({
            textDecoration: 'underline wavy',
            color: '#ff6b6b',
            cursor: 'pointer'
        });
    }

    /**
     * 更新编辑器的装饰
     */
    public updateDecorations(
        editor: vscode.TextEditor,
        diagnostics: readonly vscode.Diagnostic[]
    ): void {
        if (!this.enabled) {
            editor.setDecorations(this.decorationType, []);
            return;
        }

        const decorations: vscode.DecorationOptions[] = diagnostics
            .filter(diagnostic => diagnostic.source === 'Spell Checker')
            .map(diagnostic => ({
                range: diagnostic.range,
                hoverMessage: diagnostic.message
            }));

        editor.setDecorations(this.decorationType, decorations);
    }

    /**
     * 清除装饰
     */
    public clearDecorations(editor: vscode.TextEditor): void {
        editor.setDecorations(this.decorationType, []);
    }

    /**
     * 启用/禁用装饰
     */
    public setEnabled(enabled: boolean): void {
        this.enabled = enabled;
        
        if (!enabled) {
            // 清除所有编辑器的装饰
            vscode.window.visibleTextEditors.forEach(editor => {
                this.clearDecorations(editor);
            });
        }
    }

    /**
     * 释放资源
     */
    public dispose(): void {
        this.decorationType.dispose();
    }
}

/**
 * 诊断管理器 - 统一管理诊断和装饰
 */
export class DiagnosticManager {
    private diagnosticProvider: SpellCheckDiagnosticProvider;
    private decorationProvider: SpellCheckDecorationProvider;
    private disposables: vscode.Disposable[] = [];

    constructor(
        spellChecker: SpellChecker,
        context: vscode.ExtensionContext
    ) {
        this.diagnosticProvider = new SpellCheckDiagnosticProvider(spellChecker, context);
        this.decorationProvider = new SpellCheckDecorationProvider();

        this.setupEventListeners();
    }

    /**
     * 设置事件监听器
     */
    private setupEventListeners(): void {
        // 监听编辑器切换
        this.disposables.push(
            vscode.window.onDidChangeActiveTextEditor(editor => {
                if (editor) {
                    const diagnostics = this.diagnosticProvider.getDiagnosticCollection().get(editor.document.uri);
                    this.decorationProvider.updateDecorations(editor, diagnostics || []);
                }
            })
        );
    }

    /**
     * 获取诊断提供者
     */
    public getDiagnosticProvider(): SpellCheckDiagnosticProvider {
        return this.diagnosticProvider;
    }

    /**
     * 获取装饰提供者
     */
    public getDecorationProvider(): SpellCheckDecorationProvider {
        return this.decorationProvider;
    }

    /**
     * 启用/禁用整个诊断系统
     */
    public setEnabled(enabled: boolean): void {
        this.diagnosticProvider.setEnabled(enabled);
        this.decorationProvider.setEnabled(enabled);
    }

    /**
     * 释放资源
     */
    public dispose(): void {
        this.diagnosticProvider.dispose();
        this.decorationProvider.dispose();
        this.disposables.forEach(d => d.dispose());
        this.disposables = [];
    }
}