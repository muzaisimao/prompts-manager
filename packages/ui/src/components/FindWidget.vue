<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'

/** 类 VSCode 原生浮层搜索框（支持块正文内定位与逐项跳转） */
const props = defineProps<{
  open: boolean
  query: string
  matchCase: boolean
  currentIndex: number
  totalMatches: number
}>()

const emit = defineEmits<{
  'update:query': [value: string]
  'update:matchCase': [value: boolean]
  next: []
  prev: []
  close: []
}>()

const inputRef = ref<HTMLInputElement | null>(null)

function focusInput(): void {
  nextTick(() => {
    inputRef.value?.focus()
    inputRef.value?.select()
  })
}

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) focusInput()
  },
)

function onInput(event: Event): void {
  emit('update:query', (event.target as HTMLInputElement).value)
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    emit('close')
  } else if (event.key === 'Enter') {
    event.preventDefault()
    if (event.shiftKey) {
      emit('prev')
    } else {
      emit('next')
    }
  }
}

defineExpose({ focusInput })
</script>

<template>
  <div v-if="open" class="pm-find-widget" @click.stop>
    <div class="pm-find-input-wrap">
      <input
        ref="inputRef"
        type="text"
        class="pm-find-input"
        placeholder="查找"
        :value="query"
        @input="onInput"
        @keydown="onKeydown"
      />
      <button
        type="button"
        class="pm-find-opt"
        :class="{ 'is-active': matchCase }"
        title="区分大小写"
        @click="$emit('update:matchCase', !matchCase)"
      >
        <vscode-icon name="case-sensitive" :size="14" />
      </button>
    </div>

    <span class="pm-find-count" :class="{ 'is-empty': query && totalMatches === 0 }">
      <template v-if="!query">无结果</template>
      <template v-else-if="totalMatches === 0">无结果</template>
      <template v-else>{{ currentIndex + 1 }} / {{ totalMatches }}</template>
    </span>

    <button
      type="button"
      class="pm-find-btn"
      :disabled="totalMatches === 0"
      title="上一个匹配项 (Shift+Enter)"
      @click="$emit('prev')"
    >
      <vscode-icon name="arrow-up" :size="14" />
    </button>

    <button
      type="button"
      class="pm-find-btn"
      :disabled="totalMatches === 0"
      title="下一个匹配项 (Enter)"
      @click="$emit('next')"
    >
      <vscode-icon name="arrow-down" :size="14" />
    </button>

    <button type="button" class="pm-find-btn" title="关闭 (Esc)" @click="$emit('close')">
      <vscode-icon name="close" :size="14" />
    </button>
  </div>
</template>

<style scoped>
.pm-find-widget {
  position: fixed;
  top: 44px;
  right: 20px;
  z-index: 60;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 5px 6px;
  border: 1px solid var(--vscode-editorWidget-border, var(--vscode-widget-border));
  border-radius: 4px;
  background: var(--vscode-editorWidget-background, var(--vscode-editor-background));
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
  font-size: 12px;
}

.pm-find-input-wrap {
  position: relative;
  display: flex;
  align-items: center;
}

.pm-find-input {
  width: 210px;
  height: 24px;
  padding: 0 26px 0 7px;
  border: 1px solid var(--vscode-input-border);
  border-radius: 2px;
  background: var(--vscode-input-background);
  color: var(--vscode-input-foreground);
  font-family: inherit;
  font-size: 12px;
  outline: none;
}

.pm-find-input:focus {
  border-color: var(--vscode-focusBorder);
}

.pm-find-opt {
  position: absolute;
  right: 2px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  padding: 0;
  border: 1px solid transparent;
  border-radius: 2px;
  background: transparent;
  color: var(--vscode-icon-foreground);
  cursor: pointer;
}

.pm-find-opt:hover {
  background: var(--vscode-toolbar-hoverBackground);
}

.pm-find-opt.is-active {
  border-color: var(--vscode-focusBorder);
  background: var(--vscode-toolbar-activeBackground);
  color: var(--vscode-focusBorder);
}

.pm-find-count {
  min-width: 52px;
  padding: 0 4px;
  text-align: center;
  color: var(--vscode-descriptionForeground);
  font-size: 11px;
  white-space: nowrap;
}

.pm-find-count.is-empty {
  color: var(--pm-danger-fg);
}

.pm-find-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  padding: 0;
  border: none;
  border-radius: 3px;
  background: transparent;
  color: var(--vscode-icon-foreground);
  cursor: pointer;
}

.pm-find-btn:hover:not(:disabled) {
  background: var(--vscode-toolbar-hoverBackground);
}

.pm-find-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}
</style>
