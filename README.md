# Prompts Manager

用 Notebook 的方式管理 AI 提示词。

发给 AI 之前，先在这里写好、改好，再一键复制。每条提示词都是一个独立的块，可以标记状态、分组、打标签，可以快速筛选和搜索。文件依旧是普通 markdown，跟随项目一起版本管理。

- **桌面端**：Windows / macOS (Apple Silicon)
- **VSCode 扩展**：打开 `PROMPT.md` 即为 Notebook 界面

<!-- TODO: 截图 -->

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

- 块工具条：复制、状态切换、上移 / 下移、克隆、删除（可撤销）
- 块间快速插入、拖拽排序、折叠、字数统计
- 复制后草稿自动标记为已发送
- Jupyter 风格快捷键：`A` / `B` 插入、`DD` 删除、`C` 复制、`Enter` / `Esc` 切换编辑
- 按关键字、状态、标签、分组筛选
- 桌面端：多项目工作区、跨项目全局搜索、自动保存、外部修改自动重载
- 跟随系统 / 编辑器的浅色、深色主题

## 安装

从 [Releases](../../releases) 下载：

- Windows：`*-setup.exe`
- macOS (Apple Silicon)：`*_aarch64.dmg`
- VSCode：在扩展市场搜索 **Prompts Manager**，或下载 `.vsix` 后执行 `code --install-extension prompts-manager-x.y.z.vsix`

> [!NOTE]
> 安装包暂未签名。macOS 提示「已损坏」时，拖入「应用程序」后执行：
>
> ```bash
> xattr -cr "/Applications/Prompts Manager.app"
> ```

## 开发

环境：Node（见 `.nvmrc`）、pnpm、Rust stable。

```bash
pnpm install
pnpm dev:desktop     # 桌面端
pnpm dev:vscode      # VSCode 扩展，之后在 VSCode 中按 F5
pnpm test
pnpm build
```

项目结构、规范见 [AGENTS.md](AGENTS.md)，需求与任务见 [docs/spec.md](docs/spec.md)。

## 发布

1. 更新三端版本：`pnpm sync-version x.y.z`
2. 提交改动并推送 tag：`git tag vx.y.z && git push origin vx.y.z`
3. GitHub Actions（`.github/workflows/release.yml`）自动构建并上传 Windows `*-setup.exe`、macOS ARM `*_aarch64.dmg`、VSCode `*.vsix` 到同一个 GitHub Release，并在配置对应 Secret 时自动发布到扩展市场

在 GitHub 仓库 `Settings -> Secrets and variables -> Actions` 中配置（未配置时自动跳过对应市场发布，不影响 GitHub Release 上传）：

| Secret | 用途 |
|---|---|
| `VSCE_PAT` | 发布到 VS Code Marketplace（Azure DevOps PAT，需勾选 `Marketplace -> Manage`） |
| `OVSX_PAT` | 发布到 Open VSX（可选，供 Cursor / Windsurf / VSCodium 使用） |

## License

MIT