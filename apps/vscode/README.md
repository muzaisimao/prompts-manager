# Prompts Manager

以 Jupyter Notebook 风格管理项目中的 `PROMPT.md` / `PROMPTS.md`（不区分大小写）提示词文件。

## 功能

- 打开 `PROMPT.md` / `PROMPTS.md` 自动以 Notebook 视图展示，标题栏可随时切换「以文本打开」
- 每个提示词块独立编辑、折叠、拖拽排序、字数统计
- 工具条支持一键复制（草稿可自动标记为已发送）、切换状态、编辑标题/分组/标签、上移/下移、克隆、删除撤销
- Jupyter 风格快捷键：`Enter`/`Esc`、`↑`/`↓`、`A`/`B`、`C`、`D D`、`Ctrl/Cmd+F`
- 左侧资源管理器中提供 **Prompts** 视图，快速浏览与新建 `PROMPT.md`

## 文件格式

块之间用独占一行的 `---` 分隔，块开头支持可选 frontmatter（`title`、`status`、`group`、`tags`），正文水平线请使用 `***` 或 `___`。
