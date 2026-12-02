import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  blockStats,
  blockSummary,
  collectGroups,
  collectTags,
  createBlock,
  duplicateBlock,
  emptyFile,
  filterBlocks,
  insertBlock,
  isPromptFileName,
  moveBlock,
  parse,
  removeBlock,
  searchFiles,
  serialize,
  updateContent,
  updateMeta,
} from './index'

const repoRoot = resolve(import.meta.dirname, '../../..')

describe('isPromptFileName', () => {
  it('matches PROMPT(S).md case-insensitively', () => {
    expect(isPromptFileName('PROMPT.md')).toBe(true)
    expect(isPromptFileName('PROMPTS.md')).toBe(true)
    expect(isPromptFileName('prompt.md')).toBe(true)
    expect(isPromptFileName('prompts.md')).toBe(true)
    expect(isPromptFileName('Prompt.MD')).toBe(true)
    expect(isPromptFileName('PROMPT_EXAMPLE.md')).toBe(false)
    expect(isPromptFileName('README.md')).toBe(false)
  })
})

describe('parse & serialize round-trip', () => {
  const cases: Array<[string, string]> = [
    ['空文件', ''],
    ['单块无分隔符', '第一条提示词\n第二行'],
    ['单块无尾换行', '只有一行'],
    ['多块无 frontmatter', '块一\n\n---\n\n块二\n\n---\n\n块三\n'],
    ['CRLF 换行', '块一\r\n\r\n---\r\n\r\n块二\r\n'],
    ['空块保留', '块一\n---\n\n---\n块三\n'],
    ['代码块内 --- 不分隔', '前缀\n```yaml\n---\nfoo: bar\n---\n```\n后缀\n---\n下一块\n'],
    ['波浪号代码块内 --- 不分隔', '~~~\n---\n~~~\n---\n块二\n'],
    [
      '文件 frontmatter + 块 frontmatter',
      [
        '---',
        'title: 保税仓项目提示词',
        'author: simao',
        '---',
        '',
        '---',
        'title: 前端 eslint 统一',
        'status: sent',
        'group: 0.0.2',
        'tags: [前端, eslint]',
        '---',
        '',
        '1. 前端eslint，tsconfig',
        '2. AI注释清理',
        '',
        '---',
        '',
        '无 frontmatter 的块',
        '',
      ].join('\n'),
    ],
    [
      '首块直接带 frontmatter',
      '---\ntitle: 第一条\nstatus: draft\n---\n\n正文内容\n',
    ],
    [
      '未知字段与注释原样保留',
      '---\n# 注释\ntitle: 测试\ncustom_key: hello\ntags:\n  - 标签A\n  - 标签B\n---\n\n正文\n',
    ],
    [
      '非法 YAML 当作正文处理',
      '---\n不是yaml行\nkey: value\n---\n下一块\n',
    ],
    [
      '分隔符行尾有空格',
      '块一\n---   \n块二\n',
    ],
  ]

  for (const [name, input] of cases) {
    it(`无损往返: ${name}`, () => {
      expect(serialize(parse(input))).toBe(input)
    })
  }

  const promptsSample = resolve(repoRoot, 'prompt/PROMPTS.md')
  it.runIf(existsSync(promptsSample))('无损往返: prompt/PROMPTS.md', () => {
    const raw = readFileSync(promptsSample, 'utf8')
    const parsed = parse(raw)
    expect(parsed.blocks.length).toBeGreaterThan(10)
    expect(serialize(parsed)).toBe(raw)
  })

  const promptSample = resolve(repoRoot, 'prompt/PROMPT.md')
  it.runIf(existsSync(promptSample))('无损往返: prompt/PROMPT.md', () => {
    const raw = readFileSync(promptSample, 'utf8')
    expect(serialize(parse(raw))).toBe(raw)
  })
})

describe('parse metadata', () => {
  it('解析文件 frontmatter 和块元数据', () => {
    const input = [
      '---',
      'project: demo',
      '---',
      '',
      '---',
      'title: 登录页面',
      'status: sent',
      'group: 0.0.1',
      'tags: [前端, "带:冒号"]',
      'custom: keep-me',
      '---',
      '',
      '实现登录页面',
      '',
      '---',
      '',
      '第二条',
      '',
    ].join('\n')

    const file = parse(input)
    expect(file.frontmatter).not.toBeNull()
    expect(file.frontmatter?.raw).toContain('project: demo')
    expect(file.blocks).toHaveLength(2)
    expect(file.blocks[0].meta).toEqual({
      title: '登录页面',
      status: 'sent',
      group: '0.0.1',
      tags: ['前端', '带:冒号'],
    })
    expect(file.blocks[0].content).toBe('实现登录页面')
    expect(file.blocks[1].meta).toEqual({ status: 'draft', tags: [] })
    expect(file.blocks[1].content).toBe('第二条')
  })

  it('解析块状 YAML 列表标签', () => {
    const input = '---\ntags:\n  - vue\n  - tauri\n---\n\n内容\n'
    const file = parse(input)
    expect(file.blocks[0].meta.tags).toEqual(['vue', 'tauri'])
  })
})

describe('block operations', () => {
  it('只修改一个块时其余块字节完全不变', () => {
    const input = '第一块   \r\n\r\n---\r\ntitle: 第二块\r\ncustom: 123\r\n---\r\n\r\n原正文\r\n\r\n---\r\n\r\n第三块  \r\n'
    const file = parse(input)
    const updated = updateContent(file, file.blocks[1].id, '新正文')
    const out = serialize(updated)

    expect(out).toBe(
      '第一块   \r\n\r\n---\r\ntitle: 第二块\r\ncustom: 123\r\n---\r\n\r\n新正文\r\n\r\n---\r\n\r\n第三块  \r\n',
    )
  })

  it('更新正文时保留末尾换行与空格（编辑回车不被吞掉）', () => {
    const file = parse('第一行\n')
    const updated = updateContent(file, file.blocks[0].id, '第一行\n')
    expect(updated.blocks[0].content).toBe('第一行\n')
    const updated2 = updateContent(updated, updated.blocks[0].id, '第一行\n第二行\n')
    expect(updated2.blocks[0].content).toBe('第一行\n第二行\n')
  })

  it('更新元数据保留未知字段与字段顺序', () => {
    const input = '---\ntitle: 旧标题\ncustom: keep\nstatus: draft\n---\n\n正文\n'
    const file = parse(input)
    const updated = updateMeta(file, file.blocks[0].id, {
      title: '新标题',
      status: 'sent',
      tags: ['前端', '重构'],
    })
    const out = serialize(updated)
    expect(out).toBe('---\ntitle: 新标题\ncustom: keep\nstatus: sent\ntags: [前端, 重构]\n---\n\n正文\n')
    expect(serialize(parse(out))).toBe(out)
  })

  it('给无 frontmatter 的块添加元数据再清空可恢复', () => {
    const file = parse('普通正文\n')
    const withMeta = updateMeta(file, file.blocks[0].id, { status: 'sent', group: '0.1' })
    expect(withMeta.blocks[0].meta.status).toBe('sent')
    expect(withMeta.blocks[0].meta.group).toBe('0.1')
    expect(serialize(parse(serialize(withMeta)))).toBe(serialize(withMeta))

    const cleared = updateMeta(withMeta, withMeta.blocks[0].id, { status: undefined, group: '' })
    expect(cleared.blocks[0].frontmatter).toBeNull()
  })

  it('插入、克隆、移动、删除块', () => {
    let file = emptyFile('\n')
    const b1 = createBlock(file, '第一条', { title: 'A' })
    const b2 = createBlock(file, '第二条', { title: 'B', status: 'sent' })
    file = insertBlock(file, 0, b1)
    file = insertBlock(file, 1, b2)
    expect(file.blocks.map((b) => b.meta.title)).toEqual(['A', 'B'])

    file = duplicateBlock(file, b1.id)
    expect(file.blocks).toHaveLength(3)
    expect(file.blocks[1].content).toBe('第一条')
    expect(file.blocks[1].id).not.toBe(b1.id)

    file = moveBlock(file, b2.id, 0)
    expect(file.blocks[0].id).toBe(b2.id)

    file = removeBlock(file, b2.id)
    expect(file.blocks).toHaveLength(2)

    const out = serialize(file)
    expect(serialize(parse(out))).toBe(out)
  })
})

describe('search & filter', () => {
  const sample = parse(
    [
      '---',
      'title: 登录功能',
      'status: draft',
      'group: 0.1',
      'tags: [前端, vue]',
      '---',
      '',
      '实现登录页面和表单校验',
      '',
      '---',
      'title: 后端接口',
      'status: sent',
      'group: 0.1',
      'tags: [后端]',
      '---',
      '',
      '实现 Spring Boot 登录接口',
      '',
      '---',
      'title: 旧方案',
      'status: archived',
      'group: 0.0',
      'tags: [前端]',
      '---',
      '',
      '已废弃的登录方案',
      '',
    ].join('\n'),
  )

  it('默认隐藏 archived，可切换显示或按状态过滤', () => {
    expect(filterBlocks(sample.blocks, {})).toHaveLength(2)
    expect(filterBlocks(sample.blocks, { showArchived: true })).toHaveLength(3)
    expect(filterBlocks(sample.blocks, { status: 'archived' })).toHaveLength(1)
    expect(filterBlocks(sample.blocks, { status: 'sent' })).toHaveLength(1)
  })

  it('按关键字、分组、标签过滤', () => {
    expect(filterBlocks(sample.blocks, { query: 'spring' })).toHaveLength(1)
    expect(filterBlocks(sample.blocks, { group: '0.1', tags: ['前端'] })).toHaveLength(1)
    expect(filterBlocks(sample.blocks, { tags: ['前端'], showArchived: true })).toHaveLength(2)
  })

  it('收集标签和分组、摘要与统计、全局搜索', () => {
    expect(collectTags([sample])).toEqual(['后端', '前端', 'vue'])
    expect(collectGroups([sample])).toEqual(['0.0', '0.1'])
    expect(blockSummary(sample.blocks[0])).toBe('登录功能')
    expect(blockStats(sample.blocks[0])).toEqual({ chars: 11, lines: 1 })

    const hits = searchFiles([{ path: '/a/PROMPT.md', file: sample }], '登录')
    expect(hits).toHaveLength(3)
    expect(hits[0].path).toBe('/a/PROMPT.md')
  })
})
