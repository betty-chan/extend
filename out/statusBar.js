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
exports.SpellCheckerStatusBar = void 0;
const vscode = __importStar(require("vscode"));
class SpellCheckerStatusBar {
    constructor(context) {
        this.enabled = true;
        this.errorCount = 0;
        // 创建状态栏项目
        this.statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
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
    updateStatusBar() {
        if (this.enabled) {
            if (this.errorCount > 0) {
                this.statusBarItem.text = `$(error) ${this.errorCount} spelling errors`;
                this.statusBarItem.backgroundColor = new vscode.ThemeColor('statusBarItem.errorBackground');
            }
            else {
                this.statusBarItem.text = '$(check) Spell Check';
                this.statusBarItem.backgroundColor = undefined;
            }
        }
        else {
            this.statusBarItem.text = '$(circle-slash) Spell Check Disabled';
            this.statusBarItem.backgroundColor = undefined;
        }
    }
    /**
     * 设置错误计数
     */
    setErrorCount(count) {
        this.errorCount = count;
        this.updateStatusBar();
    }
    /**
     * 设置启用状态
     */
    setEnabled(enabled) {
        this.enabled = enabled;
        this.updateStatusBar();
    }
    /**
     * 显示状态栏
     */
    show() {
        this.statusBarItem.show();
    }
    /**
     * 隐藏状态栏
     */
    hide() {
        this.statusBarItem.hide();
    }
    /**
     * 释放资源
     */
    dispose() {
        this.statusBarItem.dispose();
    }
}
exports.SpellCheckerStatusBar = SpellCheckerStatusBar;
//# sourceMappingURL=statusBar.js.map