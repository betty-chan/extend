import * as vscode from 'vscode';
import { SpellChecker } from './spellChecker';

export interface CodeAction extends vscode.CodeAction {
    // 扩展CodeAction以支持更多自定义功能
}

export class SpellCheckCodeActionProvider implements vscode.CodeActionProvider {
    private spellChecker: SpellChecker;

    constructor(spellChecker: SpellChecker) {
        this.spellChecker = spellChecker;
    }

    /**
     * 提供代码动作（快速修复）
     */
    public provideCodeActions(
        document: vscode.TextDocument,
        range: vscode.Range | vscode.Selection,
        context: vscode.CodeActionContext,
        token: vscode.CancellationToken
    ): vscode.ProviderResult<(vscode.CodeAction | vscode.Command)[]> {
        const actions: vscode.CodeAction[] = [];

        // 获取相关的拼写检查诊断
        const spellDiagnostics = context.diagnostics.filter(
            diagnostic => diagnostic.source === 'Spell Checker'
        );

        for (const diagnostic of spellDiagnostics) {
            // 获取错误的单词
            const word = document.getText(diagnostic.range);
            const spellResult = this.spellChecker.checkWord(word);

            if (!spellResult.isCorrect && spellResult.suggestions.length > 0) {
                // 为每个建议创建快速修复动作
                for (const suggestion of spellResult.suggestions) {
                    const action = this.createFixAction(suggestion, diagnostic, document);
                    actions.push(action);
                }
            }

            // 添加"添加到词典"动作
            const addToDictAction = this.createAddToDictionaryAction(word, diagnostic);
            actions.push(addToDictAction);

            // 添加"忽略所有"动作
            const ignoreAllAction = this.createIgnoreAllAction(word, diagnostic, document);
            actions.push(ignoreAllAction);
        }

        return actions;
    }

    /**
     * 创建修复动作
     */
    private createFixAction(
        suggestion: string,
        diagnostic: vscode.Diagnostic,
        document: vscode.TextDocument
    ): vscode.CodeAction {
        const action = new vscode.CodeAction(
            `Replace with "${suggestion}"`,
            vscode.CodeActionKind.QuickFix
        );

        action.edit = new vscode.WorkspaceEdit();
        action.edit.replace(document.uri, diagnostic.range, suggestion);
        action.diagnostics = [diagnostic];
        action.isPreferred = true; // 标记为首选动作

        return action;
    }

    /**
     * 创建"添加到词典"动作
     */
    private createAddToDictionaryAction(
        word: string,
        diagnostic: vscode.Diagnostic
    ): vscode.CodeAction {
        const action = new vscode.CodeAction(
            `Add "${word}" to dictionary`,
            vscode.CodeActionKind.QuickFix
        );

        action.command = {
            title: `Add "${word}" to dictionary`,
            command: 'spellChecker.addToDict',
            arguments: [word]
        };
        action.diagnostics = [diagnostic];

        return action;
    }

    /**
     * 创建"忽略所有"动作
     */
    private createIgnoreAllAction(
        word: string,
        diagnostic: vscode.Diagnostic,
        document: vscode.TextDocument
    ): vscode.CodeAction {
        const action = new vscode.CodeAction(
            `Ignore "${word}" in this document`,
            vscode.CodeActionKind.QuickFix
        );

        action.command = {
            title: `Ignore "${word}" in this document`,
            command: 'spellChecker.ignoreInDocument',
            arguments: [word, document.uri]
        };
        action.diagnostics = [diagnostic];

        return action;
    }
}

/**
 * 快速修复命令提供者
 */
export class QuickFixCommands {
    private spellChecker: SpellChecker;
    private documentIgnoreList = new Map<string, Set<string>>();

    constructor(spellChecker: SpellChecker) {
        this.spellChecker = spellChecker;
    }

    /**
     * 注册所有命令
     */
    public registerCommands(context: vscode.ExtensionContext): void {
        const commands = [
            vscode.commands.registerCommand('spellChecker.addToDict', this.addToDict, this),
            vscode.commands.registerCommand('spellChecker.removeFromDict', this.removeFromDict, this),
            vscode.commands.registerCommand('spellChecker.ignoreInDocument', this.ignoreInDocument, this),
            vscode.commands.registerCommand('spellChecker.fixSpelling', this.fixSpelling, this),
            vscode.commands.registerCommand('spellChecker.showSuggestions', this.showSuggestions, this)
        ];

        commands.forEach(command => context.subscriptions.push(command));
    }

    /**
     * 添加单词到词典
     */
    private async addToDict(word?: string): Promise<void> {
        let targetWord = word;

        if (!targetWord) {
            const editor = vscode.window.activeTextEditor;
            if (editor && editor.selection) {
                targetWord = editor.document.getText(editor.selection);
            }
        }

        if (!targetWord) {
            targetWord = await vscode.window.showInputBox({
                prompt: 'Enter word to add to dictionary',
                placeHolder: 'word'
            });
        }

        if (targetWord) {
            this.spellChecker.addToCustomDictionary(targetWord);
            
            // 更新配置
            const config = vscode.workspace.getConfiguration('spellChecker');
            const customWords = config.get<string[]>('customWords', []);
            if (!customWords.includes(targetWord)) {
                customWords.push(targetWord);
                await config.update('customWords', customWords, vscode.ConfigurationTarget.Global);
            }

            vscode.window.showInformationMessage(`Added "${targetWord}" to dictionary`);
            
            // 刷新诊断
            this.refreshDiagnostics();
        }
    }

    /**
     * 从词典移除单词
     */
    private async removeFromDict(word?: string): Promise<void> {
        let targetWord = word;

        if (!targetWord) {
            const config = vscode.workspace.getConfiguration('spellChecker');
            const customWords = config.get<string[]>('customWords', []);
            
            if (customWords.length === 0) {
                vscode.window.showWarningMessage('No custom words to remove');
                return;
            }

            targetWord = await vscode.window.showQuickPick(customWords, {
                placeHolder: 'Select word to remove from dictionary'
            });
        }

        if (targetWord) {
            this.spellChecker.removeFromCustomDictionary(targetWord);
            
            // 更新配置
            const config = vscode.workspace.getConfiguration('spellChecker');
            const customWords = config.get<string[]>('customWords', []);
            const updatedWords = customWords.filter(w => w !== targetWord);
            await config.update('customWords', updatedWords, vscode.ConfigurationTarget.Global);

            vscode.window.showInformationMessage(`Removed "${targetWord}" from dictionary`);
            
            // 刷新诊断
            this.refreshDiagnostics();
        }
    }

    /**
     * 在文档中忽略单词
     */
    private ignoreInDocument(word: string, documentUri: vscode.Uri): void {
        const documentPath = documentUri.toString();
        
        if (!this.documentIgnoreList.has(documentPath)) {
            this.documentIgnoreList.set(documentPath, new Set());
        }
        
        this.documentIgnoreList.get(documentPath)!.add(word);
        
        vscode.window.showInformationMessage(`Ignoring "${word}" in this document`);
        
        // 刷新诊断
        this.refreshDiagnostics();
    }

    /**
     * 修复拼写错误
     */
    private async fixSpelling(): Promise<void> {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            return;
        }

        const selection = editor.selection;
        const word = editor.document.getText(selection);
        
        if (!word) {
            vscode.window.showWarningMessage('Please select a word to fix');
            return;
        }

        const result = this.spellChecker.checkWord(word);
        
        if (result.isCorrect) {
            vscode.window.showInformationMessage(`"${word}" is spelled correctly`);
            return;
        }

        if (result.suggestions.length === 0) {
            vscode.window.showWarningMessage(`No suggestions found for "${word}"`);
            return;
        }

        const suggestion = await vscode.window.showQuickPick(result.suggestions, {
            placeHolder: `Select replacement for "${word}"`
        });

        if (suggestion) {
            await editor.edit(editBuilder => {
                editBuilder.replace(selection, suggestion);
            });
        }
    }

    /**
     * 显示拼写建议
     */
    private async showSuggestions(): Promise<void> {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            return;
        }

        const position = editor.selection.active;
        const wordRange = editor.document.getWordRangeAtPosition(position);
        
        if (!wordRange) {
            vscode.window.showWarningMessage('No word at cursor position');
            return;
        }

        const word = editor.document.getText(wordRange);
        const result = this.spellChecker.checkWord(word);

        if (result.isCorrect) {
            vscode.window.showInformationMessage(`"${word}" is spelled correctly`);
            return;
        }

        if (result.suggestions.length === 0) {
            vscode.window.showWarningMessage(`No suggestions found for "${word}"`);
            return;
        }

        const items = result.suggestions.map(suggestion => ({
            label: suggestion,
            description: `Replace "${word}" with "${suggestion}"`
        }));

        const selected = await vscode.window.showQuickPick(items, {
            placeHolder: `Suggestions for "${word}"`
        });

        if (selected) {
            await editor.edit(editBuilder => {
                editBuilder.replace(wordRange, selected.label);
            });
        }
    }

    /**
     * 检查单词是否在文档忽略列表中
     */
    public isWordIgnoredInDocument(word: string, documentUri: vscode.Uri): boolean {
        const documentPath = documentUri.toString();
        const ignoreSet = this.documentIgnoreList.get(documentPath);
        return ignoreSet ? ignoreSet.has(word) : false;
    }

    /**
     * 刷新诊断
     */
    private refreshDiagnostics(): void {
        const activeEditor = vscode.window.activeTextEditor;
        if (activeEditor) {
            // 触发重新检查当前文档
            vscode.commands.executeCommand('spellChecker.refreshDiagnostics', activeEditor.document.uri);
        }
    }
}

/**
 * 悬停提供者 - 在悬停时显示拼写建议
 */
export class SpellCheckHoverProvider implements vscode.HoverProvider {
    private spellChecker: SpellChecker;

    constructor(spellChecker: SpellChecker) {
        this.spellChecker = spellChecker;
    }

    /**
     * 提供悬停信息
     */
    public provideHover(
        document: vscode.TextDocument,
        position: vscode.Position,
        token: vscode.CancellationToken
    ): vscode.ProviderResult<vscode.Hover> {
        const wordRange = document.getWordRangeAtPosition(position);
        if (!wordRange) {
            return null;
        }

        const word = document.getText(wordRange);
        const result = this.spellChecker.checkWord(word);

        if (result.isCorrect) {
            return null;
        }

        const contents = new vscode.MarkdownString();
        contents.appendMarkdown(`**Spelling Error**: "${word}"\n\n`);
        
        if (result.suggestions.length > 0) {
            contents.appendMarkdown('**Suggestions:**\n');
            for (const suggestion of result.suggestions.slice(0, 5)) {
                contents.appendMarkdown(`- ${suggestion}\n`);
            }
        } else {
            contents.appendMarkdown('*No suggestions available*');
        }

        return new vscode.Hover(contents, wordRange);
    }
}