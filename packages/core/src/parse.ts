import { isFrontmatterText, isYamlFrontmatter, readMeta, splitLines, stripEol } from './frontmatter'
import type { Block, FileFrontmatter, Frontmatter, PromptFile } from './types'

const SEPARATOR = /^---[ \t]*$/
const FENCE_OPEN = /^ {0,3}(`{3,}|~{3,})/

let seq = 0

/** 生成块 id */
export function nextId(): string {
  seq += 1
  return `b${seq}`
}

/** 判断文件名是否为提示词文件 */
export function isPromptFileName(name: string): boolean {
  return /^prompts?\.md$/i.test(name)
}

/** 检测文件主要换行符 */
export function detectEol(text: string): '\n' | '\r\n' {
  const crlf = (text.match(/\r\n/g) ?? []).length
  const lf = (text.match(/\n/g) ?? []).length - crlf
  return crlf > lf ? '\r\n' : '\n'
}

/** 拆分正文前空行、正文、正文后空白 */
function splitBody(body: string): { prefix: string; content: string; suffix: string } {
  const prefix = /^(?:[ \t]*\r?\n)*/.exec(body)?.[0] ?? ''
  const rest = body.slice(prefix.length)
  const content = rest.replace(/\s+$/, '')
  const suffix = rest.slice(content.length)
  return { prefix, content: content.replace(/\r\n/g, '\n'), suffix }
}

/** 由原始片段构造块 */
export function buildBlock(sep: string, frontmatter: Frontmatter | null, body: string, id = nextId()): Block {
  const raw = frontmatter ? frontmatter.raw + frontmatter.close + body : body
  return {
    id,
    sep,
    raw,
    frontmatter,
    meta: readMeta(frontmatter?.raw ?? null),
    ...splitBody(body),
  }
}

interface Segment {
  sep: string
  text: string
}

/** 按分隔符切分，忽略代码块内的分隔符 */
function segment(text: string): Segment[] {
  const segments: Segment[] = [{ sep: '', text: '' }]
  let fence: { ch: string; len: number } | null = null
  for (const line of splitLines(text)) {
    const s = stripEol(line)
    const current = segments[segments.length - 1]
    if (fence) {
      const close = new RegExp(`^ {0,3}${fence.ch === '`' ? '`' : '~'}{${fence.len},}[ \\t]*$`)
      if (close.test(s)) fence = null
      current.text += line
      continue
    }
    const open = FENCE_OPEN.exec(s)
    if (open) {
      fence = { ch: open[1][0], len: open[1].length }
      current.text += line
      continue
    }
    if (SEPARATOR.test(s)) {
      segments.push({ sep: line, text: '' })
      continue
    }
    current.text += line
  }
  if (segments.length > 1 && segments[0].text === '') segments.shift()
  return segments
}

/** 解析提示词文件 */
export function parse(text: string): PromptFile {
  const segments = segment(text)
  let frontmatter: FileFrontmatter | null = null
  let start = 0

  if (
    segments.length >= 3 &&
    segments[0].sep !== '' &&
    segments[1].text.trim() === '' &&
    isYamlFrontmatter(segments[0].text, false)
  ) {
    frontmatter = {
      open: segments[0].sep,
      raw: segments[0].text,
      close: segments[1].sep,
      trailing: segments[1].text,
    }
    start = 2
  }

  const blocks: Block[] = []
  for (let i = start; i < segments.length; i++) {
    const seg = segments[i]
    const next = segments[i + 1]
    if (seg.sep && next && isFrontmatterText(seg.text)) {
      blocks.push(buildBlock(seg.sep, { raw: seg.text, close: next.sep }, next.text))
      i++
    } else {
      blocks.push(buildBlock(seg.sep, null, seg.text))
    }
  }
  return { eol: detectEol(text), frontmatter, blocks }
}

/** 序列化为文本，未修改的块原样输出 */
export function serialize(file: PromptFile): string {
  let out = file.frontmatter
    ? file.frontmatter.open + file.frontmatter.raw + file.frontmatter.close + file.frontmatter.trailing
    : ''
  file.blocks.forEach((block, i) => {
    let sep = block.sep
    if (i > 0 && sep === '') sep = `---${file.eol}`
    if (sep && out !== '' && !out.endsWith('\n')) out += file.eol
    if (sep && !sep.endsWith('\n') && block.raw !== '') sep += file.eol
    out += sep + block.raw
  })
  return out
}
