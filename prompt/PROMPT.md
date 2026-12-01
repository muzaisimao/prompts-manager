Github Action 要发布Releases：
Windows - setup.exe
Mac - ARM .dmg
VSCode扩展 - .vsix + 扩展市场

支持的文件类型，PROMPT.md、PROMPTS.md、prompt.md、prompts.md（不分大小写）

我想开发一个管理 Prompt的工具应用，项目已经搭好了，用tauri2开发，同步有VSCode扩展版本，两者UI保持一致，都用vscode-elements 组件（https://github.com/vscode-elements/elements - 已安装）
我的想法是UI界面做成jupyter notebook那种，参考VSCode jupyter 扩展包（https://marketplace.visualstudio.com/items?itemName=ms-toolsai.jupyter）
markdown的内容格式可以参考Slidev(https://github.com/slidevjs/slidev)这种，还是用markdown语法，做一个自己的解析器

功能如下：
每个提示词是一个块，提示词工具条有复制、删除，方便新增提示词块之类的
主要就是解决提示词在发给ai之前要自己构思在对话框外编辑一遍（避免误发送），然后不好管理，不好检索、查看等问题，可以看一下 "/prompt/PROMPT_EXAMPLE.md", 这是我某个项目里的提示词，就很乱，想要简单的管理，你有什么意见也可以说，或者我没没考虑全的，我们沟通好再开始做，然后先创建需求\任务（docs/spec.md）和项目中的AGENTS.md和README.md

---

created/updated：创建/修改时间（自动写入，但会让文件变得吵）
pinned：置顶/收藏（常用提示词模板）
（Recommended） 类 Jupyter：默认显示渲染后的 markdown，双击/回车进入编辑（CodeMirror6编辑器，有markdown 高亮），Esc 退出

---

1. Error: 无法安装扩展“simao.prompts-manager”，因为它与 VS Code“1.148.0”不兼容。
2. 我把依赖更新到最新的了, 检查下有没有兼容问题
3. "/assets/icon.png" 这是最初的应用图标，你看着在上面改改（极简线条风格，要表达提示词「Prompt」分块，然后发送给AI）的意思，改好后应用起来，扩展和客户端都用这个