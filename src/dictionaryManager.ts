import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import { BasicDictionary } from './spellChecker';

export interface DictionaryManager {
    loadDictionary(): Promise<BasicDictionary>;
    saveDictionary(dictionary: BasicDictionary): Promise<void>;
    addWord(word: string): Promise<void>;
    removeWord(word: string): Promise<void>;
    getCustomWords(): string[];
}

export class UserDictionaryManager implements DictionaryManager {
    private extensionPath: string;
    private dictionaryPath: string;
    private customDictionaryPath: string;
    private baseDictionary: BasicDictionary;
    private customDictionary: BasicDictionary;

    constructor(context: vscode.ExtensionContext) {
        this.extensionPath = context.extensionPath;
        this.dictionaryPath = path.join(this.extensionPath, 'resources', 'dictionary.json');
        this.customDictionaryPath = path.join(context.globalStorageUri.fsPath, 'custom-dictionary.json');
        this.baseDictionary = new BasicDictionary();
        this.customDictionary = new BasicDictionary();
        
        // 确保存储目录存在
        this.ensureStorageDirectory();
    }

    /**
     * 加载词典
     */
    public async loadDictionary(): Promise<BasicDictionary> {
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
            
            return new BasicDictionary(combinedWords);
        } catch (error) {
            console.error('Failed to load dictionary:', error);
            throw error;
        }
    }

    /**
     * 保存自定义词典
     */
    public async saveDictionary(dictionary: BasicDictionary): Promise<void> {
        try {
            const customWords = Array.from(dictionary.words).filter(word => 
                !this.baseDictionary.hasWord(word)
            );
            
            await fs.promises.writeFile(
                this.customDictionaryPath,
                JSON.stringify(customWords, null, 2),
                'utf8'
            );
            
            // 更新内存中的自定义词典
            this.customDictionary = new BasicDictionary(customWords);
        } catch (error) {
            console.error('Failed to save custom dictionary:', error);
            throw error;
        }
    }

    /**
     * 添加单词到自定义词典
     */
    public async addWord(word: string): Promise<void> {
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
    public async removeWord(word: string): Promise<void> {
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
    public getCustomWords(): string[] {
        return Array.from(this.customDictionary.words);
    }

    /**
     * 获取基础词典
     */
    public getBaseDictionary(): BasicDictionary {
        return this.baseDictionary;
    }

    /**
     * 获取自定义词典
     */
    public getCustomDictionary(): BasicDictionary {
        return this.customDictionary;
    }

    /**
     * 导入词典文件
     */
    public async importDictionary(filePath: string): Promise<void> {
        try {
            const content = await fs.promises.readFile(filePath, 'utf8');
            let words: string[] = [];

            // 尝试解析JSON
            try {
                words = JSON.parse(content);
                if (!Array.isArray(words)) {
                    throw new Error('Invalid format');
                }
            } catch {
                // 如果不是JSON，按行分割
                words = content.split('\n')
                    .map(line => line.trim())
                    .filter(line => line.length > 0);
            }

            // 验证并添加单词
            const addedWords: string[] = [];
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
        } catch (error) {
            vscode.window.showErrorMessage(`Failed to import dictionary: ${error}`);
            throw error;
        }
    }

    /**
     * 导出自定义词典
     */
    public async exportDictionary(filePath: string): Promise<void> {
        try {
            const customWords = Array.from(this.customDictionary.words);
            await fs.promises.writeFile(
                filePath,
                JSON.stringify(customWords, null, 2),
                'utf8'
            );
            
            vscode.window.showInformationMessage(`Exported ${customWords.length} words to ${filePath}`);
        } catch (error) {
            vscode.window.showErrorMessage(`Failed to export dictionary: ${error}`);
            throw error;
        }
    }

    /**
     * 重置自定义词典
     */
    public async resetCustomDictionary(): Promise<void> {
        try {
            this.customDictionary = new BasicDictionary();
            await this.saveCustomDictionary();
            await this.updateConfiguration();
            
            vscode.window.showInformationMessage('Custom dictionary has been reset');
        } catch (error) {
            vscode.window.showErrorMessage(`Failed to reset custom dictionary: ${error}`);
            throw error;
        }
    }

    /**
     * 加载基础词典
     */
    private async loadBaseDictionary(): Promise<void> {
        try {
            const content = await fs.promises.readFile(this.dictionaryPath, 'utf8');
            const words = JSON.parse(content);
            this.baseDictionary = new BasicDictionary(words);
        } catch (error) {
            console.error('Failed to load base dictionary:', error);
            // 使用空词典作为后备
            this.baseDictionary = new BasicDictionary();
        }
    }

    /**
     * 加载自定义词典
     */
    private async loadCustomDictionary(): Promise<void> {
        try {
            if (fs.existsSync(this.customDictionaryPath)) {
                const content = await fs.promises.readFile(this.customDictionaryPath, 'utf8');
                const words = JSON.parse(content);
                this.customDictionary = new BasicDictionary(words);
            } else {
                // 从配置中加载自定义单词
                await this.loadFromConfiguration();
            }
        } catch (error) {
            console.error('Failed to load custom dictionary:', error);
            // 尝试从配置加载
            await this.loadFromConfiguration();
        }
    }

    /**
     * 从VSCode配置加载自定义单词
     */
    private async loadFromConfiguration(): Promise<void> {
        try {
            const config = vscode.workspace.getConfiguration('spellChecker');
            const customWords = config.get<string[]>('customWords', []);
            this.customDictionary = new BasicDictionary(customWords);
        } catch (error) {
            console.error('Failed to load from configuration:', error);
            this.customDictionary = new BasicDictionary();
        }
    }

    /**
     * 保存自定义词典到文件
     */
    private async saveCustomDictionary(): Promise<void> {
        const customWords = Array.from(this.customDictionary.words);
        await fs.promises.writeFile(
            this.customDictionaryPath,
            JSON.stringify(customWords, null, 2),
            'utf8'
        );
    }

    /**
     * 更新VSCode配置
     */
    private async updateConfiguration(): Promise<void> {
        try {
            const config = vscode.workspace.getConfiguration('spellChecker');
            const customWords = Array.from(this.customDictionary.words);
            await config.update('customWords', customWords, vscode.ConfigurationTarget.Global);
        } catch (error) {
            console.error('Failed to update configuration:', error);
        }
    }

    /**
     * 确保存储目录存在
     */
    private ensureStorageDirectory(): void {
        try {
            const storageDir = path.dirname(this.customDictionaryPath);
            if (!fs.existsSync(storageDir)) {
                fs.mkdirSync(storageDir, { recursive: true });
            }
        } catch (error) {
            console.error('Failed to create storage directory:', error);
        }
    }
}