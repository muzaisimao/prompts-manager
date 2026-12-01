# 0.0.1

这里是惠州保税仓项目的前端“warehouse-web”和后端“warehouse-service”项目，后端代码前期已经写了一部分了，现在我们开始写页面和对接，主要任务有以下两个：
前端部分：
1. 当前前端项目是已经搭好的，基于vue3 + element-plus 组件库，然后自定义了一套主题，具体页面写法风格见“warehouse-web/src/views/example/ExampleView.vue”和“warehouse-web/src/views/HomeView.vue”，参照这个风格写就行，element组件库有的的就用element组件，基于组件组合或者基于组件去改，实在没有的再根据复用性封装
2. 后面我会选中mastergo设计稿，你调用mcp查看我所选中的设计稿，只开发有设计稿的，按照设计稿样式来就行（想告诉我你能看到哪些设计稿，我要确定一下）
3. 页面写完后根据内容实现后端，然后进行联调
4. 全部做完后记得维护AGENTS.md, 有3个，前端、后端和当前的

---

# 0.0.2
- Java 日志（颜色输出）
- Java 架构优化


---
我们现在有几个任务要做，主要的目的就是让开发团队拉下来就能开始开发，都完成后不要自己提交代码，代码都由我手动提交，代码里AI味特别浓的地方清理掉，特别是注释，有很多遗留的没必要的说明，一眼Ai那种
1. 将前后端的初始化配置、任务完成，特别是后端，整理sql的初始化语句，consul-kv配置，docker/中的环境启动，docker启动后就要能用，里面的密码等改过了，也要同步回代码里
2. 是分别在前端/后端的README中写上项目说明，方便其他开发人员快速上手，包括但不限于项目的写作风格，文件夹结构说明，启动等等
3. 如果有其他我没考虑到的，你可以帮我补充或者问我一起决定


---

1. 前端eslint，tsconfig
2. AI注释清理

---
项目命名

这是目前保税仓项目列表，
WMS后端：bonded-wms-service
WMS运营端前端：bonded-wms-web-opm
WMS服务端前端: bonded-wms-web-ent
WMS小程序前端: bonded-wms-applet
WMS PDA前端：bonded-wms-web-pda

bonded-wms-service和bonded-wms-web-opm就是现在的warehouse-service和warehouse-web，这两个名字我们后面再改，现在搭建WMS服务端前端: bonded-wms-web-ent（在szcport-web上面改）、WMS小程序前端: bonded-wms-applet（在szcport-applet）上面改，WMS PDA前端：bonded-wms-web-pda（在vue3-template-vite-h5），主要是依赖升级到最新（能兼容的最新，特别是小程序uni-app，有很多依赖最新是不兼容的，web端就还好，都能升级到最新的去），然后还有下面几个比较重要的改动：
1. eslint的配置全部改成新的，旧的不要了，新的参照szcport-web里面的，stylelint，prettie也都一样，除了小程序差异部分，其他前端项目尽量保持一致
2. vite中的AutoImport、VueRouterAutoImports，这种自动导入的全都不要了，都自己手动导入，避免隐式导入，大家不知道怎么来的
3. 全部把示例页面写了，就对接一个登录接口，写示例页面就行，README.md页补上内容
4. 如果有其他不合理的，觉得需要优化的，我们可以一一确定，搞完之后不要提交，我自己来处理


---

1. 改名
2. lint 配置


我已经把这个个人项目（两个仓库）迁移到github组织里了：
https://github.com/qwert-wms
但是仓库里还叫warehouse-service和warehouse-web，提交记录什么都是保留的，
现在要把这两个项目的名字同步改了，本地的git remote set-url origin 也改掉，然后把剩下的3个项目也上传到这组织里，然后所有的master分支都改名为main分支


---

我现在需要建一个新仓库，这个仓库作用如下：
整个项目的需求说明，文档，skill，都放在这个仓库里面，是产品、前端、后端开发的AI工作流仓库，仓库名就叫“workflow”，以后产品的需求文档，skill，AI Coding的信息都会在这个里面，所以建完仓库后要新建一个skill，说明这个工作流的作用比如工作流仓库的路径，啥的，方便不同的分工协作，还要覆盖这个工作区下面docs\AGENTS.md,README.md的作用，我们后面会封装一些skill，比如产品调用这个skill生成某个模块功能的前端页面，同时输出mock接口，java实体、建表语句等，该模块功能的需求说明书，后端用自己的skill根据需求、实体和语句进行接口开发，前端用自己的skill进行页面调优，接口对接等，整个工作流就是放这些东西的

---

现在这里有些问题，这个仓库存skill，只是用来共享和更新，所以不需要放在codebuddy里面，直接放skill文件夹，然后生成的代码也不用放在workflow里面，前端页面直接放进对应的代码里，工作流只放后端实体和sql，mock这些都放在前端页面里，然后docs里面的文件名规则都要带上一个序号，这样好沟通，wms-workflow这个skill要简洁清晰一些，因为每次生成的时候都需要用，如果还有我没考虑到的地方，你再补充

---

序号2位数肯定是不够用的，想想看有什么规则好一点，好记还够用，两位数+字母或者其他方式，如果是数字的话，至少可以一直递增，要不就不要0xx了，这样可以一直加下去
skill里面缺了一个东西，就是把项目名称和对应的项目路径，第一次调的时候没有的话要使用者配置，modules里面的有些md文档是不是一起放在docs里面，合并会好一些，不要分散，也不要那么多文件，人看不过来的的，modules里的README可以保留

---

docs/specs、docs/contracts、docs/decisions 这些可以保留的，只是modules里面不要在京那么多md了，都在docs里面放着，每个模块一个文件夹，比如，里面有spec,task、联调记录，决策、更改、修订记录等，而且同一个模块二次更改的规则也要定一下，比如在specs.md里面加上修订记录等等

---

workflow/skills/wms-workflow/projects.md这个不应该在skill里面，skill只是确定有没有，要怎么配置，像产品，前端，也不需要配置后端服务地址的，所以也没必要是必填，应该是每个人一份的，因为每个人的不一样，不然更新skill的时候，会乱，你看看有没有好的方式，或者像superpower一样，放在一个地方，包括一些私人的说明和内容都放这里？你有好的建议吗

---

嗯嗯，现在可以了，我们来理一遍工作流，看看有没有冗余或者缺漏的

---

谢谢，我现在看了一下，好一点了，但是感觉docs里面放整体的东西，也就是整体的文档，每个模块、功能、需求、升级都只有一个spec，然后其他的，比如decisions，contracts放对应模块里，看看怎么整合在一起，每个模块最多只有5个md文件，

---

template里面没有实体，decisions.md这个不对，这个文件应该是记录所有需求变更、更改、修订等内容，统一放在note里面就好，这样就只有4个文件了，然后templates模版里，要做好示例作用/sql,和java实体都放在模块下，一个docs/spec/01xxx, 只对应一个模块、需求等任务，然后每个任务的详情，产物都在modules/xxx模块/下，

---

谢谢，发现了一些问题，首先profile.md应该跟项目、工作区放在一起，这样好维护，最好放在workflow文件夹的.codebuddy文件夹里，然后在gitignore中忽略提交就好，最后这整个工作流、skill再加上一些如darwin-skill、autoskill这样的自我迭代，进化的内容机制，把平时用的一些习惯，规范、啥的记录，可以更新工作流

---

你好，我这个项目要做双远程仓库的方案，github+gitlab, github现在已经配置好了，现在要做的就是gitlab, 我们先拿service和web-opm项目做实验，基于main分支创建一个sync分支用来同步代码，github是主仓库，gitlab的仓库是给另外一个团队看的，所以gitlab只会有sync分支，代码也是我们挑选后合并到github sync分支后，再同步推送到gitlab上，
我们现在要做的是两件事
1. gitlab,github用的账号不同，github是当前的，gitlab是：
	name = li_shiqin
	email = li_shiqin@qq.com
2. 当前main分支创建sync分支，不要保留所有提交（意思是所有的提交都合并到一个commit: 如提交代码），后面main分支也会把好几个commit合并成一个commit到sync分支，这样可行吗，有什么方案吗

我们先定方案，然后再进行操作，gitlab项目（群组）地址在这里，：http://192.168.1.253:980/bwms后面所有的项目都提交到这，你看需要我做什么授权吗？token或者配置什么

glpat-p1XgUKKw_vujDiJz3cVNWG86MQp1OjJhCA.01.0y02t5grs

git config --global credential.http://192.168.1.253:980.helper osxkeychain


git credential-osxkeychain store <<EOF
protocol=http
host=192.168.1.253:980
username=lishiqin
password=glpat-p1XgUKKw_vujDiJz3cVNWG86MQp1OjJhCA.01.0y02t5grs
EOF


---

1: 是，同步推送
2: 用你推荐的，只用日期+commit消息就行，最好能自定义commit消息
3: gitignore 里我已经在gitignore过滤了，能做到在github里不过滤，在gitlab里过滤吗？
4: 放个脚本在scripts里面，我已经创建好了，在workflow里面

另外，PAT也配置了，我没创建仓库，只建了一个群组，你试试

---

如果是这样的话，另一个团队从gitlab sync分支拉一个新分支，开发新功能，然后再合并到sync，gihub这边的代码能同步gitlab sync分支，然后再合并到main吗？

---
status: archived
---

用方案C吧，然后写两个launch, 因为是给产品用的，越简单越好，默认dev不改，再加一个 mock脚本，然后现在的mock文件夹太乱了，按照功能目录划分一下，参考下面的文档
https://vite-plugin-mock-dev-server.netlify.app/zh/guide/file-management

---
status: archived
---

我们现在要改进工作流了，主要改的如下：
1. modules不要了，实体、sql后端自己根据需求去生成
2. wms-workflow - skill有时候人会忘记调用，只要用ai改、写东西，就一定要调用这个，除非有明确说明
3. specs也要优化一下，现在文档太多了，人审核不过来，一个是spec.md, 这个文件主要是给产品看的，不要放太多技术的东西，比如数据表、接口清单、页面可以放在一个专门给开发看的文档（包括前端和后端），contracts接口也放在开发这个文档里，整体简化一下，不要那么多冗余重复的东西，task合并在spec.md的验收标准里，这两个应该合并在一起，叫任务应该就行或者其他，notes,保留所有变更，改动，对接等内容，就留着3个文档就行，你觉得呢，或者有其他意见也可以说

先确定方案，然后再进行操作

---
status: archived
---

这一版可以了，现在有这几个要优化的，
标题名称尽量简洁，比如这个：M1 登录与登录后上下文 开发文档，看着就很难受，中间最好加一下分隔符，如
M1-登录-开发文档，
M1-登录-需求文档，
M1-登录-记录文档，
类似的名字，记录文档好像不太好，横杠分割也不行，但是比空格好一点，你看有没有建议，改好后命名的规则也更新到skill里
第二就是，之前遗留的东西都清掉，比如template里的实体，sql

---

现在的skill有一点问题了，开发、产品同时做一个需求的时候，比如登录需求，开发在实现，产品在新增或者修改需求，就会在同一时间改动一个文件，特别是spec.md，有一些开发任务状态改了，然后开发提交，产品提交，就会出现冲突，你看怎么改，或者有没有其他的方案，


---

字典需求更改，已经跟产品对过了，字典类型里，字典编号不要了，字典数据里，在排序后面新增一个非必填字段（叫属性），字符串类型，然后前端用可自定义选项的 el-select，前端写死的默认值有
默认 - 'primary' | 成功 - 'success' | 信息 - 'info' | 警告 - 'warning' | 危险 - 'danger'，选项值就是''中的，对应需求要改，后端，sql，前端都要改，按顺序来


---

字典需求更改，已经跟产品对过了，参数主键这个字段不要了，没什么用，新增一个“系统内置”字段，是否为系统内置（布尔值，0，1），如果是的话，禁止删除和修改键名，要手动改为非系统内置才可以更改


---

1. 产品写页面，mock接口不要在dev.md里写开发完成，会误导前端、后端开发人员（岗位管理就发现了这个情况），更新进skill
2. 所有的接口都只用Get、Post请求，不要用其他请求方式，这个更新进skill里
3. private void validate(PositionUpsertDTO dto) 这些校验不用在后端作，直接用jsr303默认就好，更新进skill
4. private SysOrg resolveOrg，不用解析ID，直接用ID就好，传什么用什么，不要分组织、部门


---

每个函数、类上都加上一句简短的注释（简洁明了，说明该函数是干什么的就行，除非有特殊说明或者函数业务比较复杂）像controller和service 里的函数就要补上，注释不要写太多，特别是ai改的时候喜欢注释这个为什么要这么做，一般不要这样写的，更新到skill里去


---

这个项目之前是用其他Agent辅助开发的，你先梳理、整理一下，然后把项目和旧的项目里的AGENTS.md全部放在工作区最外面的AGENTS.md和docs里面，然后删除旧的内容，失效的内容，遗留的没用的内容，整理过一遍以后，我们再继续开发新的功能

---

1. Java工程按照 CQRS架构改，增加MapStruct转化实体
2. Spring Boot升级4.2和相关依赖升级，docker rustfs
3. sql文件整合，保留两个（初始化表结构、初始化默认数据）

---

我们现在要对“bonded-wms-service”做下面几个任务
1. Spring Boot升级4.2和其他POM依赖升级到最新
2. docker 中rustfs也升级到最新的（服务器上也一样）
3. sql文件整合，保留两个sql（初始化表结构、初始化默认数据），然后这些consul-kv, docker,sql都是项目初始化用的，放在一起，目录不要叫sql了，项目说明也同步更新，cousul配置也做下整理，有些没用的删掉，swagger文档这些配置也重新优化一下，像“trusted-proxies”开发中都不需要

---

外层做一个git，不要跟里面冲突，dict代码警告