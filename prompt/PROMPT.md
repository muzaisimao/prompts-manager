---
tags: [demo]
---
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

1. Error: 无法安装扩展“simao.prompts-manager”，因为它与 VS Code“1.148.0”不兼容。
2. 我把依赖更新到最新的了, 检查下有没有兼容问题
3. "/assets/icon.png" 这是最初的应用图标，你看着在上面改改（极简线条风格，要表达提示词「Prompt」分块，然后发送给AI）的意思，改好后应用起来，扩展和客户端都用这个

---

created/updated：创建/修改时间（自动写入，但会让文件变得吵）
pinned：置顶/收藏（常用提示词模板）
（Recommended） 类 Jupyter：默认显示渲染后的 markdown，双击/回车进入编辑（CodeMirror6编辑器，有markdown 高亮），Esc 退出

支持非开发者的普通用户使用

---


问题修复
1. PROMPT.md、PROMPTS.md、prompt.md、prompts.md（不分大小写），文件都支持，现在VSCode扩展没支持PROMPT.md
2. VSCode扩展里面输入框没办法回车换行输入内容
3. VSCode扩展要支持VSCode原生的搜索，跟jupyter notebook一样，上面的搜索框只在客户端显示（或者你有更好的方案）
4. 现在的图标有一个边距，不知道为什么，应该是整个圆角矩形的图标，现在是方形里面套了一个图标，然后图标文件不要这么多，安卓和ios根本不需要，其他的也精简一下
5. 客户端设置界面做好一点，把一些该有的设置放进去（深色、浅色切换）等


---
status: draft
---

问题修复
1. VSCode扩展，资源管理器或者其他方式打开提示词文件时，默认用这个扩展渲染，默认接管
2. VScode 原生的搜索还是没有用，（不显示搜索框）
3. VSCode资源管理器里的名字改为（Prompts Manager）, 然后这个里面还是只有 “prompt/PROMPTS.md”,但是打开 “prompt/PROMPT.md”，右上角时可以切换的

---


问题修复
1. VSCode扩展，资源管理器里打开提示词文件，还是没有默认用这个扩展接管渲染
2. 搜索框还是自己实现，放在上面，支持标题，内容搜索，标签过滤，做搜索结果定位、块级高亮和过滤（扩展和客户端保持一致）
3. 中间的块选择聚集时（+新增提示词）按钮会被下面的块挡住
---
status: archived
---

问题修复
1. Prompts Manage 里面只显示文件自己的路径就行，如“prompt/PROMPT.md”，前面不需要加prompts-manager
2. Prompts Manage 下面提示词文件可以展开，下面是块列表
3. 图标改为圆角矩形，现代化一点
4. 块的左边框也是1px的线就行，现在挺奇怪，好像是3px左右的线段，
---
status: sent
---

问题修复
1. 状态点完后给选择框，现在循环容易直接归档看不见，显示归档默认勾选（选择框用vscode样式的UI）
2. 打开提示词文件时，会打开两个VSCode标签页
3. icon还是之前那个白底的，只是做圆角优化，客户端的icon没配置上（dev启动是默认icon）
4. 块编辑器内容高度没计算对，要跟者内容走
---

支持VSCode编辑器的快捷键（编辑，ctrl + d之类的，用编辑器实现）
搜索关键字高亮

---

错误修复
1. 现在确实默认接管了提示词文件，但是右上角切不回去文本编辑器了（会自己跳回来），这个官方文档里应该有api可以更好的做这件事，而不是强制接管
2. 图标内容没问题，但是现在是正方形的，全部按照mac的图标规范做（圆角矩形）
