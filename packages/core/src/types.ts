/** 提示词状态 */
export type PromptStatus = 'draft' | 'sent' | 'archived'

export const PROMPT_STATUSES: readonly PromptStatus[] = ['draft', 'sent', 'archived']

/** 块元数据（来自 frontmatter 的已知字段） */
export interface BlockMeta {
  title?: string
  status: PromptStatus
  group?: string
  tags: string[]
}

/** 元数据修改项，值为 undefined 或空表示删除该字段 */
export interface BlockMetaPatch {
  title?: string
  status?: PromptStatus
  group?: string
  tags?: string[]
}

/** 块 frontmatter 的原始文本 */
export interface Frontmatter {
  /** 开闭分隔符之间的原始文本 */
  raw: string
  /** 闭合分隔符所在行（含换行符） */
  close: string
}

/** 一条提示词 */
export interface Block {
  id: string
  /** 块之前的分隔符行（含换行符），文件开头的块为空串 */
  sep: string
  /** 分隔符之后到下一个分隔符之前的原始文本 */
  raw: string
  frontmatter: Frontmatter | null
  meta: BlockMeta
  /** 正文前的空行 */
  prefix: string
  /** 正文（换行统一为 \n，已去除首尾空行） */
  content: string
  /** 正文后的空白 */
  suffix: string
}

/** 文件级 frontmatter 的原始文本 */
export interface FileFrontmatter {
  open: string
  raw: string
  close: string
  trailing: string
}

/** 解析后的提示词文件 */
export interface PromptFile {
  eol: '\n' | '\r\n'
  frontmatter: FileFrontmatter | null
  blocks: Block[]
}
