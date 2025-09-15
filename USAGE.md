# VSCode Spell Checker Plus - 使用说明

## 🎉 恭喜！拼写检查插件开发完成

您已经成功创建了一个功能完整的VSCode拼写检查插件！

## 📁 项目结构

```
spell-checker-plus/
├── src/                    # 源代码目录
│   ├── extension.ts        # 插件主入口文件
│   ├── spellChecker.ts     # 拼写检查核心逻辑
│   ├── diagnostics.ts     # 诊断和高亮显示
│   ├── codeActions.ts     # 快速修复和建议
│   ├── dictionaryManager.ts # 词典管理
│   ├── documentScanner.ts  # 文档扫描和单词提取
│   └── statusBar.ts       # 状态栏显示
├── resources/              # 资源文件
│   └── dictionary.json     # 基础英文词典
├── out/                    # 编译输出目录
├── .vscode/               # VSCode配置
│   ├── launch.json        # 调试配置
│   └── tasks.json         # 任务配置
└── test-document.md       # 测试文档
```

## 🚀 如何运行和测试插件

### 1. 在开发环境中运行

1. 在VSCode中打开项目目录
2. 按 `F5` 或点击 "Run Extension" 启动调试
3. 会打开一个新的VSCode窗口（Extension Development Host）
4. 在新窗口中打开 `test-document.md` 文件
5. 您应该能看到拼写错误被高亮显示

### 2. 测试功能

#### 基本功能测试：
- ✅ 打开测试文档，查看拼写错误高亮
- ✅ 右键点击错误单词，查看建议和快速修复
- ✅ 查看状态栏显示的错误计数
- ✅ 使用命令面板切换拼写检查开关

#### 高级功能测试：
- ✅ 添加单词到自定义词典
- ✅ 从自定义词典移除单词
- ✅ 悬停查看拼写建议
- ✅ 在不同文件类型中测试（.ts, .js, .py, .html等）

### 3. 命令使用

通过命令面板（Ctrl+Shift+P）使用以下命令：

- `Spell Checker: Enable` - 启用拼写检查
- `Spell Checker: Disable` - 禁用拼写检查
- `Spell Checker: Toggle Spell Check` - 切换拼写检查状态
- `Spell Checker: Add to Dictionary` - 添加单词到词典
- `Spell Checker: Remove from Dictionary` - 从词典移除单词

## ⚙️ 配置选项

在VSCode设置中搜索 "spellChecker" 可以找到以下配置：

```json
{
  "spellChecker.enabled": true,           // 启用/禁用拼写检查
  "spellChecker.language": "en",          // 词典语言
  "spellChecker.customWords": [],         // 自定义单词列表
  "spellChecker.minWordLength": 3,        // 最小检查单词长度
  "spellChecker.maxSuggestions": 5,       // 最大建议数量
  "spellChecker.ignoreRegex": [           // 忽略的正则模式
    "/\\b[A-Z]{2,}\\b/g",                // 大写缩写
    "/\\b\\d+\\b/g"                      // 纯数字
  ]
}
```

## 📦 打包和发布

### 1. 安装打包工具

```bash
npm install -g @vscode/vsce
```

### 2. 打包插件

```bash
npm run package
```

这将创建一个 `.vsix` 文件，可以手动安装到VSCode中。

### 3. 安装本地包

```bash
code --install-extension spell-checker-plus-1.0.0.vsix
```

## 🔧 开发和调试

### 编译项目
```bash
npm run compile
```

### 监视模式编译
```bash
npm run watch
```

### 调试
- 按 F5 启动调试模式
- 在源代码中设置断点
- 使用开发者工具调试

## 🌟 主要特性

1. **实时拼写检查** - 在您输入时检查拼写
2. **智能建议** - 基于编辑距离算法的拼写建议
3. **自定义词典** - 添加您的专业术语和常用词
4. **多文件类型支持** - 支持多种编程语言和文档格式
5. **上下文感知** - 智能忽略代码注释和字符串
6. **快速修复** - 一键修复拼写错误
7. **状态栏集成** - 显示错误计数和状态
8. **可配置设置** - 灵活的配置选项

## 🐛 故障排除

### 常见问题：

1. **插件无法启动**
   - 检查VSCode版本是否 >= 1.74.0
   - 重新编译项目：`npm run compile`

2. **拼写检查不工作**
   - 检查插件是否启用
   - 查看状态栏显示
   - 检查文件类型是否支持

3. **词典文件找不到**
   - 确保 `resources/dictionary.json` 文件存在
   - 重新安装依赖：`npm install`

## 🎯 后续改进建议

1. **多语言支持** - 添加其他语言词典
2. **语法检查** - 扩展到语法检查功能
3. **云词典同步** - 支持云端词典同步
4. **团队词典** - 支持团队共享自定义词典
5. **性能优化** - 对大文件的性能优化

## 📝 开发笔记

这个插件使用了以下技术栈：
- TypeScript - 类型安全的开发
- VSCode Extension API - 插件开发框架
- fastest-levenshtein - 字符串相似度算法
- Node.js fs模块 - 文件系统操作

祝您使用愉快！🎊