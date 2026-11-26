# Zotero Paper Agent

把 Codex 接入 Zotero 阅读器，用论文原文做问答、图表解读、方法对比和阅读笔记。本项目提供一套安装流程、实时模型检查命令和可复用的中文论文阅读模板。

## 安装

1. 安装 [Zotero](https://www.zotero.org/download/)、[Node.js 20 或更新版本](https://nodejs.org/)和 [Git](https://git-scm.com/install/)。
2. 从 [LLM-for-Zotero Releases](https://github.com/yilewang/llm-for-zotero/releases/latest) 下载插件的 `.xpi`。在 Zotero 中打开 **工具 → 插件**，从齿轮菜单选择 **从文件安装插件**，选中下载的文件。
3. 在终端安装 Codex。macOS 和 Linux 可运行 `npm install -g @openai/codex@latest`。Windows 在 PowerShell 运行 `winget install OpenAI.Codex`。安装后登录 Codex，再安装本项目。

   ```sh
   codex login
   npm install -g "git+https://github.com/luckymonkey-monkey/Zotero_paper_agent.git"
   zotero-paper-agent doctor
   ```

4. 打开 **Zotero 设置 → llm-for-zotero → Agent**，添加或启用 **Codex**。点击模型旁的 **刷新**。需要指定 CLI 时，在 **高级 → Codex CLI 路径** 填入 `doctor` 输出的可执行文件路径。
5. 打开一篇 PDF，在 Zotero 的聊天框里把运行时切换为 **Codex**，选择模型开始阅读。

## 使用

| 想做什么 | 命令 |
| --- | --- |
| 查看调用的 Codex 路径、版本和模型 | `zotero-paper-agent doctor` |
| 查询 Codex App Server 当前提供的模型 | `zotero-paper-agent models` |
| 让命令使用与 Zotero 相同的指定路径 | `zotero-paper-agent models --codex "/path/to/codex"` |
| 浏览论文阅读模板 | `zotero-paper-agent prompt` |
| 输出创新点评估模板 | `zotero-paper-agent prompt novelty` |

将模板输出粘贴到 Zotero 聊天框即可使用。模板包括[论文速读](prompts/overview.md)、[创新与消融](prompts/novelty.md)、[多论文比较](prompts/compare.md)和[阅读笔记](prompts/note.md)。做跨论文比较时，先把要比较的论文加入对话上下文。

更新 CLI 后，重启 Zotero 再刷新模型列表。Windows 可用 `--codex` 指定独立版 `codex.exe` 的路径。

## 开发

```sh
git clone https://github.com/luckymonkey-monkey/Zotero_paper_agent.git
cd Zotero_paper_agent
npm test
node bin/zotero-paper-agent.js --help
```

Zotero 阅读界面由 [LLM-for-Zotero](https://github.com/yilewang/llm-for-zotero) 提供。模型目录来自 [Codex CLI App Server](https://developers.openai.com/codex/app-server)。

本项目采用 [GPL-3.0](LICENSE)。
