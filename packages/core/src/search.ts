import type { Block, PromptFile, PromptStatus } from './types'

/** 当前文件过滤条件 */
export interface FilterOptions {
  query?: string
  status?: PromptStatus | 'all'
  showArchived?: boolean
  group?: string
  tags?: string[]
}

/** 全局搜索命中结果 */
export interface SearchHit {
  path: string
  blockId: string
  blockIndex: number
  title: string
  snippet: string
  status: PromptStatus
  group?: string
  tags: string[]
}

/** 提取块标题或正文首行摘要 */
export function blockSummary(block: Block, maxLen = 60): string {
  if (block.meta.title) return block.meta.title
  const firstLine = block.content
    .split('\n')
    .map((l) => l.trim())
    .find((l) => l !== '')
  if (!firstLine) return '（空提示词）'
  return firstLine.length > maxLen ? `${firstLine.slice(0, maxLen)}…` : firstLine
}

/** 统计块正文的字数与行数 */
export function blockStats(block: Block): { chars: number; lines: number } {
  if (block.content === '') return { chars: 0, lines: 0 }
  return {
    chars: block.content.length,
    lines: block.content.split('\n').length,
  }
}

/** 判断块是否匹配关键字 */
function matchesQuery(block: Block, query: string): boolean {
  const q = query.trim().toLowerCase()
  if (!q) return true
  if (block.content.toLowerCase().includes(q)) return true
  if (block.meta.title?.toLowerCase().includes(q)) return true
  if (block.meta.group?.toLowerCase().includes(q)) return true
  return block.meta.tags.some((t) => t.toLowerCase().includes(q))
}

/** 按条件过滤块列表 */
export function filterBlocks(blocks: Block[], options: FilterOptions): Block[] {
  const { query = '', status = 'all', showArchived = false, group = '', tags = [] } = options
  return blocks.filter((block) => {
    if (status !== 'all') {
      if (block.meta.status !== status) return false
    } else if (!showArchived && block.meta.status === 'archived') {
      return false
    }
    if (group && block.meta.group !== group) return false
    if (tags.length > 0 && !tags.every((t) => block.meta.tags.includes(t))) return false
    return matchesQuery(block, query)
  })
}

/** 收集所有文件中出现过的标签（去重排序） */
export function collectTags(files: PromptFile[]): string[] {
  const set = new Set<string>()
  for (const file of files) {
    for (const block of file.blocks) {
      for (const tag of block.meta.tags) set.add(tag)
    }
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b, 'zh-CN'))
}

/** 收集所有文件中出现过的分组（去重排序） */
export function collectGroups(files: PromptFile[]): string[] {
  const set = new Set<string>()
  for (const file of files) {
    for (const block of file.blocks) {
      if (block.meta.group) set.add(block.meta.group)
    }
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b, 'zh-CN'))
}

/** 生成匹配关键字的上下文片段 */
function extractSnippet(content: string, query: string, radius = 40): string {
  const clean = content.replace(/\s+/g, ' ').trim()
  if (!clean) return ''
  const idx = clean.toLowerCase().indexOf(query.trim().toLowerCase())
  if (idx < 0) return clean.length > radius * 2 ? `${clean.slice(0, radius * 2)}…` : clean
  const start = Math.max(0, idx - radius)
  const end = Math.min(clean.length, idx + query.trim().length + radius)
  return `${start > 0 ? '…' : ''}${clean.slice(start, end)}${end < clean.length ? '…' : ''}`
}

/** 跨文件全局搜索 */
export function searchFiles(
  entries: ReadonlyArray<{ path: string; file: PromptFile }>,
  query: string,
): SearchHit[] {
  const q = query.trim()
  if (!q) return []
  const hits: SearchHit[] = []
  for (const { path, file } of entries) {
    file.blocks.forEach((block, blockIndex) => {
      if (!matchesQuery(block, q)) return
      hits.push({
        path,
        blockId: block.id,
        blockIndex,
        title: blockSummary(block),
        snippet: extractSnippet(block.content, q),
        status: block.meta.status,
        group: block.meta.group,
        tags: block.meta.tags,
      })
    })
  }
  return hits
}
