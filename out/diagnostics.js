"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DiagnosticManager = exports.SpellCheckDecorationProvider = exports.SpellCheckDiagnosticProvider = void 0;
const vscode = __importStar(require("vscode"));
const documentScanner_1 = require("./documentScanner");
class SpellCheckDiagnosticProvider {
    constructor(spellChecker, context) {
        this.enabled = true;
        this.spellChecker = spellChecker;
        this.documentScanner = new documentScanner_1.TextDocumentScanner({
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
    provideDiagnostics(document) {
        if (!this.enabled || !this.shouldCheckDocument(document)) {
            return [];
        }
        const diagnostics = [];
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
    updateDiagnostics(document, range) {
        if (!this.enabled || !this.shouldCheckDocument(document)) {
            this.diagnosticCollection.delete(document.uri);
            return;
        }
        let diagnostics;
        if (range) {
            // 增量更新：只检查指定范围
            const existingDiagnostics = this.diagnosticCollection.get(document.uri) || [];
            const updatedDiagnostics = this.updateRangeDiagnostics(document, range, existingDiagnostics);
            diagnostics = updatedDiagnostics;
        }
        else {
            // 全量更新：检查整个文档
            diagnostics = this.provideDiagnostics(document);
        }
        this.diagnosticCollection.set(document.uri, diagnostics);
    }
    /**
     * 更新指定范围的诊断
     */
    updateRangeDiagnostics(document, range, existingDiagnostics) {
        // 移除范围内的旧诊断
        const filteredDiagnostics = existingDiagnostics.filter(diagnostic => !range.intersection(diagnostic.range));
        // 扫描范围内的新单词
        const words = this.documentScanner.scanRange(document, range);
        const newDiagnostics = [];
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
    createDiagnostic(wordPos, result) {
        const diagnostic = new vscode.Diagnostic(wordPos.range, `Spelling: "${wordPos.word}" is not recognized`, vscode.DiagnosticSeverity.Information);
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
    shouldCheckDocument(document) {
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
    clearDiagnostics(document) {
        if (document) {
            this.diagnosticCollection.delete(document.uri);
        }
        else {
            this.diagnosticCollection.clear();
        }
    }
    /**
     * 启用/禁用诊断
     */
    setEnabled(enabled) {
        this.enabled = enabled;
        if (!enabled) {
            this.diagnosticCollection.clear();
        }
        else {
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
    isEnabled() {
        return this.enabled;
    }
    /**
     * 获取诊断集合
     */
    getDiagnosticCollection() {
        return this.diagnosticCollection;
    }
    /**
     * 释放资源
     */
    dispose() {
        this.diagnosticCollection.dispose();
    }
}
exports.SpellCheckDiagnosticProvider = SpellCheckDiagnosticProvider;
/**
 * 装饰器提供者 - 用于高亮显示拼写错误
 */
class SpellCheckDecorationProvider {
    constructor() {
        this.enabled = true;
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
    updateDecorations(editor, diagnostics) {
        if (!this.enabled) {
            editor.setDecorations(this.decorationType, []);
            return;
        }
        const decorations = diagnostics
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
    clearDecorations(editor) {
        editor.setDecorations(this.decorationType, []);
    }
    /**
     * 启用/禁用装饰
     */
    setEnabled(enabled) {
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
    dispose() {
        this.decorationType.dispose();
    }
}
exports.SpellCheckDecorationProvider = SpellCheckDecorationProvider;
/**
 * 诊断管理器 - 统一管理诊断和装饰
 */
class DiagnosticManager {
    constructor(spellChecker, context) {
        this.disposables = [];
        this.diagnosticProvider = new SpellCheckDiagnosticProvider(spellChecker, context);
        this.decorationProvider = new SpellCheckDecorationProvider();
        this.setupEventListeners();
    }
    /**
     * 设置事件监听器
     */
    setupEventListeners() {
        // 监听编辑器切换
        this.disposables.push(vscode.window.onDidChangeActiveTextEditor(editor => {
            if (editor) {
                const diagnostics = this.diagnosticProvider.getDiagnosticCollection().get(editor.document.uri);
                this.decorationProvider.updateDecorations(editor, diagnostics || []);
            }
        }));
    }
    /**
     * 获取诊断提供者
     */
    getDiagnosticProvider() {
        return this.diagnosticProvider;
    }
    /**
     * 获取装饰提供者
     */
    getDecorationProvider() {
        return this.decorationProvider;
    }
    /**
     * 启用/禁用整个诊断系统
     */
    setEnabled(enabled) {
        this.diagnosticProvider.setEnabled(enabled);
        this.decorationProvider.setEnabled(enabled);
    }
    /**
     * 释放资源
     */
    dispose() {
        this.diagnosticProvider.dispose();
        this.decorationProvider.dispose();
        this.disposables.forEach(d => d.dispose());
        this.disposables = [];
    }
}
exports.DiagnosticManager = DiagnosticManager;
//# sourceMappingURL=diagnostics.js.map