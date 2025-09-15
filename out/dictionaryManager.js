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
exports.UserDictionaryManager = void 0;
const vscode = __importStar(require("vscode"));
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const spellChecker_1 = require("./spellChecker");
class UserDictionaryManager {
    constructor(context) {
        this.extensionPath = context.extensionPath;
        this.dictionaryPath = path.join(this.extensionPath, 'resources', 'dictionary.json');
        this.customDictionaryPath = path.join(context.globalStorageUri.fsPath, 'custom-dictionary.json');
        this.baseDictionary = new spellChecker_1.BasicDictionary();
        this.customDictionary = new spellChecker_1.BasicDictionary();
        // 确保存储目录存在
        this.ensureStorageDirectory();
    }
    /**
     * 加载词典
     */
    async loadDictionary() {
        try {
            // 加载基础词典
            await this.loadBaseDictionary();
            // 加载自定义词典
            await this.loadCustomDictionary();
            // 合并词典
            const combinedWords = [
                ...Array.from(this.baseDictionary.words),
                ...Array.from(this.customDictionary.words)
            ];
            return new spellChecker_1.BasicDictionary(combinedWords);
        }
        catch (error) {
            console.error('Failed to load dictionary:', error);
            throw error;
        }
    }
    /**
     * 保存自定义词典
     */
    async saveDictionary(dictionary) {
        try {
            const customWords = Array.from(dictionary.words).filter(word => !this.baseDictionary.hasWord(word));
            await fs.promises.writeFile(this.customDictionaryPath, JSON.stringify(customWords, null, 2), 'utf8');
            // 更新内存中的自定义词典
            this.customDictionary = new spellChecker_1.BasicDictionary(customWords);
        }
        catch (error) {
            console.error('Failed to save custom dictionary:', error);
            throw error;
        }
    }
    /**
     * 添加单词到自定义词典
     */
    async addWord(word) {
        if (!word || word.trim().length === 0) {
            throw new Error('Word cannot be empty');
        }
        const cleanWord = word.trim().toLowerCase();
        // 检查是否已在基础词典中
        if (this.baseDictionary.hasWord(cleanWord)) {
            throw new Error(`"${cleanWord}" is already in the base dictionary`);
        }
        // 检查是否已在自定义词典中
        if (this.customDictionary.hasWord(cleanWord)) {
            throw new Error(`"${cleanWord}" is already in the custom dictionary`);
        }
        // 添加到自定义词典
        this.customDictionary.addWord(cleanWord);
        // 保存到文件
        await this.saveCustomDictionary();
        // 更新配置
        await this.updateConfiguration();
    }
    /**
     * 从自定义词典移除单词
     */
    async removeWord(word) {
        if (!word || word.trim().length === 0) {
            throw new Error('Word cannot be empty');
        }
        const cleanWord = word.trim().toLowerCase();
        // 检查是否在自定义词典中
        if (!this.customDictionary.hasWord(cleanWord)) {
            throw new Error(`"${cleanWord}" is not in the custom dictionary`);
        }
        // 从自定义词典移除
        this.customDictionary.removeWord(cleanWord);
        // 保存到文件
        await this.saveCustomDictionary();
        // 更新配置
        await this.updateConfiguration();
    }
    /**
     * 获取自定义单词列表
     */
    getCustomWords() {
        return Array.from(this.customDictionary.words);
    }
    /**
     * 获取基础词典
     */
    getBaseDictionary() {
        return this.baseDictionary;
    }
    /**
     * 获取自定义词典
     */
    getCustomDictionary() {
        return this.customDictionary;
    }
    /**
     * 导入词典文件
     */
    async importDictionary(filePath) {
        try {
            const content = await fs.promises.readFile(filePath, 'utf8');
            let words = [];
            // 尝试解析JSON
            try {
                words = JSON.parse(content);
                if (!Array.isArray(words)) {
                    throw new Error('Invalid format');
                }
            }
            catch {
                // 如果不是JSON，按行分割
                words = content.split('\n')
                    .map(line => line.trim())
                    .filter(line => line.length > 0);
            }
            // 验证并添加单词
            const addedWords = [];
            for (const word of words) {
                const cleanWord = word.trim().toLowerCase();
                if (cleanWord && !this.customDictionary.hasWord(cleanWord) && !this.baseDictionary.hasWord(cleanWord)) {
                    this.customDictionary.addWord(cleanWord);
                    addedWords.push(cleanWord);
                }
            }
            if (addedWords.length > 0) {
                await this.saveCustomDictionary();
                await this.updateConfiguration();
            }
            vscode.window.showInformationMessage(`Imported ${addedWords.length} words to custom dictionary`);
        }
        catch (error) {
            vscode.window.showErrorMessage(`Failed to import dictionary: ${error}`);
            throw error;
        }
    }
    /**
     * 导出自定义词典
     */
    async exportDictionary(filePath) {
        try {
            const customWords = Array.from(this.customDictionary.words);
            await fs.promises.writeFile(filePath, JSON.stringify(customWords, null, 2), 'utf8');
            vscode.window.showInformationMessage(`Exported ${customWords.length} words to ${filePath}`);
        }
        catch (error) {
            vscode.window.showErrorMessage(`Failed to export dictionary: ${error}`);
            throw error;
        }
    }
    /**
     * 重置自定义词典
     */
    async resetCustomDictionary() {
        try {
            this.customDictionary = new spellChecker_1.BasicDictionary();
            await this.saveCustomDictionary();
            await this.updateConfiguration();
            vscode.window.showInformationMessage('Custom dictionary has been reset');
        }
        catch (error) {
            vscode.window.showErrorMessage(`Failed to reset custom dictionary: ${error}`);
            throw error;
        }
    }
    /**
     * 加载基础词典
     */
    async loadBaseDictionary() {
        try {
            const content = await fs.promises.readFile(this.dictionaryPath, 'utf8');
            const words = JSON.parse(content);
            this.baseDictionary = new spellChecker_1.BasicDictionary(words);
        }
        catch (error) {
            console.error('Failed to load base dictionary:', error);
            // 使用空词典作为后备
            this.baseDictionary = new spellChecker_1.BasicDictionary();
        }
    }
    /**
     * 加载自定义词典
     */
    async loadCustomDictionary() {
        try {
            if (fs.existsSync(this.customDictionaryPath)) {
                const content = await fs.promises.readFile(this.customDictionaryPath, 'utf8');
                const words = JSON.parse(content);
                this.customDictionary = new spellChecker_1.BasicDictionary(words);
            }
            else {
                // 从配置中加载自定义单词
                await this.loadFromConfiguration();
            }
        }
        catch (error) {
            console.error('Failed to load custom dictionary:', error);
            // 尝试从配置加载
            await this.loadFromConfiguration();
        }
    }
    /**
     * 从VSCode配置加载自定义单词
     */
    async loadFromConfiguration() {
        try {
            const config = vscode.workspace.getConfiguration('spellChecker');
            const customWords = config.get('customWords', []);
            this.customDictionary = new spellChecker_1.BasicDictionary(customWords);
        }
        catch (error) {
            console.error('Failed to load from configuration:', error);
            this.customDictionary = new spellChecker_1.BasicDictionary();
        }
    }
    /**
     * 保存自定义词典到文件
     */
    async saveCustomDictionary() {
        const customWords = Array.from(this.customDictionary.words);
        await fs.promises.writeFile(this.customDictionaryPath, JSON.stringify(customWords, null, 2), 'utf8');
    }
    /**
     * 更新VSCode配置
     */
    async updateConfiguration() {
        try {
            const config = vscode.workspace.getConfiguration('spellChecker');
            const customWords = Array.from(this.customDictionary.words);
            await config.update('customWords', customWords, vscode.ConfigurationTarget.Global);
        }
        catch (error) {
            console.error('Failed to update configuration:', error);
        }
    }
    /**
     * 确保存储目录存在
     */
    ensureStorageDirectory() {
        try {
            const storageDir = path.dirname(this.customDictionaryPath);
            if (!fs.existsSync(storageDir)) {
                fs.mkdirSync(storageDir, { recursive: true });
            }
        }
        catch (error) {
            console.error('Failed to create storage directory:', error);
        }
    }
}
exports.UserDictionaryManager = UserDictionaryManager;
//# sourceMappingURL=dictionaryManager.js.map