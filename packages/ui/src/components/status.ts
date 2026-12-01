import type { PromptStatus } from '@prompts-manager/core'

/** 状态展示文案 */
export const STATUS_LABEL: Record<PromptStatus, string> = {
  draft: '草稿',
  sent: '已发送',
  archived: '已归档',
}

/** 状态对应 codicon 图标名 */
export const STATUS_ICON: Record<PromptStatus, string> = {
  draft: 'circle-outline',
  sent: 'pass',
  archived: 'archive',
}

/** 循环切换下一个状态 */
export function nextStatus(current: PromptStatus): PromptStatus {
  if (current === 'draft') return 'sent'
  if (current === 'sent') return 'archived'
  return 'draft'
}
