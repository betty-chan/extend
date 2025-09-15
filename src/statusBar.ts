import * as vscode from 'vscode';

export class SpellCheckerStatusBar {
    private statusBarItem: vscode.StatusBarItem;
    private enabled: boolean = true;
    private errorCount: number = 0;
    
    constructor(context: vscode.ExtensionContext) {
        // 创建状态栏项目
        this.statusBarItem = vscode.window.createStatusBarItem(
            vscode.StatusBarAlignment.Right, 
            100
        );
        
        // 设置状态栏项目属性
        this.statusBarItem.command = 'spellChecker.toggleSpellCheck';
        this.statusBarItem.tooltip = 'Click to toggle spell checking';
        
        context.subscriptions.push(this.statusBarItem);
        
        // 初始显示
        this.updateStatusBar();
        this.statusBarItem.show();
    }
    
    /**
     * 更新状态栏显示
     */
    public updateStatusBar(): void {
        if (this.enabled) {
            if (this.errorCount > 0) {
                this.statusBarItem.text = `$(error) ${this.errorCount} spelling errors`;
                this.statusBarItem.backgroundColor = new vscode.ThemeColor('statusBarItem.errorBackground');
            } else {
                this.statusBarItem.text = '$(check) Spell Check';
                this.statusBarItem.backgroundColor = undefined;
            }
        } else {
            this.statusBarItem.text = '$(circle-slash) Spell Check Disabled';
            this.statusBarItem.backgroundColor = undefined;
        }
    }
    
    /**
     * 设置错误计数
     */
    public setErrorCount(count: number): void {
        this.errorCount = count;
        this.updateStatusBar();
    }
    
    /**
     * 设置启用状态
     */
    public setEnabled(enabled: boolean): void {
        this.enabled = enabled;
        this.updateStatusBar();
    }
    
    /**
     * 显示状态栏
     */
    public show(): void {
        this.statusBarItem.show();
    }
    
    /**
     * 隐藏状态栏
     */
    public hide(): void {
        this.statusBarItem.hide();
    }
    
    /**
     * 释放资源
     */
    public dispose(): void {
        this.statusBarItem.dispose();
    }
}