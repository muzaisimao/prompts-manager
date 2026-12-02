# Prompts Manager 需求与任务

> 版本：v0.1 规划 ・ 状态：已确认，待开发

## 1. 背景

和 AI 对话时，提示词通常要先在对话框外写好、改好再发送（避免写到一半误发）。这些提示词散落在项目的 `PROMPT.md` 里，常见问题：

- 一个文件里堆了几十条，只靠 `---` 分隔，没有标题，找起来全靠翻
- 分不清哪条已经发过、哪条还是草稿
- 没法按版本、模块、标签筛选
- 多个项目各有一份，跨项目查找困难

Prompts Manager 用类似 Jupyter Notebook 的界面，把每条提示词做成一个独立的块来编辑、复制、筛选，文件依旧是普通 markdown，可随项目一起提交。

提供两个形态，UI 保持一致：

- **桌面端**：Tauri 2，Windows / macOS(ARM)
- **VSCode 扩展**：打开提示词文件时以 Notebook 界面显示

## 2. 术语

| 术语 | 说明 |
|---|---|
| 提示词文件 | 文件名匹配 `PROMPT.md`、`PROMPTS.md`、`prompt.md`、`prompts.md`（不区分大小写，正则 `/^prompts?\.md$/i`） |
| 块（Block） | 文件中被分隔符隔开的一段，对应一条提示词 |
| 块 frontmatter | 块开头可选的 YAML 元数据 |
| 文件 frontmatter | 文件开头可选的 YAML 元数据，作用于整个文件 |
| 工作区 | 桌面端添加的一组项目文件夹 |

## 3. 文件格式

### 3.1 示例

```markdown
---
title: 保税仓项目提示词
---

---
title: 前端 eslint 统一
status: sent
group: 0.0.2
tags: [前端, eslint]
---

1. 前端eslint，tsconfig
2. AI注释清理

---

没有 frontmatter 的块也合法，status 视为 draft
```

### 3.2 解析规则

1. **分隔符**：独占一行的 `---`（允许行尾空白）。位于围栏代码块（``` 或 ~~~）内的不算。
2. **正文水平线**：正文中需要水平线时使用 `***` 或 `___`。
3. **文件 frontmatter**：文件第一行即为 `---`，且随后若干行是合法 YAML 并以 `---` 结束，则这段为文件 frontmatter。
4. **块 frontmatter**：分隔符之后紧跟的若干行若是 `key: value` 形式的合法 YAML 并以 `---` 结束，视为该块 frontmatter；否则整段视为正文。
5. **兼容旧文件**：现有只用 `---` 分隔、带 `# 0.0.1` 标题的文件无需迁移即可打开，标题当正文处理。
6. **空块**：两个分隔符之间只有空白时视为空块，保留不丢弃。

### 3.3 块字段

| 字段 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `title` | string | — | 标题；为空时界面取正文首行（截断）作为摘要 |
| `status` | `draft` \| `sent` \| `archived` | `draft` | 草稿 / 已发送 / 归档 |
| `group` | string | — | 分组，如版本号 `0.0.1`、模块名 |
| `tags` | string[] | `[]` | 标签 |

未识别的字段原样保留并写回。

### 3.4 无损往返（铁律）

- `serialize(parse(text)) === text`，对任意输入成立
- 只修改某一个块时，其余块的原始字节保持不变（包括空行、缩进、注释、字段顺序）
- 保留原文件换行符（CRLF / LF）和末尾是否有换行
- 修改 frontmatter 时尽量只改动对应行，不重排其他字段

## 4. 功能需求

### F-01 块编辑
- 每个块是一个纯文本编辑区（textarea，自动增高），始终可编辑，不渲染 markdown
- 块头显示：标题/摘要、状态徽标、分组、标签，点击可编辑元数据
- 块右上角显示字数 / 行数
- 块可折叠，折叠时只显示前几行

### F-02 块工具条
- 复制、状态切换、上移、下移、克隆、删除
- 删除可撤销（Toast 提示「已删除 · 撤销」，同时支持 Ctrl/Cmd+Z）

### F-03 新增与排序
- 块之间悬停出现「+ 新增提示词」按钮，文件末尾常驻一个
- 支持拖拽排序

### F-04 复制
- 只复制正文，不含 frontmatter
- 复制后若块为 `draft`，自动改为 `sent`（设置项 `autoMarkSent`，默认开启）

### F-05 快捷键（Jupyter 风格）
| 模式 | 按键 | 动作 |
|---|---|---|
| 命令态 | `Enter` | 进入编辑 |
| 编辑态 | `Esc` | 退出到命令态 |
| 命令态 | `↑` / `↓`（`K` / `J`） | 切换选中块 |
| 命令态 | `A` / `B` | 在上方 / 下方插入块 |
| 命令态 | `D D` | 删除块 |
| 命令态 | `C` | 复制正文到剪贴板 |
| 全局 | `Ctrl/Cmd+F` | 聚焦过滤框 |

### F-06 当前文件过滤
- 编辑区顶部：关键字、状态、标签、分组筛选
- 归档块默认隐藏，可切换显示
- 标签 / 分组输入时，从当前文件（桌面端为整个工作区）已有值自动补全

### F-07 工作区（桌面端）
- 可添加 / 移除多个项目文件夹，记住上次的工作区
- 递归扫描提示词文件，忽略 `node_modules`、`.git`、`target`、`dist` 等目录
- 左侧栏：文件夹 → 文件树，点击打开
- 一键在指定文件夹中新建 `PROMPT.md`

### F-08 全局搜索（桌面端）
- 左侧栏搜索面板，跨工作区所有提示词文件搜索正文、标题、标签
- 结果按文件分组，点击跳转并高亮对应块

### F-09 保存与外部修改
- 桌面端：停止输入约 800ms 后自动保存
- 监听文件变化：外部修改（git、编辑器、AI）时自动重载；若本地有未保存编辑，提示冲突，可选「保留我的 / 使用磁盘版本」
- VSCode 端：遵循 VSCode 自身的保存与自动保存设置

### F-10 主题与语言
- VSCode 端自动跟随编辑器主题
- 桌面端跟随系统明暗，内置 VSCode Dark Modern / Light Modern 两套 `--vscode-*` 变量
- 界面语言：中文

### F-11 VSCode 集成
- `CustomTextEditor`，默认以 Notebook 界面打开提示词文件
- 编辑器标题栏按钮「以文本打开」/「以 Notebook 打开」互相切换
- 活动栏原生 TreeView 列出工作区内所有提示词文件
- 命令：新建 PROMPT.md、打开为 Notebook、打开为文本
- 全局搜索使用 VSCode 自带搜索

## 5. 非功能需求

- 两端共享同一套解析器和 Vue 组件，UI 一致
- UI 层只能通过 `Host` 接口访问文件、剪贴板、设置等平台能力
- 1 万行 / 500 个块的文件，编辑无明显卡顿
- 完全离线，不收集任何数据

## 6. 架构

```
prompts-manager/
├─ packages/
│  ├─ core/        解析器、序列化、类型、搜索（纯 TS，vitest 单测）
│  └─ ui/          Vue 3 Notebook 组件 + 主题变量，依赖 Host 接口
├─ apps/
│  ├─ desktop/     Tauri 2（Vue 前端 + Rust：扫描、读写、文件监听）
│  └─ vscode/      扩展主体（CustomTextEditor、TreeView）+ webview（复用 ui）
├─ scripts/        版本同步等脚本
├─ docs/spec.md
└─ .github/workflows/release.yml
```

```ts
interface Host {
  readFile(path: string): Promise<string>
  writeFile(path: string, content: string): Promise<void>
  onExternalChange(path: string, cb: (content: string) => void): () => void
  copyToClipboard(text: string): Promise<void>
  getSettings(): Promise<Settings>
  confirm(message: string, options: string[]): Promise<string | undefined>
}
```

- 桌面端 `DesktopHost`：调用 Tauri command / plugin（fs、dialog、clipboard、store）
- VSCode 端 `VSCodeHost`：webview 内经 `postMessage` 与扩展主体通信，文本变更通过 `WorkspaceEdit` 写回 `TextDocument`

## 7. 发布

- 触发：推送 tag `v*.*.*`
- 版本统一：`scripts/sync-version` 同步根 `package.json`、`apps/desktop/src-tauri/tauri.conf.json`、`Cargo.toml`、`apps/vscode/package.json`
- 产物上传到同一个 GitHub Release：

| 平台 | Runner | 产物 |
|---|---|---|
| Windows | `windows-latest` | NSIS `*-setup.exe` |
| macOS ARM | `macos-14` | `*_aarch64.dmg` |
| VSCode | `ubuntu-latest` | `*.vsix`，并发布到 Marketplace（`VSCE_PAT`），可选 Open VSX（`OVSX_PAT`） |

- 暂不签名；macOS 用户需执行 `xattr -cr "/Applications/Prompts Manager.app"`
- 命名：产品名 `Prompts Manager`，扩展 ID `prompts-manager`，publisher `muzaisimao`

## 8. 任务

### M0 工程改造
- [x] 改造为 pnpm workspace，现有 Tauri 项目移入 `apps/desktop`
- [x] 建立 `packages/core`、`packages/ui`、`apps/vscode` 骨架
- [x] 统一 TypeScript、ESLint、Prettier 配置；不使用 auto-import
- [x] 根目录脚本：`dev:desktop`、`dev:vscode`、`build`、`test`、`lint`

### M1 解析器（packages/core）
- [x] 类型定义：`PromptFile`、`Block`、`BlockMeta`
- [x] `parse(text)`：分隔符识别、代码块跳过、文件/块 frontmatter
- [x] `serialize(file)`：未修改块原样输出
- [x] 块操作：插入、删除、移动、克隆、更新正文、更新元数据（最小化改动 YAML）
- [x] 搜索与过滤函数
- [x] 单测：往返一致性（含 `prompt/PROMPT_EXAMPLE.md`）、CRLF、代码块内 `---`、空块、无尾换行、非法 YAML

### M2 Notebook 组件（packages/ui）
- [x] 主题：Dark Modern / Light Modern 变量，跟随系统
- [x] `Notebook`、`PromptCell`、`CellToolbar`、`InsertButton`、`FilterBar`、`MetaEditor`
- [x] 命令态 / 编辑态与快捷键（F-05）
- [x] 拖拽排序、折叠、字数统计
- [x] 删除撤销、复制自动标记 sent
- [x] 标签 / 分组自动补全

### M3 桌面端（apps/desktop）
- [x] Rust：目录扫描（忽略列表）、读写文件、文件监听（notify）事件推送
- [x] 工作区管理（添加 / 移除文件夹，持久化）
- [x] 左侧栏文件树、新建 PROMPT.md
- [x] 全局搜索面板与跳转高亮
- [x] 自动保存与冲突处理
- [x] 应用名、图标、窗口尺寸、NSIS 配置

### M4 VSCode 扩展（apps/vscode）
- [x] `CustomTextEditor` 注册（默认编辑器，匹配 `**/[Pp][Rr][Oo][Mm][Pp][Tt]{,[Ss]}.md`）
- [x] webview 加载 ui 构建产物，`VSCodeHost` 消息通信
- [x] 文档变更双向同步（webview ⇄ TextDocument）
- [x] TreeView、标题栏切换按钮、命令
- [x] 扩展图标、README、CHANGELOG、`.vscodeignore`

### M5 发布
- [x] `scripts/sync-version`
- [x] `.github/workflows/release.yml`：Windows exe、macOS ARM dmg、vsix + Marketplace / Open VSX
- [x] README 下载安装说明

### M6 后续计划（v0.1 不做）
- [ ] 桌面端自动更新（Tauri updater）
- [ ] 全局快捷键唤起 + 系统托盘
- [ ] `{{变量}}` 模板，复制前填值
- [ ] macOS 签名与公证
- [ ] 多语言

## 9. 修订记录

| 日期 | 版本 | 说明 |
|---|---|---|
| 2026-12-01 | v0.1 | 初版需求与任务拆分 |
| 2026-12-02 | v0.1 | 完成 M0–M5；publisher 更新为 `muzaisimao`；VSCode 端通过 `workbench.editorAssociations` 自动默认关联；桌面端补充主题与编辑器设置 |
