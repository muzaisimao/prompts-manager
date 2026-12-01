<script setup lang="ts">
/** 底部轻量提示条，支持可选操作按钮（如撤销） */
defineProps<{
  message: string
  actionLabel?: string
}>()

defineEmits<{
  action: []
  dismiss: []
}>()
</script>

<template>
  <Transition name="pm-toast">
    <div v-if="message" class="pm-toast" role="status">
      <span class="pm-toast-msg">{{ message }}</span>
      <button v-if="actionLabel" type="button" class="pm-toast-action" @click="$emit('action')">
        {{ actionLabel }}
      </button>
      <button type="button" class="pm-toast-close" title="关闭" @click="$emit('dismiss')">
        <vscode-icon name="close" :size="14" />
      </button>
    </div>
  </Transition>
</template>

<style scoped>
.pm-toast {
  position: fixed;
  right: 20px;
  bottom: 20px;
  z-index: 100;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 8px 12px;
  border: 1px solid var(--vscode-editorWidget-border, var(--vscode-widget-border));
  border-radius: 5px;
  background: var(--vscode-editorWidget-background, var(--vscode-editor-background));
  color: var(--vscode-foreground);
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.22);
  font-size: 12px;
}

.pm-toast-action {
  padding: 2px 8px;
  border: none;
  border-radius: 3px;
  background: var(--vscode-button-background);
  color: var(--vscode-button-foreground);
  font-family: inherit;
  font-size: 12px;
  cursor: pointer;
}

.pm-toast-action:hover {
  background: var(--vscode-button-hoverBackground);
}

.pm-toast-close {
  display: inline-flex;
  align-items: center;
  padding: 2px;
  border: none;
  border-radius: 3px;
  background: transparent;
  color: var(--vscode-descriptionForeground);
  cursor: pointer;
}

.pm-toast-close:hover {
  background: var(--vscode-toolbar-hoverBackground);
  color: var(--vscode-foreground);
}

.pm-toast-enter-active,
.pm-toast-leave-active {
  transition: opacity 0.16s ease, transform 0.16s ease;
}

.pm-toast-enter-from,
.pm-toast-leave-to {
  opacity: 0;
  transform: translateY(6px);
}
</style>
