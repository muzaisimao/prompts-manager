<script setup lang="ts">
import type { PromptStatus } from '@prompts-manager/core'
import { STATUS_ICON, STATUS_LABEL, nextStatus } from './status'

/** 单个提示词块的悬浮操作工具条 */
defineProps<{
  status: PromptStatus
  copied?: boolean
  canMoveUp: boolean
  canMoveDown: boolean
  editingMeta?: boolean
}>()

defineEmits<{
  copy: []
  cycleStatus: []
  toggleMeta: []
  moveUp: []
  moveDown: []
  duplicate: []
  delete: []
}>()
</script>

<template>
  <div class="pm-cell-toolbar" @click.stop>
    <button
      type="button"
      class="pm-tool-btn pm-tool-copy"
      :class="{ 'is-copied': copied }"
      :title="copied ? '已复制' : '复制正文 (C)'"
      @click="$emit('copy')"
    >
      <vscode-icon :name="copied ? 'check' : 'copy'" :size="14" />
      <span class="pm-tool-text">{{ copied ? '已复制' : '复制' }}</span>
    </button>

    <span class="pm-tool-sep" />

    <button
      type="button"
      class="pm-tool-btn"
      :title="`切换状态（下一状态：${STATUS_LABEL[nextStatus(status)]}）`"
      @click="$emit('cycleStatus')"
    >
      <vscode-icon :name="STATUS_ICON[status]" :size="14" />
    </button>

    <button
      type="button"
      class="pm-tool-btn"
      :class="{ 'is-active': editingMeta }"
      title="编辑标题 / 分组 / 标签"
      @click="$emit('toggleMeta')"
    >
      <vscode-icon name="tag" :size="14" />
    </button>

    <button
      type="button"
      class="pm-tool-btn"
      :disabled="!canMoveUp"
      title="上移"
      @click="$emit('moveUp')"
    >
      <vscode-icon name="arrow-up" :size="14" />
    </button>

    <button
      type="button"
      class="pm-tool-btn"
      :disabled="!canMoveDown"
      title="下移"
      @click="$emit('moveDown')"
    >
      <vscode-icon name="arrow-down" :size="14" />
    </button>

    <button type="button" class="pm-tool-btn" title="克隆" @click="$emit('duplicate')">
      <vscode-icon name="files" :size="14" />
    </button>

    <button
      type="button"
      class="pm-tool-btn pm-tool-danger"
      title="删除 (D D)"
      @click="$emit('delete')"
    >
      <vscode-icon name="trash" :size="14" />
    </button>
  </div>
</template>

<style scoped>
.pm-cell-toolbar {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px 4px;
  border: 1px solid var(--vscode-editorWidget-border, var(--vscode-widget-border));
  border-radius: 4px;
  background: var(--vscode-editorWidget-background, var(--vscode-editor-background));
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.14);
}

.pm-tool-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 22px;
  padding: 0 5px;
  border: none;
  border-radius: 3px;
  background: transparent;
  color: var(--vscode-icon-foreground, var(--vscode-foreground));
  font-family: inherit;
  font-size: 12px;
  cursor: pointer;
}

.pm-tool-btn:hover:not(:disabled) {
  background: var(--vscode-toolbar-hoverBackground);
}

.pm-tool-btn.is-active {
  background: var(--vscode-toolbar-activeBackground);
  color: var(--vscode-focusBorder);
}

.pm-tool-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.pm-tool-copy.is-copied {
  color: var(--pm-status-sent-fg);
}

.pm-tool-danger:hover:not(:disabled) {
  color: var(--pm-danger-fg);
}

.pm-tool-sep {
  width: 1px;
  height: 14px;
  margin: 0 2px;
  background: var(--vscode-notebook-cellToolbarSeparator, rgba(128, 128, 128, 0.35));
}

.pm-tool-text {
  line-height: 1;
}
</style>
