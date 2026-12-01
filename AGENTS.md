# AGENTS.md

AI 协作说明。开始任何任务前先读 [docs/spec.md](docs/spec.md)。

## 项目概述

Prompts Manager：以 Jupyter Notebook 风格管理 `PROMPT.md` / `PROMPTS.md`（不区分大小写）中的提示词。
两个形态共享同一套解析器和 UI：Tauri 2 桌面端、VSCode 扩展。

## 技术栈

- pnpm workspace、TypeScript、Vue 3（`<script setup>`）、Vite
- UI 组件：[@vscode-elements/elements](https://github.com/vscode-elements/elements)
- 桌面端：Tauri 2 + Rust
- 测试：vitest

## 目录结构

```
packages/core     解析器、序列化、类型、搜索（纯 TS，不依赖 DOM/Vue）
packages/ui       Vue Notebook 组件与主题，只通过 Host 接口访问平台
apps/desktop      Tauri 2 应用（src/ 前端，src-tauri/ Rust）
apps/vscode       VSCode 扩展（src/ 扩展主体，webview/ 前端入口）
scripts/          版本同步等脚本
docs/spec.md      需求与任务清单
prompt/           提示词样例，也是解析器测试素材
```

## 常用命令

```bash
pnpm install
pnpm dev:desktop     # 桌面端开发（tauri dev）
pnpm dev:vscode      # 构建扩展并 watch，F5 启动扩展宿主
pnpm test            # vitest
pnpm lint
pnpm build
```

## 核心规则

1. **解析器无损往返**：`serialize(parse(text)) === text` 必须对任意输入成立；只改一个块时其余字节不变。改动 `packages/core` 必须补充或通过往返测试。
2. **两端 UI 一致**：界面只写在 `packages/ui`；`apps/*` 只实现 `Host` 和外壳，不写重复的界面逻辑。
3. **UI 不直接调用平台 API**：不在 `packages/ui` 中 import `@tauri-apps/*` 或 `vscode`。
4. 分隔符是独占一行的 `---`；正文水平线用 `***` / `___`。不要改变这一约定。
5. 界面文案使用中文。

## 代码规范

- 显式 import，不使用 unplugin-auto-import 等自动导入
- 优先使用 vscode-elements 组件，缺失时再自行封装，样式使用 `--vscode-*` 变量
- 函数、组件上只写一句简短注释说明用途；不写「为什么这样改」之类的过程性说明，不留无用注释
- 不引入非必要依赖

## 协作约定

- 不要自行 `git commit` / `push`，提交由维护者手动完成
- 完成任务后在 `docs/spec.md` 勾选对应任务；需求有变化时更新 spec 并追加修订记录
- 不确定的设计决定先询问，不要擅自扩大范围
