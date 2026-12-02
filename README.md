# Prompts Manager

用 Notebook 的方式管理 AI 提示词。

发给 AI 之前，先在这里写好、改好，再一键复制。每条提示词都是一个独立的块，可以标记状态、分组、打标签，可以快速筛选和搜索。文件依旧是普通 markdown，跟随项目一起版本管理。

- **桌面端**：Windows / macOS (Apple Silicon)
- **VSCode 扩展**：打开 `PROMPT.md` 即为 Notebook 界面

## 支持的文件

`PROMPT.md`、`PROMPTS.md`、`prompt.md`、`prompts.md`（不区分大小写）

## 文件格式

块之间用独占一行的 `---` 分隔，块开头可以写可选的 frontmatter：

```markdown
---
title: 前端 eslint 统一
status: sent
group: 0.0.2
tags: [前端, eslint]
---

1. 前端eslint，tsconfig
2. AI注释清理

---

没有 frontmatter 也可以，默认是草稿
```

| 字段 | 说明 |
|---|---|
| `title` | 标题，不填则显示正文首行 |
| `status` | `draft` 草稿 / `sent` 已发送 / `archived` 归档 |
| `group` | 分组，例如版本号、模块名 |
| `tags` | 标签 |

- 正文里需要水平线时请用 `***` 或 `___`
- 已有的只用 `---` 分隔的文件可以直接打开，无需修改

## 功能

- 块工具条：复制、上移 / 下移、克隆、删除（可撤销）
- 状态下拉选择（草稿 / 已发送 / 已归档），复制草稿后可自动标记为已发送
- 块间快速插入、拖拽排序、折叠、字数与行数统计
- Jupyter 风格快捷键：`A` / `B` 插入、`DD` 删除、`C` 复制、`Enter` / `Esc` 切换编辑
- 顶部统一搜索与过滤：按标题/正文/分组/标签搜索，支持结果定位、块级高亮及「仅看匹配 / 显示全部」切换
- 桌面端：多项目工作区、跨项目全局搜索、自动保存、外部修改自动重载、浅色/深色主题与编辑器字体设置
- VSCode 扩展：默认接管提示词文件（右上角可随时切回文本编辑器），资源管理器展开查看块列表并点击跳转

## 安装

从 [Releases](https://github.com/muzaisimao/prompts-manager/releases) 下载桌面端安装包：

- **Windows**：`*-setup.exe`
- **macOS (Apple Silicon)**：`*_aarch64.dmg`
- **VSCode 扩展**：在 [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=muzaisimao.prompts-manager) 搜索 **Prompts Manager** 安装，或下载 Release 中的 `.vsix` 后执行 `code --install-extension prompts-manager-x.y.z.vsix`

### macOS 提示「已损坏，无法打开。你应该将它移到废纸篓」解决办法

应用暂未购买 Apple 开发者证书签名，macOS 的 Gatekeeper 会拦截从网络下载的未签名应用。按以下步骤解除隔离即可正常打开：

1. 打开 `.dmg`，将 **Prompts Manager.app** 拖入「应用程序（Applications）」文件夹
2. 打开「终端（Terminal）」，执行以下命令清除隔离属性：

```bash
xattr -cr "/Applications/Prompts Manager.app"
```

（若提示权限不足，请改用 `sudo xattr -rd com.apple.quarantine "/Applications/Prompts Manager.app"` 并输入开机密码）

3. 重新打开 **Prompts Manager**；如系统仍提示拦截，前往 **系统设置 → 隐私与安全性**，在底部点击「仍要打开」即可

## 开发

环境：Node（见 `.nvmrc`）、pnpm、Rust stable。

```bash
pnpm install
pnpm dev:desktop     # 桌面端
pnpm dev:vscode      # VSCode 扩展，之后在 VSCode 中按 F5
pnpm test
pnpm build
```

## License

MIT
