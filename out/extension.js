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
exports.deactivate = exports.activate = void 0;
const vscode = __importStar(require("vscode"));
const spellChecker_1 = require("./spellChecker");
const diagnostics_1 = require("./diagnostics");
const documentScanner_1 = require("./documentScanner");
const codeActions_1 = require("./codeActions");
const dictionaryManager_1 = require("./dictionaryManager");
const statusBar_1 = require("./statusBar");
let diagnosticManager;
let changeWatcher;
let spellChecker;
let dictionaryManager;
let quickFixCommands;
let statusBar;
/**
 * 插件激活时调用
 */
async function activate(context) {
    console.log('Spell Checker Plus is now active!');
    try {
        // 初始化词典管理器
        dictionaryManager = new dictionaryManager_1.UserDictionaryManager(context);
        // 加载词典
        const dictionary = await dictionaryManager.loadDictionary();
        const customDictionary = dictionaryManager.getCustomDictionary();
        // 获取配置
        const config = vscode.workspace.getConfiguration('spellChecker');
        // 创建拼写检查器
        spellChecker = new spellChecker_1.SpellChecker(dictionary, customDictionary, {
            ignorePatterns: config.get('ignoreRegex', []),
            minWordLength: config.get('minWordLength', 3),
            maxSuggestions: config.get('maxSuggestions', 5)
        });
        // 创建状态栏
        statusBar = new statusBar_1.SpellCheckerStatusBar(context);
        // 创建诊断管理器
        diagnosticManager = new diagnostics_1.DiagnosticManager(spellChecker, context);
        // 创建文档变化监听器
        changeWatcher = new documentScanner_1.DocumentChangeWatcher();
        changeWatcher.onChange((document, range) => {
            if (diagnosticManager) {
                diagnosticManager.getDiagnosticProvider().updateDiagnostics(document, range);
            }
        });
        // 注册代码动作提供者
        const codeActionProvider = new codeActions_1.SpellCheckCodeActionProvider(spellChecker);
        context.subscriptions.push(vscode.languages.registerCodeActionsProvider({ scheme: 'file' }, codeActionProvider, {
            providedCodeActionKinds: [vscode.CodeActionKind.QuickFix]
        }));
        // 注册悬停提供者
        const hoverProvider = new codeActions_1.SpellCheckHoverProvider(spellChecker);
        context.subscriptions.push(vscode.languages.registerHoverProvider({ scheme: 'file' }, hoverProvider));
        // 注册快速修复命令
        quickFixCommands = new codeActions_1.QuickFixCommands(spellChecker);
        quickFixCommands.registerCommands(context);
        // 注册插件命令
        registerCommands(context);
        // 监听配置变化
        setupConfigurationListener(context);
        // 检查当前活动文档
        checkActiveDocument();
        vscode.window.showInformationMessage('Spell Checker Plus activated successfully!');
    }
    catch (error) {
        console.error('Failed to activate Spell Checker Plus:', error);
        vscode.window.showErrorMessage(`Failed to activate Spell Checker Plus: ${error}`);
    }
}
exports.activate = activate;
/**
 * 插件停用时调用
 */
function deactivate() {
    console.log('Spell Checker Plus is now deactivated!');
    // 清理资源
    if (diagnosticManager) {
        diagnosticManager.dispose();
        diagnosticManager = undefined;
    }
    if (changeWatcher) {
        changeWatcher.dispose();
        changeWatcher = undefined;
    }
    if (statusBar) {
        statusBar.dispose();
        statusBar = undefined;
    }
    spellChecker = undefined;
    dictionaryManager = undefined;
    quickFixCommands = undefined;
}
exports.deactivate = deactivate;
/**
 * 注册插件命令
 */
function registerCommands(context) {
    const commands = [
        // 启用/禁用拼写检查
        vscode.commands.registerCommand('spellChecker.enable', async () => {
            await setSpellCheckEnabled(true);
        }),
        vscode.commands.registerCommand('spellChecker.disable', async () => {
            await setSpellCheckEnabled(false);
        }),
        vscode.commands.registerCommand('spellChecker.toggleSpellCheck', async () => {
            const config = vscode.workspace.getConfiguration('spellChecker');
            const enabled = config.get('enabled', true);
            await setSpellCheckEnabled(!enabled);
        }),
        // 词典管理命令
        vscode.commands.registerCommand('spellChecker.showCustomWords', async () => {
            await showCustomWords();
        }),
        vscode.commands.registerCommand('spellChecker.importDictionary', async () => {
            await importDictionary();
        }),
        vscode.commands.registerCommand('spellChecker.exportDictionary', async () => {
            await exportDictionary();
        }),
        vscode.commands.registerCommand('spellChecker.resetDictionary', async () => {
            await resetDictionary();
        }),
        // 刷新诊断
        vscode.commands.registerCommand('spellChecker.refreshDiagnostics', async (uri) => {
            await refreshDiagnostics(uri);
        })
    ];
    commands.forEach(command => context.subscriptions.push(command));
}
/**
 * 设置拼写检查启用状态
 */
async function setSpellCheckEnabled(enabled) {
    try {
        const config = vscode.workspace.getConfiguration('spellChecker');
        await config.update('enabled', enabled, vscode.ConfigurationTarget.Global);
        if (diagnosticManager) {
            diagnosticManager.setEnabled(enabled);
        }
        if (statusBar) {
            statusBar.setEnabled(enabled);
        }
        const status = enabled ? 'enabled' : 'disabled';
        vscode.window.showInformationMessage(`Spell checking ${status}`);
    }
    catch (error) {
        vscode.window.showErrorMessage(`Failed to ${enabled ? 'enable' : 'disable'} spell checking: ${error}`);
    }
}
/**
 * 显示自定义单词列表
 */
async function showCustomWords() {
    if (!dictionaryManager) {
        vscode.window.showWarningMessage('Dictionary manager not initialized');
        return;
    }
    const customWords = dictionaryManager.getCustomWords();
    if (customWords.length === 0) {
        vscode.window.showInformationMessage('No custom words in dictionary');
        return;
    }
    const selected = await vscode.window.showQuickPick(customWords.map(word => ({
        label: word,
        description: 'Custom word'
    })), {
        placeHolder: 'Select a word to remove or press Escape to cancel',
        canPickMany: false
    });
    if (selected) {
        const action = await vscode.window.showQuickPick(['Remove from dictionary'], {
            placeHolder: `Actions for "${selected.label}"`
        });
        if (action === 'Remove from dictionary') {
            try {
                await dictionaryManager.removeWord(selected.label);
                await refreshDiagnostics();
                vscode.window.showInformationMessage(`Removed "${selected.label}" from dictionary`);
            }
            catch (error) {
                vscode.window.showErrorMessage(`Failed to remove word: ${error}`);
            }
        }
    }
}
/**
 * 导入词典
 */
async function importDictionary() {
    if (!dictionaryManager) {
        vscode.window.showWarningMessage('Dictionary manager not initialized');
        return;
    }
    const files = await vscode.window.showOpenDialog({
        canSelectFiles: true,
        canSelectFolders: false,
        canSelectMany: false,
        filters: {
            'Dictionary files': ['json', 'txt'],
            'All files': ['*']
        }
    });
    if (files && files.length > 0) {
        try {
            await dictionaryManager.importDictionary(files[0].fsPath);
            await refreshDiagnostics();
        }
        catch (error) {
            // 错误已在dictionaryManager中处理
        }
    }
}
/**
 * 导出词典
 */
async function exportDictionary() {
    if (!dictionaryManager) {
        vscode.window.showWarningMessage('Dictionary manager not initialized');
        return;
    }
    const file = await vscode.window.showSaveDialog({
        defaultUri: vscode.Uri.file('custom-dictionary.json'),
        filters: {
            'JSON files': ['json'],
            'Text files': ['txt'],
            'All files': ['*']
        }
    });
    if (file) {
        try {
            await dictionaryManager.exportDictionary(file.fsPath);
        }
        catch (error) {
            // 错误已在dictionaryManager中处理
        }
    }
}
/**
 * 重置词典
 */
async function resetDictionary() {
    if (!dictionaryManager) {
        vscode.window.showWarningMessage('Dictionary manager not initialized');
        return;
    }
    const confirmation = await vscode.window.showWarningMessage('Are you sure you want to reset the custom dictionary? This will remove all custom words.', { modal: true }, 'Yes, Reset');
    if (confirmation === 'Yes, Reset') {
        try {
            await dictionaryManager.resetCustomDictionary();
            await refreshDiagnostics();
        }
        catch (error) {
            // 错误已在dictionaryManager中处理
        }
    }
}
/**
 * 刷新诊断
 */
async function refreshDiagnostics(uri) {
    if (!diagnosticManager) {
        return;
    }
    if (uri) {
        // 刷新指定文档
        const document = vscode.workspace.textDocuments.find(doc => doc.uri.toString() === uri.toString());
        if (document) {
            diagnosticManager.getDiagnosticProvider().updateDiagnostics(document);
        }
    }
    else {
        // 刷新所有打开的文档
        for (const document of vscode.workspace.textDocuments) {
            diagnosticManager.getDiagnosticProvider().updateDiagnostics(document);
        }
    }
}
/**
 * 设置配置监听器
 */
function setupConfigurationListener(context) {
    const configWatcher = vscode.workspace.onDidChangeConfiguration(async (event) => {
        if (event.affectsConfiguration('spellChecker')) {
            await handleConfigurationChange();
        }
    });
    context.subscriptions.push(configWatcher);
}
/**
 * 处理配置变化
 */
async function handleConfigurationChange() {
    if (!spellChecker || !diagnosticManager) {
        return;
    }
    try {
        const config = vscode.workspace.getConfiguration('spellChecker');
        // 更新拼写检查器配置
        spellChecker.updateConfig({
            ignorePatterns: config.get('ignoreRegex', []),
            minWordLength: config.get('minWordLength', 3),
            maxSuggestions: config.get('maxSuggestions', 5)
        });
        // 更新启用状态
        const enabled = config.get('enabled', true);
        diagnosticManager.setEnabled(enabled);
        // 刷新诊断
        await refreshDiagnostics();
    }
    catch (error) {
        console.error('Failed to handle configuration change:', error);
    }
}
/**
 * 检查当前活动文档
 */
function checkActiveDocument() {
    const activeEditor = vscode.window.activeTextEditor;
    if (activeEditor && diagnosticManager) {
        diagnosticManager.getDiagnosticProvider().updateDiagnostics(activeEditor.document);
    }
}
//# sourceMappingURL=extension.js.map