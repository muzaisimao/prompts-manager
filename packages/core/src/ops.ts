import { isEmptyFrontmatter, patchFrontmatter, readMeta } from './frontmatter'
import { buildBlock, nextId } from './parse'
import type { Block, BlockMetaPatch, PromptFile } from './types'

/** 用新的正文与 frontmatter 重建块原始文本（保留实时编辑中的末尾换行与空格） */
function rebuild(file: PromptFile, block: Block, content: string, fmRaw: string | null): Block {
  const eol = file.eol
  const normalized = content.replace(/\r\n/g, '\n')
  const body = block.prefix + normalized.replace(/\n/g, eol) + block.suffix
  if (fmRaw === null || isEmptyFrontmatter(fmRaw)) {
    return {
      id: block.id,
      sep: block.sep,
      raw: body,
      frontmatter: null,
      meta: readMeta(null),
      prefix: block.prefix,
      content: normalized,
      suffix: block.suffix,
    }
  }
  const sep = block.sep === '' ? `---${eol}` : block.sep.endsWith('\n') ? block.sep : block.sep + eol
  const close = block.frontmatter?.close.endsWith('\n') ? block.frontmatter.close : `---${eol}`
  const frontmatter = { raw: fmRaw, close }
  return {
    id: block.id,
    sep,
    raw: frontmatter.raw + frontmatter.close + body,
    frontmatter,
    meta: readMeta(frontmatter.raw),
    prefix: block.prefix,
    content: normalized,
    suffix: block.suffix,
  }
}

/** 替换指定块 */
function replace(file: PromptFile, id: string, fn: (block: Block) => Block): PromptFile {
  return { ...file, blocks: file.blocks.map((b) => (b.id === id ? fn(b) : b)) }
}

/** 创建一个新块 */
export function createBlock(file: PromptFile, content = '', meta: BlockMetaPatch = {}): Block {
  const eol = file.eol
  const base = buildBlock(`---${eol}`, null, `${eol}${eol}`)
  const empty: Block = { ...base, prefix: eol, content: '', suffix: eol }
  return rebuild(file, empty, content, patchFrontmatter('', meta, eol))
}

/** 在指定位置插入块 */
export function insertBlock(file: PromptFile, index: number, block: Block): PromptFile {
  const blocks = [...file.blocks]
  blocks.splice(Math.max(0, Math.min(index, blocks.length)), 0, block)
  return { ...file, blocks }
}

/** 删除块 */
export function removeBlock(file: PromptFile, id: string): PromptFile {
  return { ...file, blocks: file.blocks.filter((b) => b.id !== id) }
}

/** 移动块到目标位置 */
export function moveBlock(file: PromptFile, id: string, toIndex: number): PromptFile {
  const from = file.blocks.findIndex((b) => b.id === id)
  if (from < 0) return file
  const blocks = [...file.blocks]
  const [block] = blocks.splice(from, 1)
  blocks.splice(Math.max(0, Math.min(toIndex, blocks.length)), 0, block)
  return { ...file, blocks }
}

/** 在原块之后插入一个副本 */
export function duplicateBlock(file: PromptFile, id: string): PromptFile {
  const index = file.blocks.findIndex((b) => b.id === id)
  if (index < 0) return file
  const source = file.blocks[index]
  const sep = source.sep === '' ? `---${file.eol}` : source.sep
  const copy = buildBlock(sep, source.frontmatter, source.prefix + source.content.replace(/\n/g, file.eol) + source.suffix)
  return insertBlock(file, index + 1, copy)
}

/** 更新块正文 */
export function updateContent(file: PromptFile, id: string, content: string): PromptFile {
  return replace(file, id, (b) =>
    b.content === content ? b : rebuild(file, b, content, b.frontmatter?.raw ?? null),
  )
}

/** 更新块元数据 */
export function updateMeta(file: PromptFile, id: string, patch: BlockMetaPatch): PromptFile {
  return replace(file, id, (b) =>
    rebuild(file, b, b.content, patchFrontmatter(b.frontmatter?.raw ?? '', patch, file.eol)),
  )
}

/** 生成新的空文件 */
export function emptyFile(eol: '\n' | '\r\n' = '\n'): PromptFile {
  return { eol, frontmatter: null, blocks: [] }
}

export { nextId }
