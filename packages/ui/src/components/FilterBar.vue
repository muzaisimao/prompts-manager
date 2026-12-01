<script setup lang="ts">
import { computed, ref } from 'vue'
import type { FilterOptions, PromptStatus } from '@prompts-manager/core'

/** 编辑区顶部的当前文件过滤条 */
const props = withDefaults(
  defineProps<{
    modelValue: FilterOptions
    allGroups: string[]
    allTags: string[]
    totalCount: number
    visibleCount: number
    showSearch?: boolean
  }>(),
  { showSearch: true },
)

const emit = defineEmits<{
  'update:modelValue': [value: FilterOptions]
}>()

const searchRef = ref<HTMLInputElement | null>(null)

const activeTag = computed(() => props.modelValue.tags?.[0] ?? '')

const hasActiveFilter = computed(() => {
  const f = props.modelValue
  return Boolean(
    f.query?.trim() ||
      (f.status && f.status !== 'all') ||
      f.group ||
      (f.tags && f.tags.length > 0) ||
      f.showArchived,
  )
})

function patch(partial: Partial<FilterOptions>): void {
  emit('update:modelValue', { ...props.modelValue, ...partial })
}

function onQueryInput(event: Event): void {
  patch({ query: (event.target as HTMLInputElement).value })
}

function onStatusChange(event: Event): void {
  patch({ status: (event.target as HTMLSelectElement).value as PromptStatus | 'all' })
}

function onGroupChange(event: Event): void {
  patch({ group: (event.target as HTMLSelectElement).value })
}

function onTagChange(event: Event): void {
  const val = (event.target as HTMLSelectElement).value
  patch({ tags: val ? [val] : [] })
}

function onShowArchivedChange(event: Event): void {
  patch({ showArchived: (event.target as HTMLInputElement).checked })
}

function resetFilters(): void {
  emit('update:modelValue', {
    query: '',
    status: 'all',
    showArchived: false,
    group: '',
    tags: [],
  })
}

function focusSearch(): void {
  searchRef.value?.focus()
  searchRef.value?.select()
}

defineExpose({ focusSearch })
</script>

<template>
  <div class="pm-filter-bar">
    <div v-if="showSearch" class="pm-search-wrap">
      <vscode-icon name="search" :size="14" class="pm-search-icon" />
      <input
        ref="searchRef"
        type="text"
        class="pm-search-input"
        placeholder="过滤提示词（标题、正文、分组、标签）...  Ctrl/Cmd+F"
        :value="modelValue.query ?? ''"
        @input="onQueryInput"
        @keydown.esc="searchRef?.blur()"
      />
      <button
        v-if="modelValue.query"
        type="button"
        class="pm-clear-inline"
        title="清空关键字"
        @click="patch({ query: '' })"
      >
        <vscode-icon name="close" :size="12" />
      </button>
    </div>

    <select
      class="pm-select"
      title="按状态筛选"
      :value="modelValue.status ?? 'all'"
      @change="onStatusChange"
    >
      <option value="all">全部状态</option>
      <option value="draft">草稿</option>
      <option value="sent">已发送</option>
      <option value="archived">已归档</option>
    </select>

    <select
      v-if="allGroups.length > 0"
      class="pm-select"
      title="按分组筛选"
      :value="modelValue.group ?? ''"
      @change="onGroupChange"
    >
      <option value="">全部分组</option>
      <option v-for="g in allGroups" :key="g" :value="g">{{ g }}</option>
    </select>

    <select
      v-if="allTags.length > 0"
      class="pm-select"
      title="按标签筛选"
      :value="activeTag"
      @change="onTagChange"
    >
      <option value="">全部标签</option>
      <option v-for="t in allTags" :key="t" :value="t">{{ t }}</option>
    </select>

    <label v-if="(modelValue.status ?? 'all') === 'all'" class="pm-archived-toggle">
      <input
        type="checkbox"
        :checked="Boolean(modelValue.showArchived)"
        @change="onShowArchivedChange"
      />
      <span>显示归档</span>
    </label>

    <button v-if="hasActiveFilter" type="button" class="pm-reset-btn" @click="resetFilters">
      重置
    </button>

    <span class="pm-count">{{ visibleCount }} / {{ totalCount }}</span>
  </div>
</template>

<style scoped>
.pm-filter-bar {
  position: sticky;
  top: 0;
  z-index: 20;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  border-bottom: 1px solid var(--vscode-panel-border);
  background: var(--vscode-editor-background);
}

.pm-search-wrap {
  position: relative;
  display: flex;
  flex: 1 1 220px;
  align-items: center;
}

.pm-search-icon {
  position: absolute;
  left: 8px;
  color: var(--vscode-input-placeholderForeground);
  pointer-events: none;
}

.pm-search-input {
  width: 100%;
  height: 26px;
  padding: 0 24px 0 28px;
  border: 1px solid var(--vscode-input-border);
  border-radius: 3px;
  background: var(--vscode-input-background);
  color: var(--vscode-input-foreground);
  font-family: inherit;
  font-size: 12px;
  outline: none;
}

.pm-search-input:focus {
  border-color: var(--vscode-focusBorder);
}

.pm-clear-inline {
  position: absolute;
  right: 4px;
  display: inline-flex;
  align-items: center;
  padding: 2px;
  border: none;
  border-radius: 3px;
  background: transparent;
  color: var(--vscode-descriptionForeground);
  cursor: pointer;
}

.pm-clear-inline:hover {
  background: var(--vscode-toolbar-hoverBackground);
  color: var(--vscode-foreground);
}

.pm-select {
  height: 26px;
  padding: 0 6px;
  border: 1px solid var(--vscode-dropdown-border);
  border-radius: 3px;
  background: var(--vscode-dropdown-background);
  color: var(--vscode-dropdown-foreground);
  font-family: inherit;
  font-size: 12px;
  outline: none;
}

.pm-select:focus {
  border-color: var(--vscode-focusBorder);
}

.pm-archived-toggle {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--vscode-descriptionForeground);
  font-size: 12px;
  cursor: pointer;
  user-select: none;
}

.pm-reset-btn {
  height: 26px;
  padding: 0 8px;
  border: 1px solid var(--vscode-widget-border);
  border-radius: 3px;
  background: transparent;
  color: var(--vscode-foreground);
  font-family: inherit;
  font-size: 12px;
  cursor: pointer;
}

.pm-reset-btn:hover {
  background: var(--vscode-toolbar-hoverBackground);
}

.pm-count {
  margin-left: auto;
  color: var(--vscode-descriptionForeground);
  font-size: 12px;
  white-space: nowrap;
}
</style>
