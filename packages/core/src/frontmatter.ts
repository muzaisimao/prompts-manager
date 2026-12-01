import type { BlockMeta, BlockMetaPatch, PromptStatus } from './types'
import { PROMPT_STATUSES } from './types'

const KEY_LINE = /^([A-Za-z_][\w-]*)[ \t]*:(?:[ \t]|$)/
const KNOWN_KEYS = ['title', 'status', 'group', 'tags'] as const
const RESERVED_PLAIN = /^(?:true|false|null|~|yes|no|on|off|[-+]?(?:\d[\d_]*)?\.?\d+(?:e[-+]?\d+)?)$/i

interface KeySpan {
  key: string
  start: number
  end: number
}

/** 按行切分并保留换行符 */
export function splitLines(text: string): string[] {
  if (text === '') return []
  const lines = text.match(/[^\n]*\n|[^\n]+$/g)
  return lines ?? []
}

/** 去掉行尾换行符 */
export function stripEol(line: string): string {
  return line.replace(/\r?\n$/, '')
}

/** 判断一段文本是否为合法的 key: value YAML 段 */
export function isYamlFrontmatter(raw: string, requireKnownKey = false): boolean {
  const lines = splitLines(raw).map(stripEol)
  let firstNonEmpty = -1
  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim()
    if (trimmed !== '' && !trimmed.startsWith('#')) {
      firstNonEmpty = i
      break
    }
  }
  if (firstNonEmpty < 0 || !KEY_LINE.test(lines[firstNonEmpty])) return false
  let hasKnown = false
  for (const line of lines) {
    const m = KEY_LINE.exec(line)
    if (m) {
      if ((KNOWN_KEYS as readonly string[]).includes(m[1])) hasKnown = true
      continue
    }
    if (line.trim() === '' || /^[ \t]+\S/.test(line) || /^-[ \t]/.test(line) || /^#/.test(line)) {
      continue
    }
    return false
  }
  return requireKnownKey ? hasKnown : true
}

/** 判断一段文本能否作为块 frontmatter */
export function isFrontmatterText(raw: string): boolean {
  const lines = splitLines(raw).map(stripEol)
  if (lines.length === 0) return false
  if (lines[0].trim() === '') return false
  return isYamlFrontmatter(raw, true)
}

/** 找出每个顶层字段所占的行区间 */
function keySpans(lines: string[]): KeySpan[] {
  const spans: KeySpan[] = []
  lines.forEach((line, i) => {
    const m = KEY_LINE.exec(stripEol(line))
    if (m) {
      if (spans.length) spans[spans.length - 1].end = i
      spans.push({ key: m[1], start: i, end: lines.length })
    }
  })
  for (const span of spans) {
    while (span.end > span.start + 1 && stripEol(lines[span.end - 1]).trim() === '') span.end--
  }
  return spans
}

/** 去掉未加引号值的行尾注释 */
function stripComment(value: string): string {
  if (/^["']/.test(value)) return value
  const i = value.search(/[ \t]#/)
  return i >= 0 ? value.slice(0, i) : value
}

/** 解析 YAML 标量 */
function parseScalar(input: string): string {
  const value = stripComment(input).trim()
  if (value.startsWith('"')) {
    try {
      return String(JSON.parse(value))
    } catch {
      return value.replace(/^"|"$/g, '')
    }
  }
  if (value.startsWith("'")) {
    return value.replace(/^'|'$/g, '').replace(/''/g, "'")
  }
  return value
}

/** 解析行内数组 [a, "b", 'c'] */
function parseFlowList(input: string): string[] {
  const inner = input.trim().replace(/^\[/, '').replace(/\]$/, '')
  const items: string[] = []
  let current = ''
  let quote: string | null = null
  for (const ch of inner) {
    if (quote) {
      current += ch
      if (ch === quote) quote = null
    } else if (ch === '"' || ch === "'") {
      quote = ch
      current += ch
    } else if (ch === ',') {
      items.push(current)
      current = ''
    } else {
      current += ch
    }
  }
  items.push(current)
  return items.map(parseScalar).filter((s) => s !== '')
}

/** 读取字段值 */
function readValue(lines: string[], span: KeySpan): { scalar: string; list: string[] | null } {
  const first = stripEol(lines[span.start]).replace(KEY_LINE, '')
  const rest = lines.slice(span.start + 1, span.end).map(stripEol)
  const head = stripComment(first).trim()
  if (head.startsWith('[')) {
    const flow = [head, ...rest.map((l) => l.trim())].join(' ')
    return { scalar: head, list: parseFlowList(flow) }
  }
  if (head === '') {
    const items = rest
      .map((l) => /^[ \t]*-[ \t]+(.*)$/.exec(l)?.[1])
      .filter((v): v is string => v !== undefined)
      .map(parseScalar)
      .filter((s) => s !== '')
    return { scalar: '', list: items }
  }
  return { scalar: parseScalar(first), list: null }
}

/** 从 frontmatter 文本读取已知字段 */
export function readMeta(raw: string | null): BlockMeta {
  const meta: BlockMeta = { status: 'draft', tags: [] }
  if (!raw) return meta
  const lines = splitLines(raw)
  for (const span of keySpans(lines)) {
    const { scalar, list } = readValue(lines, span)
    switch (span.key) {
      case 'title':
        if (scalar) meta.title = scalar
        break
      case 'group':
        if (scalar) meta.group = scalar
        break
      case 'status':
        if ((PROMPT_STATUSES as readonly string[]).includes(scalar)) {
          meta.status = scalar as PromptStatus
        }
        break
      case 'tags':
        meta.tags = list ?? (scalar ? [scalar] : [])
        break
    }
  }
  return meta
}

/** 将字符串格式化为 YAML 标量 */
export function formatScalar(value: string, inFlow = false): string {
  const unsafe =
    value === '' ||
    /^[\s\-?:,[\]{}#&*!|>'"%@`]/.test(value) ||
    /[:#\n\r\t]|\s$/.test(value) ||
    (inFlow && /[,[\]{}]/.test(value)) ||
    RESERVED_PLAIN.test(value)
  return unsafe ? JSON.stringify(value) : value
}

/** 生成单个字段的文本行，值为空返回 null */
function formatField(key: keyof BlockMetaPatch, patch: BlockMetaPatch): string | null {
  const value = patch[key]
  if (value === undefined) return null
  if (Array.isArray(value)) {
    const items = value.map((v) => v.trim()).filter(Boolean)
    if (items.length === 0) return null
    return `${key}: [${items.map((v) => formatScalar(v, true)).join(', ')}]`
  }
  const text = value.trim()
  if (text === '') return null
  return `${key}: ${key === 'status' ? text : formatScalar(text)}`
}

/** 按补丁修改 frontmatter 文本，只改动涉及的字段行 */
export function patchFrontmatter(raw: string, patch: BlockMetaPatch, eol: string): string {
  let lines = splitLines(raw)
  if (lines.length && !lines[lines.length - 1].endsWith('\n')) {
    lines[lines.length - 1] += eol
  }
  for (const key of Object.keys(patch) as (keyof BlockMetaPatch)[]) {
    if (!(KNOWN_KEYS as readonly string[]).includes(key)) continue
    const line = formatField(key, patch)
    const span = keySpans(lines).find((s) => s.key === key)
    const replacement = line === null || (key === 'status' && patch.status === 'draft' && !span)
      ? []
      : [line + eol]
    if (span) {
      lines = [...lines.slice(0, span.start), ...replacement, ...lines.slice(span.end)]
    } else if (replacement.length) {
      let at = lines.length
      while (at > 0 && stripEol(lines[at - 1]).trim() === '') at--
      lines = [...lines.slice(0, at), ...replacement, ...lines.slice(at)]
    }
  }
  return lines.join('')
}

/** frontmatter 是否已没有任何字段 */
export function isEmptyFrontmatter(raw: string): boolean {
  return splitLines(raw).every((l) => stripEol(l).trim() === '')
}
