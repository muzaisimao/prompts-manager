<script setup lang="ts">
import type { Settings } from '@prompts-manager/ui'

/** 设置弹窗 */
const props = defineProps<{
  open: boolean
  settings: Settings
}>()

const emit = defineEmits<{
  close: []
  update: [settings: Settings]
}>()

function onToggleAutoMark(event: Event): void {
  const checked = (event.target as HTMLInputElement).checked
  emit('update', { ...props.settings, autoMarkSent: checked })
}
</script>

<template>
  <div v-if="open" class="pm-modal-backdrop" @click="$emit('close')">
    <div class="pm-modal" @click.stop>
      <header class="pm-modal-header">
        <span>设置</span>
        <button type="button" class="pm-close-btn" @click="$emit('close')">
          <vscode-icon name="close" :size="15" />
        </button>
      </header>

      <div class="pm-modal-body">
        <label class="pm-setting-row">
          <input type="checkbox" :checked="settings.autoMarkSent" @change="onToggleAutoMark" />
          <span>复制草稿后自动标记为「已发送」</span>
        </label>

        <div class="pm-shortcuts">
          <h4>快捷键（命令态）</h4>
          <ul>
            <li><kbd>Enter</kbd> 进入编辑 ・ <kbd>Esc</kbd> 退出编辑</li>
            <li><kbd>↑</kbd>/<kbd>↓</kbd> 或 <kbd>K</kbd>/<kbd>J</kbd> 切换块</li>
            <li><kbd>A</kbd> / <kbd>B</kbd> 在上方 / 下方插入块</li>
            <li><kbd>C</kbd> 复制正文 ・ <kbd>D</kbd><kbd>D</kbd> 删除块</li>
            <li><kbd>Ctrl/Cmd+F</kbd> 过滤当前文件 ・ <kbd>Ctrl/Cmd+S</kbd> 立即保存</li>
          </ul>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.pm-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 200;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.45);
}

.pm-modal {
  width: 420px;
  max-width: 90vw;
  border: 1px solid var(--vscode-editorWidget-border);
  border-radius: 6px;
  background: var(--vscode-editorWidget-background, var(--vscode-editor-background));
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.35);
}

.pm-modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px;
  border-bottom: 1px solid var(--vscode-panel-border);
  font-weight: 600;
}

.pm-close-btn {
  display: inline-flex;
  padding: 2px;
  border: none;
  border-radius: 3px;
  background: transparent;
  color: var(--vscode-foreground);
  cursor: pointer;
}

.pm-close-btn:hover {
  background: var(--vscode-toolbar-hoverBackground);
}

.pm-modal-body {
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.pm-setting-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  cursor: pointer;
}

.pm-shortcuts h4 {
  margin: 0 0 8px;
  font-size: 12px;
  color: var(--vscode-descriptionForeground);
}

.pm-shortcuts ul {
  margin: 0;
  padding-left: 16px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
  color: var(--vscode-descriptionForeground);
}

.pm-shortcuts kbd {
  padding: 1px 5px;
  border: 1px solid var(--vscode-widget-border);
  border-radius: 3px;
  background: var(--vscode-editor-background);
  color: var(--vscode-foreground);
  font-family: var(--vscode-editor-font-family, monospace);
  font-size: 11px;
}
</style>
