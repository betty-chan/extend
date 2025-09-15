import { distance } from 'fastest-levenshtein';

export interface SpellCheckResult {
    word: string;
    suggestions: string[];
    isCorrect: boolean;
}

export interface Dictionary {
    words: Set<string>;
    addWord(word: string): void;
    removeWord(word: string): void;
    hasWord(word: string): boolean;
}

export class BasicDictionary implements Dictionary {
    public words: Set<string>;

    constructor(initialWords: string[] = []) {
        this.words = new Set(initialWords.map(word => word.toLowerCase()));
    }

    addWord(word: string): void {
        this.words.add(word.toLowerCase());
    }

    removeWord(word: string): void {
        this.words.delete(word.toLowerCase());
    }

    hasWord(word: string): boolean {
        return this.words.has(word.toLowerCase());
    }
}

export class SpellChecker {
    private dictionary: Dictionary;
    private customDictionary: Dictionary;
    private ignorePatterns: RegExp[];
    private minWordLength: number;
    private maxSuggestions: number;

    constructor(
        dictionary: Dictionary,
        customDictionary: Dictionary,
        options: {
            ignorePatterns?: string[];
            minWordLength?: number;
            maxSuggestions?: number;
        } = {}
    ) {
        this.dictionary = dictionary;
        this.customDictionary = customDictionary;
        this.minWordLength = options.minWordLength || 3;
        this.maxSuggestions = options.maxSuggestions || 5;
        
        // 编译忽略模式
        this.ignorePatterns = (options.ignorePatterns || [])
            .map(pattern => {
                try {
                    // 移除前后的斜杠和标志
                    const match = pattern.match(/^\/(.+)\/([gimuy]*)$/);
                    if (match) {
                        return new RegExp(match[1], match[2]);
                    }
                    return new RegExp(pattern);
                } catch (error) {
                    console.warn(`Invalid regex pattern: ${pattern}`);
                    return null;
                }
            })
            .filter((regex): regex is RegExp => regex !== null);
    }

    /**
     * 检查单个单词的拼写
     */
    public checkWord(word: string): SpellCheckResult {
        const cleanWord = this.cleanWord(word);
        
        // 检查是否应该忽略此单词
        if (this.shouldIgnoreWord(cleanWord)) {
            return {
                word: cleanWord,
                suggestions: [],
                isCorrect: true
            };
        }

        // 检查词典中是否存在
        const isInDictionary = this.dictionary.hasWord(cleanWord);
        const isInCustomDictionary = this.customDictionary.hasWord(cleanWord);
        
        if (isInDictionary || isInCustomDictionary) {
            return {
                word: cleanWord,
                suggestions: [],
                isCorrect: true
            };
        }

        // 生成拼写建议
        const suggestions = this.generateSuggestions(cleanWord);
        
        return {
            word: cleanWord,
            suggestions,
            isCorrect: false
        };
    }

    /**
     * 检查一段文本中的所有单词
     */
    public checkText(text: string): Map<string, SpellCheckResult> {
        const results = new Map<string, SpellCheckResult>();
        const words = this.extractWords(text);
        
        for (const word of words) {
            if (!results.has(word)) {
                results.set(word, this.checkWord(word));
            }
        }
        
        return results;
    }

    /**
     * 添加单词到自定义词典
     */
    public addToCustomDictionary(word: string): void {
        const cleanWord = this.cleanWord(word);
        this.customDictionary.addWord(cleanWord);
    }

    /**
     * 从自定义词典移除单词
     */
    public removeFromCustomDictionary(word: string): void {
        const cleanWord = this.cleanWord(word);
        this.customDictionary.removeWord(cleanWord);
    }

    /**
     * 从文本中提取单词
     */
    private extractWords(text: string): string[] {
        // 使用正则表达式提取单词（字母组成）
        const wordRegex = /\b[a-zA-Z]+\b/g;
        const matches = text.match(wordRegex);
        return matches ? [...new Set(matches)] : [];
    }

    /**
     * 清理单词（移除标点符号等）
     */
    private cleanWord(word: string): string {
        return word.replace(/[^\w]/g, '').toLowerCase();
    }

    /**
     * 检查是否应该忽略这个单词
     */
    private shouldIgnoreWord(word: string): boolean {
        // 长度过短
        if (word.length < this.minWordLength) {
            return true;
        }

        // 检查忽略模式
        for (const pattern of this.ignorePatterns) {
            if (pattern.test(word)) {
                return true;
            }
        }

        // 全部为大写字母（可能是缩写）
        if (word === word.toUpperCase() && word.length >= 2) {
            return true;
        }

        // 包含数字
        if (/\d/.test(word)) {
            return true;
        }

        return false;
    }

    /**
     * 生成拼写建议
     */
    private generateSuggestions(word: string): string[] {
        const suggestions: Array<{ word: string; distance: number }> = [];
        
        // 从主词典生成建议
        this.addSuggestionsFromDictionary(word, this.dictionary.words, suggestions);
        
        // 从自定义词典生成建议
        this.addSuggestionsFromDictionary(word, this.customDictionary.words, suggestions);
        
        // 按距离排序并返回前N个
        return suggestions
            .sort((a, b) => a.distance - b.distance)
            .slice(0, this.maxSuggestions)
            .map(s => s.word);
    }

    /**
     * 从指定词典添加建议
     */
    private addSuggestionsFromDictionary(
        word: string,
        dictionary: Set<string>,
        suggestions: Array<{ word: string; distance: number }>
    ): void {
        for (const dictWord of dictionary) {
            // 只考虑长度相近的单词
            if (Math.abs(dictWord.length - word.length) <= 2) {
                const dist = distance(word, dictWord);
                
                // 只添加距离合理的建议
                if (dist <= Math.max(2, Math.floor(word.length / 3))) {
                    suggestions.push({ word: dictWord, distance: dist });
                }
            }
        }
    }

    /**
     * 更新配置
     */
    public updateConfig(options: {
        ignorePatterns?: string[];
        minWordLength?: number;
        maxSuggestions?: number;
    }): void {
        if (options.minWordLength !== undefined) {
            this.minWordLength = options.minWordLength;
        }
        
        if (options.maxSuggestions !== undefined) {
            this.maxSuggestions = options.maxSuggestions;
        }
        
        if (options.ignorePatterns !== undefined) {
            this.ignorePatterns = options.ignorePatterns
                .map(pattern => {
                    try {
                        const match = pattern.match(/^\/(.+)\/([gimuy]*)$/);
                        if (match) {
                            return new RegExp(match[1], match[2]);
                        }
                        return new RegExp(pattern);
                    } catch (error) {
                        console.warn(`Invalid regex pattern: ${pattern}`);
                        return null;
                    }
                })
                .filter((regex): regex is RegExp => regex !== null);
        }
    }
}